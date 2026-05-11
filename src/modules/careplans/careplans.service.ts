
import { PrismaService } from "../../common/prisma/prisma.service";
import { OutboxService } from "../../common/outbox/outbox.service";
import { AuditService } from "../../common/audit/audit.service";
import { FeatureService } from "../features/feature.service";
import { RuleEngineService } from "./rule-engine/rule-engine.service";


export class CarePlansService {
  private readonly log = console;
  constructor(
    private readonly prisma: PrismaService,
    private readonly outbox: OutboxService,
    private readonly audit: AuditService,
    private readonly features: FeatureService,
    private readonly engine: RuleEngineService,
  ) {}

  async generate(patientId: string, actorUserId: string) {
    // Make sure features reflect current data before evaluating.
    await this.features.recompute(patientId);
    const { features, result } = await this.engine.evaluate(patientId);

    if (!result.matched) {
      this.log.warn(`no template matched for ${patientId}: ${result.reason}`);
      throw new Error(JSON.stringify({ code: "no_template_matched", considered: result.considered, features }));
    }

    const template = await this.prisma.carePlanTemplate.findUnique({ where: { slug: result.templateSlug } });
    if (!template) throw new Error("template not found");

    // If there's an active draft, return it instead of stacking drafts.
    const existingDraft = await this.prisma.carePlan.findFirst({
      where: { patientId, status: { in: ["draft", "pending_approval"] } },
      orderBy: { generatedAt: "desc" },
    });
    if (existingDraft) return this.byId(existingDraft.id);

    const plan = await this.prisma.$transaction(async (tx) => {
      const created = await tx.carePlan.create({
        data: {
          patientId,
          templateId: template.id,
          templateVersion: template.version,
          status: "pending_approval",
          primaryConstraint: result.primaryConstraint,
          rationale: result.rationale as never,
          phases: {
            create: result.phases.map((ph, idx) => ({
              ordinal: idx,
              name: ph.name,
              startsWeek: ph.weeks[0],
              endsWeek: ph.weeks[1],
            })),
          },
        },
        include: { phases: { orderBy: { ordinal: "asc" } } },
      });

      // Inflate interventions per-phase
      for (let i = 0; i < result.phases.length; i++) {
        const ph = result.phases[i];
        const phaseRow = created.phases[i];
        for (const iv of ph.interventions) {
          await tx.carePlanIntervention.create({
            data: {
              carePlanId: created.id,
              phaseId: phaseRow.id,
              category: iv.category,
              code: iv.code,
              title: iv.title,
              dose: iv.dose ?? null,
              frequency: iv.frequency ?? null,
              target: (iv.target ?? null) as never,
              decisionRules: (iv.decision_rules ?? null) as never,
              status: "planned",
            },
          });
        }
      }

      for (const m of result.monitoring) {
        await tx.monitoringMetric.create({
          data: {
            carePlanId: created.id,
            metric: m.metric, source: m.source, frequency: m.frequency,
            target: (m.target ?? null) as never,
            triggerRule: m.trigger as never,
          },
        });
      }

      await this.outbox.append(tx, {
        aggregateType: "care_plan", aggregateId: created.id, type: "care_plan.draft_created",
        payload: { patientId, templateSlug: template.slug },
      });
      return created;
    });

    await this.audit.record({
      actorUserId, action: "care_plan.generated", entityType: "CarePlan", entityId: plan.id,
      after: { templateSlug: template.slug, primaryConstraint: result.primaryConstraint },
    });

    return this.byId(plan.id);
  }

  async approve(carePlanId: string, actorUserId: string, signatureNote?: string) {
    const plan = await this.prisma.carePlan.findUnique({ where: { id: carePlanId } });
    if (!plan) throw new Error("care plan not found");
    if (plan.status !== "pending_approval") {
      // idempotent: if already active, return current state
      if (plan.status === "active") return this.byId(carePlanId);
      throw new Error(`cannot approve plan in status ${plan.status}`);
    }

    return this.prisma.$transaction(async (tx) => {
      // supersede any active plan
      await tx.carePlan.updateMany({
        where: { patientId: plan.patientId, status: "active" },
        data: { status: "superseded", supersededById: plan.id },
      });
      const activated = await tx.carePlan.update({
        where: { id: carePlanId },
        data: {
          status: "active",
          approvedByUserId: actorUserId,
          approvedAt: new Date(),
          approvalSignatureNote: signatureNote ?? null,
          activatedAt: new Date(),
        },
        include: { phases: { include: { interventions: true } }, monitoring: true },
      });
      // Activate Phase 1 interventions
      const phase1 = activated.phases.find((p) => p.ordinal === 0);
      if (phase1) {
        await tx.carePlanIntervention.updateMany({
          where: { carePlanId: activated.id, phaseId: phase1.id, status: "planned" },
          data: { status: "active" },
        });
      }
      await this.outbox.append(tx, {
        aggregateType: "care_plan", aggregateId: activated.id, type: "care_plan.activated",
        payload: { patientId: plan.patientId },
      });
      await this.audit.record({
        actorUserId, action: "care_plan.approved", entityType: "CarePlan", entityId: carePlanId,
        before: { status: plan.status }, after: { status: "active" },
      });
      return this.byId(carePlanId);
    });
  }

  async byId(id: string) {
    const p = await this.prisma.carePlan.findUnique({
      where: { id },
      include: {
        template: true,
        phases: { orderBy: { ordinal: "asc" }, include: { interventions: true } },
        interventions: true,
        monitoring: true,
        approvedBy: { select: { id: true, email: true } },
      },
    });
    if (!p) throw new Error("care plan not found");
    return p;
  }

  pendingApproval(practiceId: string | null) {
    return this.prisma.carePlan.findMany({
      where: {
        status: "pending_approval",
        ...(practiceId ? { patient: { practiceId } } : {}),
      },
      orderBy: { generatedAt: "asc" },
      include: {
        patient: { select: { id: true, demographics: true } },
        template: { select: { slug: true, version: true } },
      },
    });
  }

  byPatient(patientId: string) {
    return this.prisma.carePlan.findFirst({
      where: { patientId, status: { in: ["active", "pending_approval"] } },
      orderBy: { generatedAt: "desc" },
      include: {
        phases: { orderBy: { ordinal: "asc" }, include: { interventions: true } },
        monitoring: true,
      },
    });
  }

  async patchIntervention(id: string, actorUserId: string, patch: { status?: string; dose?: string; reason: string }) {
    const before = await this.prisma.carePlanIntervention.findUnique({ where: { id } });
    if (!before) throw new Error("intervention not found");
    const after = await this.prisma.carePlanIntervention.update({
      where: { id },
      data: {
        status: patch.status ?? before.status,
        dose: patch.dose ?? before.dose,
      },
    });
    await this.audit.record({
      actorUserId, action: "intervention.patched", entityType: "CarePlanIntervention",
      entityId: id, before, after: { ...after, reason: patch.reason },
    });
    return after;
  }
}
