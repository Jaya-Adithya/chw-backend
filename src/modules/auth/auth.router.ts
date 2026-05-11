import { Router, Request, Response, NextFunction } from "express";
import { AuthService } from "./auth.service";
import { LoginInput } from "@centered/schemas";
import { z } from "zod";
import { requireAuth } from "../../common/middleware/auth.middleware";

const authRouter = Router();
const authService = new AuthService();

authRouter.post("/login", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = LoginInput.parse(req.body);
    const user = await authService.validate(data.email, data.password);
    const tokens = await authService.issueTokens(user);
    
    res.status(200).json({
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        practiceId: user.practiceId,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ statusCode: 400, message: (error as any).errors });
    } else if ((error as any).message === "invalid credentials" || (error as any).message === "user not active") {
      res.status(401).json({ statusCode: 401, message: (error as any).message });
    } else {
      next(error);
    }
  }
});

authRouter.post("/refresh", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refresh } = req.body;
    if (!refresh) {
      return res.status(400).json({ statusCode: 400, message: "Refresh token required" });
    }
    const tokens = await authService.refresh(refresh);
    res.status(200).json(tokens);
  } catch (error) {
    if ((error as any).message === "invalid refresh" || (error as any).message === "session not found") {
      res.status(401).json({ statusCode: 401, message: (error as any).message });
    } else {
      next(error);
    }
  }
});

authRouter.post("/logout", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user?.sub;
    if (userId) {
      await authService.logout(userId);
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default authRouter;
