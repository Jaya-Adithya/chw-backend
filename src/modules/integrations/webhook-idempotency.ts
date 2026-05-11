import { PrismaService } from "../../common/prisma/prisma.service";


export class WebhookIdempotency {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Records the inbound delivery and returns false if it's a duplicate.
   * Caller should still attempt processing only when this returns true.
   */
  async claim(opts: {
    source: "athena" | "keragon" | "spruce";
    externalId: string;
    signature?: string;
    headers?: Record<string, unknown>;
    body: unknown;
  }) {
    try {
      await this.prisma.webhookDelivery.create({
        data: {
          source: opts.source,
          externalId: opts.externalId,
          signature: opts.signature,
          headers: (opts.headers ?? {}) as never,
          body: opts.body as never,
        },
      });
      return true;
    } catch (e: any) {
      // unique violation → duplicate
      if (e?.code === "P2002") {
        await this.prisma.webhookDelivery.update({
          where: { source_externalId: { source: opts.source, externalId: opts.externalId } },
          data: { status: "duplicate" },
        });
        return false;
      }
      throw e;
    }
  }

  async markProcessed(source: string, externalId: string, error?: string) {
    await this.prisma.webhookDelivery.update({
      where: { source_externalId: { source, externalId } },
      data: { status: error ? "failed" : "processed", processedAt: new Date(), error: error ?? null },
    });
  }
}
