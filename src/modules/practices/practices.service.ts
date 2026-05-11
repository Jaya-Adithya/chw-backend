
import { PrismaService } from "../../common/prisma/prisma.service";


export class PracticesService {
  constructor(private readonly prisma: PrismaService) {}

  byId(id: string) {
    return this.prisma.practice.findUnique({ where: { id } });
  }

  list() {
    return this.prisma.practice.findMany({ orderBy: { name: "asc" } });
  }
}
