import { PrismaService } from "../../common/prisma/prisma.service";

/**
 * Assembles the PatientState read-model from canonical tables.
 * This is the §0 spec view, computed at query time. We do NOT store it.
 */

export class PatientStateAssembler {
  constructor(private readonly prisma: PrismaService) {}

  async assemble(patientId: string) {
    const patient = await this.prisma.patient.findUnique({
      where: { id: patientId },
      include: {
        user: { select: { email: true, timezone: true } },
        carePlans: {
          where: { status: { in: ["active", "pending_approval"] } },
          orderBy: { generatedAt: "desc" },
          take: 1,
          include: {
            phases: { orderBy: { ordinal: "asc" } },
            interventions: true,
          },
        },
      },
    });
    if (!patient) throw new Error("patient not found");

    const [latestObs, meds, problems, wearableLatest, features, openAlerts] = await Promise.all([
      this.latestObservationsByLoinc(patientId),
      this.prisma.medication.findMany({ where: { patientId, status: "active" }, orderBy: { startDate: "desc" } }),
      this.prisma.problem.findMany({ where: { patientId, status: "active" } }),
      this.latestWearableSummary(patientId),
      this.latestFeaturesMap(patientId),
      this.prisma.alert.count({ where: { patientId, status: { in: ["open", "acknowledged"] } } }),
    ]);

    return {
      patientId: patient.id,
      asOf: new Date().toISOString(),
      demographics: patient.demographics,
      clinical: {
        latest: latestObs,
        medications: meds,
        problems: problems,
      },
      wearable: wearableLatest,
      behavioral: {
        adherenceScore: features["adherence_score"] ?? null,
        engagementScore: features["engagement_score"] ?? null,
        primaryConstraint: features["primary_constraint"] ?? (patient.demographics as any)?.primaryConstraint ?? null,
        sideEffectsPresent: features["side_effects_present"] ?? false,
      },
      features,
      carePlan: patient.carePlans[0] ?? null,
      alertsOpen: openAlerts,
    };
  }

  private async latestObservationsByLoinc(patientId: string) {
    const rows = await this.prisma.$queryRaw<Array<{
      loinc_code: string | null; display_name: string | null;
      value_num: any; value_text: string | null; unit: string | null;
      effective_at: Date;
    }>>`
      SELECT DISTINCT ON ("loincCode") "loincCode" AS loinc_code, "displayName" AS display_name,
             "valueNum" AS value_num, "valueText" AS value_text, unit, "effectiveAt" AS effective_at
      FROM "ClinicalObservation"
      WHERE "patientId" = ${patientId} AND "loincCode" IS NOT NULL
      ORDER BY "loincCode", "effectiveAt" DESC`;
    const out: Record<string, any> = {};
    for (const r of rows) {
      const key = mapLoincToKey(r.loinc_code) ?? r.loinc_code!;
      out[key] = {
        value: r.value_num != null ? Number(r.value_num) : r.value_text,
        unit: r.unit, effectiveAt: r.effective_at.toISOString(),
        display: r.display_name,
      };
    }
    return out;
  }

  private async latestWearableSummary(patientId: string) {
    const rows = await this.prisma.$queryRaw<Array<{
      metric: string; value_num: any; bucket_start: Date;
    }>>`
      SELECT DISTINCT ON (metric) metric, "valueNum" AS value_num, "bucketStart" AS bucket_start
      FROM "WearableSample"
      WHERE "patientId" = ${patientId}
      ORDER BY metric, "bucketStart" DESC`;
    const out: Record<string, any> = {};
    for (const r of rows) {
      out[`${r.metric}_latest`] = {
        value: Number(r.value_num),
        bucketStart: r.bucket_start.toISOString(),
      };
    }
    return out;
  }

  private async latestFeaturesMap(patientId: string): Promise<Record<string, number | string | boolean | null>> {
    const rows = await this.prisma.$queryRaw<Array<{
      feature_key: string; value_num: any; value_text: string | null;
    }>>`
      SELECT DISTINCT ON ("featureKey") "featureKey" AS feature_key,
             "valueNum" AS value_num, "valueText" AS value_text
      FROM "PatientFeature"
      WHERE "patientId" = ${patientId}
      ORDER BY "featureKey", "computedAt" DESC`;
    const out: Record<string, number | string | boolean | null> = {};
    for (const r of rows) {
      out[r.feature_key] = r.value_num != null ? Number(r.value_num) : r.value_text;
    }
    return out;
  }
}

function mapLoincToKey(loinc: string | null): string | null {
  switch (loinc) {
    case "4548-4":  return "hba1c";
    case "13457-7": return "ldl";
    case "8480-6":  return "bp_systolic";
    case "8462-4":  return "bp_diastolic";
    default:        return null;
  }
}
