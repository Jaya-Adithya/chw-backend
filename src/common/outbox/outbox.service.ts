import { PrismaService } from "../prisma/prisma.service";

/**
 * Transactional outbox writer.
 * Callers write domain events inside the same Prisma transaction as the
 * state change. The publisher (separate worker loop) ships them to Redis
 * pub/sub for SSE fanout.
 */

export class OutboxService {
  constructor(private readonly prisma: PrismaService) {}

  async append(
    tx: Pick<PrismaService, "domainEvent">,
    e: { aggregateType: string; aggregateId: string; type: string; payload: unknown },
  ) {
    await tx.domainEvent.create({
      data: {
        aggregateType: e.aggregateType,
        aggregateId: e.aggregateId,
        type: e.type,
        payload: e.payload as never,
      },
    });
  }
}
