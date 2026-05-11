
import { PrismaService } from "../../common/prisma/prisma.service";
import { IdentityMappingService } from "../identity/identity-mapping.service";
import { AthenaAdapter } from "../integrations/athena/athena.adapter";
import { SpruceAdapter } from "../integrations/spruce/spruce.adapter";
import { OutboxService } from "../../common/outbox/outbox.service";
import type { IntakeInput } from "@centered/schemas";


export class IntakeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly identity: IdentityMappingService,
    private readonly athena: AthenaAdapter,
    private readonly spruce: SpruceAdapter,
    private readonly outbox: OutboxService,
  ) {}

  /**
   * Onboarding flow §10.1, condensed:
   * intake → athena search/create → identity link → spruce contact provisioned →
   * patient row + intake_completed_at + initial pull job event.
   */
  async submit(userId: string, input: IntakeInput) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error("user not found");
    if (user.role !== "patient") throw new Error("intake is for patients");

    const matches = await this.athena.searchPatient({
      firstName: input.demographics.firstName,
      lastName: input.demographics.lastName,
      dob: input.demographics.dob,
      practiceId: user.practiceId ?? undefined,
    });

    let athenaPatientId: string;
    let athenaDepartmentId: string;
    if (matches.length === 0) {
      const created = await this.athena.createPatient({
        firstName: input.demographics.firstName,
        lastName: input.demographics.lastName,
        dob: input.demographics.dob,
        sex: input.demographics.sex,
        practiceId: user.practiceId ?? "default",
      });
      athenaPatientId = created.athenaPatientId;
      athenaDepartmentId = created.athenaDepartmentId;
    } else if (matches.length === 1) {
      athenaPatientId = matches[0].athenaPatientId;
      athenaDepartmentId = matches[0].athenaDepartmentId;
    } else {
      // Per design: never auto-resolve. Surface as ambiguous-link task.
      // For Phase 1 demo we record an Alert and bail.
      await this.prisma.alert.create({
        data: {
          patientId: (await this.findOrTempPatient(userId)).id,
          ruleId: "patient_link_ambiguous",
          severity: "warn",
          title: "Patient link ambiguous",
          summary: `Athena returned ${matches.length} matches; manual link required`,
          triggeredBy: { matches } as never,
        },
      });
      throw new Error("athena_ambiguous_match");
    }

    return this.prisma.$transaction(async (tx) => {
      const patient = await tx.patient.upsert({
        where: { userId },
        update: {
          demographics: input.demographics as never,
          intakeCompletedAt: new Date(),
        },
        create: {
          userId,
          practiceId: user.practiceId,
          intakeCompletedAt: new Date(),
          demographics: { ...input.demographics } as never,
        },
      });

      await this.identity.linkAthena(userId, athenaPatientId, athenaDepartmentId, userId);
      const sprucePromise = this.spruce.createContact({
        userId, name: `${input.demographics.firstName} ${input.demographics.lastName}`,
        phone: input.demographics.phone,
      });
      const spruceContact = await sprucePromise;
      await this.identity.linkSpruce(userId, spruceContact.spruceContactId, userId);

      // Optionally write the constraint to features so rule engine can pick up immediately.
      if (input.primaryConstraint) {
        await tx.patientFeature.create({
          data: {
            patientId: patient.id,
            featureKey: "primary_constraint",
            valueText: input.primaryConstraint,
            computedAt: new Date(),
          },
        });
      }

      await this.outbox.append(tx, {
        aggregateType: "patient", aggregateId: patient.id, type: "patient.intake_completed",
        payload: { athenaPatientId },
      });

      return patient;
    });
  }

  private async findOrTempPatient(userId: string) {
    const existing = await this.prisma.patient.findUnique({ where: { userId } });
    if (existing) return existing;
    return this.prisma.patient.create({
      data: { userId, demographics: {} as never },
    });
  }
}
