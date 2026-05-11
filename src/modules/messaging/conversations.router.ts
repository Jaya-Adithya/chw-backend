import { Router, Request, Response } from "express";
import { requireAuth } from "../../common/middleware/auth.middleware";
import { prisma } from "../../prisma";

const conversationsRouter = Router();

/**
 * GET /api/v1/conversations
 * List conversations for the authenticated patient.
 */
conversationsRouter.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.sub;
    const patient = await prisma.patient.findUnique({ where: { userId } });

    if (!patient) {
      return res.json([]);
    }

    const conversations = await prisma.conversation.findMany({
      where: { patientId: patient.id },
      orderBy: { lastMessageAt: "desc" },
    });

    // Enrich with title/subtitle for the mobile client
    const enriched = conversations.map((c) => ({
      ...c,
      title: channelTitle(c.channel),
      subtitle: channelSubtitle(c.channel),
    }));

    res.json(enriched);
  } catch (error: any) {
    res.status(500).json({ statusCode: 500, message: error.message });
  }
});

/**
 * GET /api/v1/conversations/:id/messages
 * List messages for a specific conversation.
 */
conversationsRouter.get("/:id/messages", requireAuth, async (req: Request, res: Response) => {
  try {
    const messages = await prisma.message.findMany({
      where: { conversationId: req.params.id },
      orderBy: { createdAt: "asc" },
      take: 200,
    });
    res.json(messages);
  } catch (error: any) {
    res.status(500).json({ statusCode: 500, message: error.message });
  }
});

/**
 * POST /api/v1/conversations/:id/messages
 * Send a message to a conversation.
 */
conversationsRouter.post("/:id/messages", requireAuth, async (req: Request, res: Response) => {
  try {
    const { body, clientMessageId } = req.body;
    const userId = (req as any).user.sub;

    const message = await prisma.message.create({
      data: {
        conversationId: req.params.id,
        direction: "outbound",
        senderUserId: userId,
        body,
        clientMessageId: clientMessageId ?? null,
        status: "sent",
        sentAt: new Date(),
      },
    });

    // Update conversation lastMessageAt
    await prisma.conversation.update({
      where: { id: req.params.id },
      data: { lastMessageAt: new Date() },
    });

    res.status(201).json(message);
  } catch (error: any) {
    res.status(500).json({ statusCode: 500, message: error.message });
  }
});

function channelTitle(channel: string): string {
  switch (channel) {
    case "chat": return "Care Team";
    case "sms": return "SMS Messages";
    case "voice": return "Voice Messages";
    case "video": return "Video Consult";
    default: return "Care Team";
  }
}

function channelSubtitle(channel: string): string {
  switch (channel) {
    case "chat": return "Secure messaging with your care team";
    case "sms": return "SMS-based communication";
    case "voice": return "Voice message thread";
    case "video": return "Video consultation channel";
    default: return "Care team conversation";
  }
}

export default conversationsRouter;
