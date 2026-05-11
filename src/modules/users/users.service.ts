
import * as argon2 from "argon2";
import { PrismaService } from "../../common/prisma/prisma.service";


export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async createPatient(input: {
    email: string; password: string; practiceId: string; timezone?: string;
  }) {
    const passwordHash = await argon2.hash(input.password);
    return this.prisma.user.create({
      data: {
        email: input.email.toLowerCase(),
        passwordHash,
        role: "patient",
        practiceId: input.practiceId,
        timezone: input.timezone ?? "America/New_York",
      },
    });
  }

  byId(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  byEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  }
}
