/**
 * Spruce client interface.
 * The exact API surface (auth, endpoint paths, status-lookup endpoint) is the
 * §0 Open Question. Adapter is coded against this interface so the unknowns
 * are localized; the fake implementation makes the messaging UI demoable.
 */
export interface SpruceContact {
  spruceContactId: string;
}

export interface SpruceMessageHandle {
  spruceMessageId: string;
  status: "sent" | "delivered" | "failed";
}

export interface SpruceClient {
  createContact(p: { userId: string; name: string; phone?: string }): Promise<SpruceContact>;
  sendMessage(p: {
    spruceContactId: string;
    body: string;
    clientMessageId: string;
    threadId?: string;
  }): Promise<SpruceMessageHandle & { spruceThreadId: string }>;
}

export class SpruceFakeClient implements SpruceClient {
  private threads = new Map<string, string>();
  async createContact(p: { userId: string; name: string }): Promise<SpruceContact> {
    return { spruceContactId: `SPR-CT-${p.userId.slice(0, 8)}` };
  }
  async sendMessage(p: {
    spruceContactId: string; body: string; clientMessageId: string; threadId?: string;
  }) {
    const threadId = p.threadId ?? this.threads.get(p.spruceContactId) ?? `SPR-TH-${p.spruceContactId}`;
    this.threads.set(p.spruceContactId, threadId);
    return {
      spruceMessageId: `SPR-MSG-${p.clientMessageId}-${Date.now()}`,
      status: "sent" as const,
      spruceThreadId: threadId,
    };
  }
}
