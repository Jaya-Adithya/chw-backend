
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../common/prisma/prisma.service";

/**
 * Feature engine — Step 1 of the spec.
 * Pure rolling/trend functions over wearable_samples + clinical_observations + checkins.
 * Recompute is event-triggered (after ingestion) or nightly fallback.
 */

export class FeatureService {
  private readonly log = console;
  constructor(private readonly prisma: PrismaService) {}

  async recompute(patientId: string) {
    const now = new Date();
    const days = (n: number) => new Date(now.getTime() - n * 86400000);

    const features: Array<{ key: string; valueNum?: number | null; valueText?: string | null; from?: Date; to?: Date }> = [];

    // --- wearable averages
    features.push({ key: "sleep_7d_avg_minutes", valueNum: await this.avg(patientId, "sleep_minutes", days(7), now), from: days(7), to: now });
    features.push({ key: "sleep_30d_avg_minutes", valueNum: await this.avg(patientId, "sleep_minutes", days(30), now), from: days(30), to: now });
    features.push({ key: "hrv_30d_avg_ms", valueNum: await this.avg(patientId, "hrv_rmssd", days(30), now), from: days(30), to: now });
    features.push({ key: "steps_7d_avg", valueNum: await this.avg(patientId, "steps_daily", days(7), now), from: days(7), to: now });
    features.push({ key: "steps_trend_14d", valueNum: await this.trendSlope(patientId, "steps_daily", days(14), now), from: days(14), to: now });

    // --- clinical latest
    const lab = await this.latestObservation(patientId, "4548-4");
    if (lab != null) features.push({ key: "latest_hba1c", valueNum: lab });
    const ldl = await this.latestObservation(patientId, "13457-7");
    if (ldl != null) features.push({ key: "latest_ldl", valueNum: ldl });
    const sys = await this.latestObservation(patientId, "8480-6");
    if (sys != null) features.push({ key: "latest_bp_systolic", valueNum: sys });
    const dia = await this.latestObservation(patientId, "8462-4");
    if (dia != null) features.push({ key: "latest_bp_diastolic", valueNum: dia });

    // --- adherence_score: from check-ins last 7d (medicationTaken bool ratio)
    const adherence = await this.adherenceScore(patientId, days(7), now);
    if (adherence != null) features.push({ key: "adherence_score", valueNum: adherence, from: days(7), to: now });

    // --- engagement_score: app_open events / 7
    const engaged = await this.prisma.engagementEvent.count({
      where: { patientId, occurredAt: { gte: days(7), lte: now } },
    });
    features.push({ key: "engagement_score", valueNum: Math.min(1, engaged / 7), from: days(7), to: now });

    // --- side_effects_present: from last 7 check-ins
    const recentCheckins = await this.prisma.checkin.findMany({
      where: { patientId, submittedAt: { gte: days(7) } },
      orderBy: { submittedAt: "desc" }, take: 14,
    });
    const sideEffectsPresent = recentCheckins.some((c) => Array.isArray((c.payload as any)?.sideEffects) && (c.payload as any).sideEffects.length > 0);
    features.push({ key: "side_effects_present", valueText: String(sideEffectsPresent) });

    // --- primary_constraint: prefer existing feature, else demographics fallback
    const lastConstraint = await this.prisma.patientFeature.findFirst({
      where: { patientId, featureKey: "primary_constraint" },
      orderBy: { computedAt: "desc" },
    });
    if (lastConstraint?.valueText) {
      features.push({ key: "primary_constraint", valueText: lastConstraint.valueText });
    } else {
      const patient = await this.prisma.patient.findUnique({ where: { id: patientId } });
      const fromDemo = (patient?.demographics as any)?.primaryConstraint;
      if (fromDemo) features.push({ key: "primary_constraint", valueText: fromDemo });
    }

    // --- hba1c_trend_8w: slope across observations in last 56 days
    const hba1cSlope = await this.observationSlope(patientId, "4548-4", days(56), now);
    if (hba1cSlope != null) features.push({ key: "hba1c_trend_8w", valueNum: hba1cSlope });

    await this.prisma.$transaction(async (tx) => {
      for (const f of features) {
        await tx.patientFeature.create({
          data: {
            patientId,
            featureKey: f.key,
            valueNum: f.valueNum != null ? new Prisma.Decimal(Number(f.valueNum)) : null,
            valueText: f.valueText ?? null,
            computedAt: now,
            inputsFrom: f.from ?? null,
            inputsTo: f.to ?? null,
          },
        });
      }
    });
    this.log.debug(`recomputed ${features.length} features for ${patientId}`);
  }

