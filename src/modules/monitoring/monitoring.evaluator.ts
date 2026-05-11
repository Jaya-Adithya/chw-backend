import { PrismaService } from "../../common/prisma/prisma.service";
import { AlertService } from "../alerts/alert.service";
import { FeatureService } from "../features/feature.service";

type TriggerOp =
  | "<" | "<=" | "==" | ">=" | ">"
  | "persistent_low" | "declining" | "no_improvement_after_weeks" | "missing_data";

interface TriggerRule {
  when: { op: TriggerOp; value?: number; window?: string };
  action: string;
}

/**
 * Step 6B closed-loop monitoring evaluator.
 * For each active care plan: load monitoring metrics, evaluate each trigger
 * against latest data, raise/clear alerts. Dedup against open alerts.
 */

export class MonitoringEvaluator {
  private readonly log = console;
  constructor(
    private readonly prisma: PrismaService,
    private readonly alerts: AlertService,
    private readonly features: FeatureService,
  ) {}

  async evaluateAllActive() {
    const plans = await this.prisma.carePlan.findMany({
      where: { status: "active" },
      select: { id: true, patientId: true },
    });
    for (const p of plans) {
      try { await this.evaluatePlan(p.id, p.patientId); }
      catch (e: any) { this.log.error(`evaluator failed for plan ${p.id}: ${e?.message}`); }
    }
    this.log.debug(`evaluator ran across ${plans.length} active plans`);
  }

  async evaluatePlan(carePlanId: string, patientId: string) {
    const metrics = await this.prisma.monitoringMetric.findMany({
      where: { carePlanId, enabled: true },
    });

    for (const m of metrics) {
      const rule = m.triggerRule as unknown as TriggerRule;
      const fired = await this.evaluateTrigger(patientId, m.metric, rule, m.target as any);

      const ruleId = `${m.metric}:${rule.when.op}`;
      const existing = await this.prisma.alert.findFirst({
        where: { patientId, carePlanId, ruleId, status: { in: ["open", "acknowledged"] } },
      });

      if (fired.fired && !existing) {
        await this.alerts.raise({
          patientId, carePlanId, ruleId,
          severity: fired.severity,
          title: this.titleFor(m.metric, rule.when.op),
          summary: fired.summary,
          triggeredBy: fired.context,
        });
      } else if (!fired.fired && existing) {
        // mark cleared if condition false for sustained window (cooldown)
        const cleared = await this.shouldAutoResolve(existing.id);
        if (cleared) {
          await this.alerts.resolve(existing.id, undefined, "auto_resolved_cleared");
        }
      }
    }
  }

  private async evaluateTrigger(
    patientId: string, metric: string, rule: TriggerRule, target: any,
  ): Promise<{ fired: boolean; severity: "info" | "warn" | "critical"; summary: string; context: any }> {
    const op = rule.when.op;
    const window = rule.when.window;
    const days = (s?: string) => {
      if (!s) return 7;
      const m = /^(\d+)d$/.exec(s);
      return m ? Number(m[1]) : 7;
    };
    const since = new Date(Date.now() - days(window) * 86400000);

    if (metric === "metformin_adherence" || metric === "adherence_score") {
      const f = await this.latestFeature(patientId, "adherence_score");
      if (f === null) return { fired: false, severity: "info", summary: "", context: {} };
      const t = (rule.when.value ?? (target?.value ?? 0));
      if (op === "<" && f < t)
        return { fired: true, severity: "warn", summary: `adherence ${f.toFixed(2)} below ${t}`, context: { feature: "adherence_score", value: f, threshold: t } };
      return { fired: false, severity: "info", summary: "", context: { value: f } };
    }

    if (metric === "sleep_minutes") {
      const samples = await this.prisma.wearableSample.findMany({
        where: { patientId, metric: "sleep_minutes", bucketStart: { gte: since } },
        orderBy: { bucketStart: "desc" },
      });
      if (samples.length === 0) return { fired: false, severity: "info", summary: "", context: {} };
      const avg = samples.reduce((a, s) => a + Number(s.valueNum), 0) / samples.length;
      const t = (rule.when.value ?? 360);
      if (op === "<" && avg < t)
        return { fired: true, severity: "warn", summary: `sleep avg ${avg.toFixed(0)}min below ${t}min over last ${days(window)}d`, context: { metric, window, avg, threshold: t } };
    }

    if (metric === "hrv_rmssd") {
      const samples = await this.prisma.wearableSample.findMany({
        where: { patientId, metric: "hrv_rmssd", bucketStart: { gte: since } },
        orderBy: { bucketStart: "asc" },
      });
      if (samples.length < 5) return { fired: false, severity: "info", summary: "", context: {} };
      const vals = samples.map((s) => Number(s.valueNum));
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const allLow = vals.every((v) => v < mean * 1.05) && mean < 30; // crude "persistent_low" — clinical threshold
      if (op === "persistent_low" && allLow)
        return { fired: true, severity: "warn", summary: `HRV persistently low (mean ${mean.toFixed(1)}ms)`, context: { metric, window, mean } };
    }

    if (metric === "steps_daily_avg" || metric === "steps_daily") {
      const slope = await this.featureNum(patientId, "steps_trend_14d");
      if (slope == null) return { fired: false, severity: "info", summary: "", context: {} };
      if (op === "declining" && slope < 0)
        return { fired: true, severity: "info", summary: `step trend declining (slope ${slope.toFixed(1)})`, context: { slope } };
    }

    if (metric === "hba1c") {
      const slope = await this.featureNum(patientId, "hba1c_trend_8w");
      if (slope == null) return { fired: false, severity: "info", summary: "", context: {} };
      if (op === "no_improvement_after_weeks" && slope >= 0)
        return { fired: true, severity: "warn", summary: `no HbA1c improvement (slope ${slope.toFixed(3)})`, context: { slope } };
    }

    return { fired: false, severity: "info", summary: "", context: {} };
  }

  private titleFor(metric: string, op: string): string {
    const map: Record<string, string> = {
      "adherence_score:<": "Adherence below threshold",
      "metformin_adherence:<": "Metformin adherence below threshold",
      "sleep_minutes:<": "Insufficient sleep",
      "hrv_rmssd:persistent_low": "HRV persistently low",
      "steps_daily_avg:declining": "Activity declining",
      "hba1c:no_improvement_after_weeks": "HbA1c not improving",
    };
    return map[`${metric}:${op}`] ?? `${metric} alert`;
  }

  private async latestFeature(patientId: string, key: string): Promise<number | null> {
    const f = await this.prisma.patientFeature.findFirst({
      where: { patientId, featureKey: key },
      orderBy: { computedAt: "desc" },
    });
    return f?.valueNum != null ? Number(f.valueNum) : null;
  }

  private featureNum(patientId: string, key: string) { return this.latestFeature(patientId, key); }

  private async shouldAutoResolve(alertId: string): Promise<boolean> {
    const a = await this.prisma.alert.findUnique({ where: { id: alertId } });
    if (!a) return false;
    // simple cooldown: triggered > 48h ago and condition currently false
    return Date.now() - a.triggeredAt.getTime() > 48 * 3600_000;
  }
}
