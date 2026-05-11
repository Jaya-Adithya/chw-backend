import { EventEmitter } from "node:events";
import { PrismaService } from "../prisma/prisma.service";

/**
 * Outbox publisher: drains DomainEvent rows whose publishedAt is null and
 * emits them on a process-local EventEmitter. The SSE gateway subscribes here.
 *
 * Production: replace EventEmitter with Redis pub/sub for multi-instance fanout.
 */

export class OutboxPublisher {
  private readonly log = console;
  readonly bus = new EventEmitter();

  constructor(private readonly prisma: PrismaService) {
    this.bus.setMaxListeners(100);
  }

  async publishPending(batchSize = 100) {
    const events = await this.prisma.domainEvent.findMany({
      where: { publishedAt: null },
      orderBy: { id: "asc" },
      take: batchSize,
    });
    if (events.length === 0) return 0;

    for (const e of events) {
      this.bus.emit(e.type, {
        id: e.id.toString(),
        aggregateType: e.aggregateType,
        aggregateId: e.aggregateId,
        type: e.type,
        payload: e.payload,
        occurredAt: e.occurredAt,
      });
      this.bus.emit("*", e);
    }
    await this.prisma.domainEvent.updateMany({
      where: { id: { in: events.map((e) => e.id) } },
      data: { publishedAt: new Date() },
    });
    this.log.debug(`published ${events.length} events`);
    return events.length;
  }
}