  async recomputeAllStale() {
    const cutoff = new Date(Date.now() - 60 * 60 * 1000);
    const ids = await this.prisma.$queryRaw<Array<{ id: string }>>`
      SELECT p.id FROM "Patient" p
      WHERE NOT EXISTS (
        SELECT 1 FROM "PatientFeature" f
        WHERE f."patientId" = p.id AND f."computedAt" >= ${cutoff}
      )
      LIMIT 500`;
    for (const { id } of ids) {
      try { await this.recompute(id); } catch (e) { this.log.error(e); }
    }
  }

  // ── helpers
  private async avg(patientId: string, metric: string, from: Date, to: Date): Promise<number | null> {
    const r = await this.prisma.$queryRaw<Array<{ avg: any; cnt: number }>>`
      SELECT AVG("valueNum") AS avg, COUNT(*)::int AS cnt FROM "WearableSample"
      WHERE "patientId" = ${patientId} AND metric = ${metric}
      AND "bucketStart" >= ${from} AND "bucketStart" < ${to}`;
    if (!r[0] || r[0].cnt === 0) return null;
    return Number(r[0].avg);
  }

  private async trendSlope(patientId: string, metric: string, from: Date, to: Date): Promise<number | null> {
    const rows = await this.prisma.wearableSample.findMany({
      where: { patientId, metric, bucketStart: { gte: from, lt: to } },
      orderBy: { bucketStart: "asc" },
    });
    if (rows.length < 3) return null;
    const xs = rows.map((_, i) => i);
    const ys = rows.map((r) => Number(r.valueNum));
    return linRegSlope(xs, ys);
  }

  private async latestObservation(patientId: string, loinc: string): Promise<number | null> {
    const obs = await this.prisma.clinicalObservation.findFirst({
      where: { patientId, loincCode: loinc },
      orderBy: { effectiveAt: "desc" },
    });
    return obs?.valueNum != null ? Number(obs.valueNum) : null;
  }

  private async observationSlope(patientId: string, loinc: string, from: Date, to: Date): Promise<number | null> {
    const rows = await this.prisma.clinicalObservation.findMany({
      where: { patientId, loincCode: loinc, effectiveAt: { gte: from, lte: to } },
      orderBy: { effectiveAt: "asc" },
    });
    if (rows.length < 2) return null;
    const t0 = rows[0].effectiveAt.getTime();
    const xs = rows.map((r) => (r.effectiveAt.getTime() - t0) / 86400000);
    const ys = rows.map((r) => Number(r.valueNum));
    return linRegSlope(xs, ys);
  }

  private async adherenceScore(patientId: string, from: Date, to: Date): Promise<number | null> {
    const rows = await this.prisma.checkin.findMany({
      where: { patientId, submittedAt: { gte: from, lte: to } },
      orderBy: { submittedAt: "desc" },
    });
    const reports = rows.filter((r) => typeof (r.payload as any)?.medicationTaken === "boolean");
    if (reports.length === 0) return null;
    const taken = reports.filter((r) => (r.payload as any).medicationTaken === true).length;
    return taken / reports.length;
  }
}

function linRegSlope(xs: number[], ys: number[]): number {
  const n = xs.length;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - meanX) * (ys[i] - meanY);
    den += (xs[i] - meanX) ** 2;
  }
  if (den === 0) return 0;
  return num / den;
}
