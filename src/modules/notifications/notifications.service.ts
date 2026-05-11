
import { PrismaService } from "../../common/prisma/prisma.service";
import { SpruceAdapter } from "../integrations/spruce/spruce.adapter";


export class NotificationsService {
  private readonly log = console;
  constructor(private readonly prisma: PrismaService, private readonly spruce: SpruceAdapter) {}

  /**
   * Decide channel: in-app SSE always; Spruce for outreach to patient.
   * Phase 1: just sends via Spruce when patient is the recipient.
   */
  async outreach(senderUserId: string, patientId: string, body: string) {
    const patient = await this.prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient) throw new Error("patient not found");
    const mapping = await this.prisma.identityMapping.findUnique({ where: { userId: patient.userId } });
    if (!mapping?.spruceContactId) {
      this.log.warn(`patient ${patientId} has no spruceContactId — skipping outreach`);
      return null;
    }
    return this.spruce.sendOutbound({
      senderUserId, patientId,
      spruceContactId: mapping.spruceContactId,
      body,
      clientMessageId: `outreach-${Date.now()}-${patientId.slice(0, 8)}`,
    });
  }
}
