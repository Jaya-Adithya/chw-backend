import { PrismaService } from "../../../common/prisma/prisma.service";
import { OutboxService } from "../../../common/outbox/outbox.service";
import { SpruceClient, SpruceFakeClient } from "./spruce.client";


export class SpruceAdapter {
  private readonly log = console;
  private readonly client: SpruceClient;

  constructor(
    private readonly prisma: PrismaService,
    private readonly outbox: OutboxService,
    private readonly cfg: any,
  ) {
    const baseUrl = this.cfg.get("SPRUCE_BASE_URL");
    if (!baseUrl) {
      this.log.warn("SPRUCE_BASE_URL unset — using SpruceFakeClient");
      this.client = new SpruceFakeClient();
    } else {
      this.log.warn("Real Spruce client not implemented — falling back to fake");
      this.client = new SpruceFakeClient();
    }
  }

  createContact(p: { userId: string; name: string; phone?: string }) {
    return this.client.createContact(p);
  }

  /**
   * Send a message via Spruce. Idempotent on clientMessageId at the messages table level.
   * Updates Message + Conversation rows, emits outbox event for SSE fanout.
   */
  async sendOutbound(opts: {
    senderUserId: string;
    patientId: string;
    spruceContactId: string;
    body: string;
    clientMessageId: string;
  }) {
    const conv = await this.findOrCreateConversation(opts.patientId);

    // idempotency at our table level
    const existing = await this.prisma.message.findUnique({
      where: { conversationId_clientMessageId: { conversationId: conv.id, clientMessageId: opts.clientMessageId } },
    });
    if (existing) return existing;

    const queued = await this.prisma.message.create({
      data: {
        conversationId: conv.id,
        clientMessageId: opts.clientMessageId,
        direction: "outbound",
        senderUserId: opts.senderUserId,
        body: opts.body,
        status: "queued",
      },
    });

    let result;
    try {
      result = await this.client.sendMessage({
        spruceContactId: opts.spruceContactId,
        body: opts.body,
        clientMessageId: opts.clientMessageId,
        threadId: conv.spruceThreadId ?? undefined,
      });
    } catch (e: any) {
      await this.prisma.message.update({
        where: { id: queued.id },
        data: { status: "failed", failedAt: new Date(), failureReason: e?.message ?? "send error" },
      });
      throw e;
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.message.update({
        where: { id: queued.id },
        data: {
          spruceMessageId: result.spruceMessageId,
          status: "sent",
          sentAt: new Date(),
        },
      });
      await tx.conversation.update({
        where: { id: conv.id },
        data: {
          spruceThreadId: result.spruceThreadId,
          lastMessageAt: new Date(),
          unreadForPatient: { increment: 1 },
        },
      });
      await this.outbox.append(tx, {
        aggregateType: "conversation", aggregateId: conv.id, type: "messages.changed",
        payload: { messageId: queued.id, status: "sent" },
      });
    });

    return this.prisma.message.findUniqueOrThrow({ where: { id: queued.id } });
  }

  async handleInboundWebhook(body: any) {
    // Find conversation by spruce_thread_id; create if missing.
    const threadId = body.thread_id ?? body.threadId ?? body.spruce_thread_id;
    const contactId = body.contact_id ?? body.contactId ?? body.spruce_contact_id;
    if (!threadId || !contactId) throw new Error("missing thread/contact id");

    const mapping = await this.prisma.identityMapping.findFirst({ where: { spruceContactId: contactId } });
    if (!mapping) throw new Error("no identity mapping for spruceContactId");
    const patient = await this.prisma.patient.findUnique({ where: { userId: mapping.userId } });
    if (!patient) throw new Error("no patient row");

    const conv = await this.prisma.conversation.upsert({
      where: { spruceThreadId: threadId },
      update: {},
      create: { patientId: patient.id, channel: body.channel ?? "chat", spruceThreadId: threadId },
    });

    if (body.kind === "delivered" || body.kind === "read" || body.kind === "failed") {
      const update: any = body.kind === "delivered"
        ? { status: "delivered", deliveredAt: new Date() }
        : body.kind === "read"
        ? { status: "read", readAt: new Date() }
        : { status: "failed", failedAt: new Date(), failureReason: body.reason ?? null };
      const msg = await this.prisma.message.update({
        where: { spruceMessageId: body.message_id },
        data: update,
      }).catch(() => null);
      if (msg) {
        await this.prisma.$transaction(async (tx) => {
          await this.outbox.append(tx, {
            aggregateType: "conversation", aggregateId: conv.id, type: "messages.changed",
            payload: { messageId: msg.id, status: msg.status },
          });
        });
      }
      return;
    }

    // default: inbound message body
    const message = await this.prisma.$transaction(async (tx) => {
      const m = await tx.message.create({
        data: {
          conversationId: conv.id,
          spruceMessageId: body.message_id ?? null,
          direction: "inbound",
          body: body.body ?? "",
          status: "delivered",
          deliveredAt: new Date(),
          rawInbound: body as never,
        },
      });
      await tx.conversation.update({
        where: { id: conv.id },
        data: { lastMessageAt: new Date(), unreadForTeam: { increment: 1 } },
      });
      await this.outbox.append(tx, {
        aggregateType: "conversation", aggregateId: conv.id, type: "messages.new",
        payload: { messageId: m.id },
      });
      return m;
    });
    return message;
  }

  private async findOrCreateConversation(patientId: string) {
    const existing = await this.prisma.conversation.findFirst({ where: { patientId, channel: "chat" } });
    if (existing) return existing;
    return this.prisma.conversation.create({ data: { patientId, channel: "chat" } });
  }
}
