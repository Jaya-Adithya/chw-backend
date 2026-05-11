
import { PrismaService } from "../../common/prisma/prisma.service";
import { OutboxService } from "../../common/outbox/outbox.service";
import { AlertAssignmentService } from "./alert-assignment.service";


export class AlertService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly outbox: OutboxService,
    private readonly assignment: AlertAssignmentService,
  ) {}

  async raise(input: {
    patientId: string;
    carePlanId?: string;
    ruleId: string;
    severity: "info" | "warn" | "critical";
    title: string;
    summary?: string;
    triggeredBy: unknown;
  }) {
    const assignedTo = await this.assignment.pickChampion(input.patientId, input.severity);
    return this.prisma.$transaction(async (tx) => {
      const alert = await tx.alert.create({
        data: {
          patientId: input.patientId,
          carePlanId: input.carePlanId ?? null,
          ruleId: input.ruleId,
          severity: input.severity,
          title: input.title,
          summary: input.summary ?? null,
          triggeredBy: input.triggeredBy as never,
          assignedTo,
        },
      });
      await this.outbox.append(tx, {
        aggregateType: "alert", aggregateId: alert.id, type: "alert.raised",
        payload: { patientId: alert.patientId, severity: alert.severity, ruleId: alert.ruleId, assignedTo },
      });
      return alert;
    });
  }

  list(filter: { status?: string; severity?: string; assignedTo?: string; practiceId?: string | null }) {
    const where: any = {};
    if (filter.status) where.status = filter.status;
    if (filter.severity) where.severity = filter.severity;
    if (filter.assignedTo) where.assignedTo = filter.assignedTo;
    if (filter.practiceId) where.patient = { practiceId: filter.practiceId };
    return this.prisma.alert.findMany({
      where, orderBy: { triggeredAt: "desc" }, take: 100,
      include: { patient: { select: { id: true, demographics: true } } },
    });
  }

  ack(id: string, actorUserId: string) {
    return this.prisma.alert.update({
      where: { id },
      data: { status: "acknowledged", acknowledgedAt: new Date(), assignedTo: actorUserId },
    });
  }

  resolve(id: string, actorUserId: string | undefined, note?: string) {
    return this.prisma.alert.update({
      where: { id },
      data: { status: "resolved", resolvedAt: new Date(), resolutionNote: note ?? null,
              assignedTo: actorUserId ?? undefined },
    });
  }

  escalate(id: string, actorUserId: string) {
    return this.prisma.alert.update({
      where: { id },
      data: { status: "escalated", assignedTo: actorUserId },
    });
  }
}
