import { Prisma } from "@prisma/client";
import { PrismaService } from "../../../common/prisma/prisma.service";
import { OutboxService } from "../../../common/outbox/outbox.service";
import { AthenaClient, AthenaFakeClient } from "./athena.client";


export class AthenaAdapter {
  private readonly log = console;
  private readonly client: AthenaClient;

  constructor(
    private readonly prisma: PrismaService,
    private readonly outbox: OutboxService,
    private readonly cfg: any,
  ) {
    const baseUrl = this.cfg.get("ATHENA_BASE_URL");
    if (!baseUrl) {
      this.log.warn("ATHENA_BASE_URL unset — using AthenaFakeClient");
      this.client = new AthenaFakeClient();
    } else {
      // Real client wiring goes here once tenant API surface is confirmed.
      this.log.warn("Real Athena client not implemented — falling back to fake");
      this.client = new AthenaFakeClient();
    }
  }

  searchPatient(q: { firstName: string; lastName: string; dob: string; practiceId?: string }) {
    return this.client.searchPatient(q);
  }

  createPatient(p: { firstName: string; lastName: string; dob: string; sex: string; practiceId: string }) {
    return this.client.createPatient(p);
  }

  /**
   * Pull-and-persist for one patient. Idempotent via UNIQUE(source, sourceId).
   * Emits a domain event so feature engine recomputes for affected patient.
   */
  async syncPatient(patientId: string, athenaPatientId: string) {
    const [obs, meds, problems] = await Promise.all([
      this.client.fetchObservations(athenaPatientId),
      this.client.fetchMedications(athenaPatientId),
      this.client.fetchProblems(athenaPatientId),
    ]);

    await this.prisma.$transaction(async (tx) => {
      for (const o of obs) {
        await tx.clinicalObservation.upsert({
          where: { source_sourceId: { source: "athena", sourceId: o.sourceId } },
          update: {},
          create: {
            patientId,
            source: "athena", sourceId: o.sourceId,
            loincCode: o.loincCode, displayName: o.displayName,
            valueNum: o.valueNum != null ? new Prisma.Decimal(o.valueNum) : null,
            valueText: o.valueText, unit: o.unit,
            effectiveAt: new Date(o.effectiveAt), raw: o.raw as never,
          },
        });
      }
      for (const m of meds) {
        await tx.medication.upsert({
          where: { source_sourceId: { source: "athena", sourceId: m.sourceId } },
          update: { status: m.status, dose: m.dose, frequency: m.frequency, endDate: m.endDate ? new Date(m.endDate) : null },
          create: {
            patientId,
            source: "athena", sourceId: m.sourceId,
            rxnormCode: m.rxnormCode, name: m.name, dose: m.dose,
            route: m.route, frequency: m.frequency, status: m.status,
            startDate: m.startDate ? new Date(m.startDate) : null,
            endDate: m.endDate ? new Date(m.endDate) : null,
            raw: m.raw as never,
          },
        });
      }
      for (const p of problems) {
        await tx.problem.upsert({
          where: { source_sourceId: { source: "athena", sourceId: p.sourceId } },
          update: { status: p.status },
          create: {
            patientId,
            source: "athena", sourceId: p.sourceId,
            icd10Code: p.icd10Code, displayName: p.displayName,
            onsetDate: p.onsetDate ? new Date(p.onsetDate) : null,
            status: p.status, raw: p.raw as never,
          },
        });
      }
      await this.outbox.append(tx, {
        aggregateType: "patient", aggregateId: patientId, type: "athena.synced",
        payload: { observations: obs.length, medications: meds.length, problems: problems.length },
      });
    });
  }
}
