
import { PrismaService } from "../../common/prisma/prisma.service";
import { AuditService } from "../../common/audit/audit.service";

/**
 * Sole writer of IdentityMapping. Adapters MUST go through this.
 * Direct DB writes from adapter modules are forbidden by code review
 * (and, optionally, by separating Postgres roles in production).
 */

export class IdentityMappingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  resolve(userId: string) {
    return this.prisma.identityMapping.findUnique({ where: { userId } });
  }

  byAthenaPatient(athenaPatientId: string, athenaDepartmentId: string) {
    return this.prisma.identityMapping.findUnique({
      where: { athenaPatientId_athenaDepartmentId: { athenaPatientId, athenaDepartmentId } },
    });
  }

  async linkAthena(userId: string, athenaPatientId: string, athenaDepartmentId: string, actor?: string) {
    const before = await this.resolve(userId);
    const after = await this.prisma.identityMapping.upsert({
      where: { userId },
      update: { athenaPatientId, athenaDepartmentId, athenaLinkedAt: new Date() },
      create: { userId, athenaPatientId, athenaDepartmentId, athenaLinkedAt: new Date() },
    });
    await this.audit.record({
      actorUserId: actor, action: "identity.link_athena", entityType: "IdentityMapping",
      entityId: userId, before, after,
    });
    return after;
  }

  async linkKeragon(userId: string, keragonConnectionId: string, provider: string, actor?: string) {
    const before = await this.resolve(userId);
    const after = await this.prisma.identityMapping.upsert({
      where: { userId },
      update: { keragonConnectionId, keragonProvider: provider, keragonLinkedAt: new Date() },
      create: { userId, keragonConnectionId, keragonProvider: provider, keragonLinkedAt: new Date() },
    });
    await this.audit.record({
      actorUserId: actor, action: "identity.link_keragon", entityType: "IdentityMapping",
      entityId: userId, before, after,
    });
    return after;
  }

  async linkSpruce(userId: string, spruceContactId: string, actor?: string) {
    const before = await this.resolve(userId);
    const after = await this.prisma.identityMapping.upsert({
      where: { userId },
      update: { spruceContactId, spruceLinkedAt: new Date() },
      create: { userId, spruceContactId, spruceLinkedAt: new Date() },
    });
    await this.audit.record({
      actorUserId: actor, action: "identity.link_spruce", entityType: "IdentityMapping",
      entityId: userId, before, after,
    });
    return after;
  }
}
