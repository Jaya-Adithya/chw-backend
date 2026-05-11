import { PrismaService } from "../prisma/prisma.service";


export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async record(entry: {
    actorUserId?: string | null;
    action: string;
    entityType: string;
    entityId?: string;
    before?: unknown;
    after?: unknown;
  }) {
    await this.prisma.auditLog.create({
      data: {
        actorUserId: entry.actorUserId ?? null,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        before: (entry.before ?? null) as never,
        after: (entry.after ?? null) as never,
      },
    });
  }
}
