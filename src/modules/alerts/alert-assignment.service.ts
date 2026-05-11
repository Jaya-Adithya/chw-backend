
import { PrismaService } from "../../common/prisma/prisma.service";


export class AlertAssignmentService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Load-balanced pick of an active champion in the patient's practice.
   * Falls back to the patient's default champion, then null (ops dashboard).
   */
  async pickChampion(patientId: string, _severity: string): Promise<string | null> {
    const patient = await this.prisma.patient.findUnique({
      where: { id: patientId }, select: { practiceId: true, championId: true },
    });
    if (!patient) return null;

    const candidates = await this.prisma.user.findMany({
      where: { role: "champion", status: "active", practiceId: patient.practiceId ?? undefined },
      select: { id: true },
    });
    if (candidates.length === 0) return patient.championId;

    const counts = await this.prisma.alert.groupBy({
      by: ["assignedTo"],
      where: { status: { in: ["open", "acknowledged"] }, assignedTo: { in: candidates.map((c) => c.id) } },
      _count: { _all: true },
    });
    const map = new Map(counts.map((c) => [c.assignedTo!, c._count._all]));
    candidates.sort((a, b) => (map.get(a.id) ?? 0) - (map.get(b.id) ?? 0));
    return candidates[0].id;
  }
}
