import * as argon2 from "argon2";
import { createHash } from "node:crypto";
import jwt from "jsonwebtoken";
import { prisma } from "../../prisma";

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  practiceId: string | null;
}

const JWT_SECRET = process.env.JWT_ACCESS_SECRET ?? "dev-only-change-me";
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "dev-only-change-me-refresh";
const JWT_TTL = process.env.JWT_ACCESS_TTL ?? "15m";
const JWT_REFRESH_TTL = process.env.JWT_REFRESH_TTL ?? "30d";

export class AuthService {
  async validate(email: string, password: string) {
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user || !user.passwordHash) throw new Error("invalid credentials");
    const ok = await argon2.verify(user.passwordHash, password);
    if (!ok) throw new Error("invalid credentials");
    if (user.status !== "active") throw new Error("user not active");
    return user;
  }

  async issueTokens(user: { id: string; email: string; role: string; practiceId: string | null }) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      practiceId: user.practiceId,
    };
    
    const access = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_TTL });
    const refresh = jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: JWT_REFRESH_TTL });

    await prisma.session.create({
      data: {
        userId: user.id,
        refreshTokenHash: createHash("sha256").update(refresh).digest("hex"),
        expiresAt: new Date(Date.now() + 30 * 24 * 3600 * 1000),
      },
    });
    return { access, refresh };
  }

  async refresh(refreshToken: string) {
    let payload: JwtPayload;
    try {
      payload = jwt.verify(refreshToken, JWT_REFRESH_SECRET) as JwtPayload;
    } catch {
      throw new Error("invalid refresh");
    }
    const hash = createHash("sha256").update(refreshToken).digest("hex");
    const session = await prisma.session.findFirst({
      where: { userId: payload.sub, refreshTokenHash: hash, expiresAt: { gt: new Date() } },
    });
    if (!session) throw new Error("session not found");
    return this.issueTokens({
      id: payload.sub, email: payload.email, role: payload.role, practiceId: payload.practiceId,
    });
  }

  async logout(userId: string) {
    await prisma.session.deleteMany({ where: { userId } });
  }
}
