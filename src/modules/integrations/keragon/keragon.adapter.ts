import { Prisma } from "@prisma/client";
import { PrismaService } from "../../../common/prisma/prisma.service";
import { OutboxService } from "../../../common/outbox/outbox.service";
import { IdentityMappingService } from "../../identity/identity-mapping.service";
import { KeragonClient, KeragonFakeClient, KeragonIngestEnvelope } from "./keragon.client";

const KNOWN_METRICS = new Set([
  "sleep_minutes", "hrv_rmssd", "steps_daily", "heart_rate_avg",
]);


export class KeragonAdapter {
  private readonly log = console;
  private readonly client: KeragonClient;

  constructor(
    private readonly prisma: PrismaService,
    private readonly outbox: OutboxService,
    private readonly identity: IdentityMappingService,
    private readonly cfg: any,
  ) {
    const baseUrl = this.cfg.get("KERAGON_BASE_URL");
    if (!baseUrl) {
      this.log.warn("KERAGON_BASE_URL unset — using KeragonFakeClient");
      this.client = new KeragonFakeClient();
    } else {
      this.log.warn("Real Keragon client not implemented — falling back to fake");
      this.client = new KeragonFakeClient();
    }
  }

  /**
   * Persist an envelope of samples. Idempotent via UNIQUE(patientId, metric, bucketStart).
   * Unknown metric kinds get quarantined into raw + a data_quality alert hook.
   */
  async ingest(envelope: KeragonIngestEnvelope) {
    const mapping = await this.prisma.identityMapping.findFirst({
      where: { keragonConnectionId: envelope.connectionId },
    });
    if (!mapping) throw new Error("no identity mapping for keragon connection");
    const patient = await this.prisma.patient.findUnique({ where: { userId: mapping.userId } });
    if (!patient) throw new Error("no patient row for user");

    const accepted: typeof envelope.samples = [];
    const quarantined: typeof envelope.samples = [];
    for (const s of envelope.samples) {
      if (KNOWN_METRICS.has(s.metric)) accepted.push(s);
      else quarantined.push(s);
    }

    await this.prisma.$transaction(async (tx) => {
      for (const s of accepted) {
        await tx.wearableSample.upsert({
          where: {
            patientId_metric_bucketStart: {
              patientId: patient.id, metric: s.metric, bucketStart: new Date(s.bucketStart),
            },
          },
          update: {},
          create: {
            patientId: patient.id, source: "keragon", provider: envelope.provider,
            metric: s.metric,
            valueNum: new Prisma.Decimal(s.value), unit: s.unit,
            bucketStart: new Date(s.bucketStart), bucketEnd: new Date(s.bucketEnd),
            raw: s as never,
          },
        });
      }
      if (quarantined.length > 0) {
        // Emit a domain event the alert system listens for; data_quality alerts
        // are first-class per §9.
        await this.outbox.append(tx, {
          aggregateType: "patient", aggregateId: patient.id,
          type: "keragon.quarantined",
          payload: { count: quarantined.length, samples: quarantined.slice(0, 5) },
        });
      }
      await this.outbox.append(tx, {
        aggregateType: "patient", aggregateId: patient.id, type: "wearables.ingested",
        payload: { count: accepted.length, provider: envelope.provider },
      });
    });

    return { accepted: accepted.length, quarantined: quarantined.length };
  }
}
