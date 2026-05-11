
import { PrismaService } from "../../common/prisma/prisma.service";


export class PatientsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(opts: {
    practiceId?: string | null;
    championId?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  }) {
    const page = opts.page ?? 1;
    const pageSize = Math.min(opts.pageSize ?? 50, 200);
    const where: any = {};
    if (opts.practiceId) where.practiceId = opts.practiceId;
    if (opts.championId) where.championId = opts.championId;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.patient.findMany({
        where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize,
        include: { user: { select: { email: true, role: true } } },
      }),
      this.prisma.patient.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }

  async byId(id: string) {
    const p = await this.prisma.patient.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, email: true, role: true } },
        primaryProvider: { select: { id: true, email: true } },
        champion: { select: { id: true, email: true } },
      },
    });
    if (!p) throw new Error("patient not found");
    return p;
  }

  byUserId(userId: string) {
    return this.prisma.patient.findUnique({ where: { userId } });
  }

  timeline(patientId: string, since?: Date) {
    return this.prisma.$transaction(async (tx) => {
      const obs = await tx.clinicalObservation.findMany({
        where: { patientId, ...(since ? { effectiveAt: { gte: since } } : {}) },
        orderBy: { effectiveAt: "desc" }, take: 200,
      });
      const wear = await tx.wearableSample.findMany({
        where: { patientId, ...(since ? { bucketStart: { gte: since } } : {}) },
        orderBy: { bucketStart: "desc" }, take: 500,
      });
      const checkins = await tx.checkin.findMany({
        where: { patientId, ...(since ? { submittedAt: { gte: since } } : {}) },
        orderBy: { submittedAt: "desc" }, take: 100,
      });
      const alerts = await tx.alert.findMany({
        where: { patientId, ...(since ? { triggeredAt: { gte: since } } : {}) },
        orderBy: { triggeredAt: "desc" }, take: 100,
      });
      return { observations: obs, wearables: wear, checkins, alerts };
    });
  }
}
