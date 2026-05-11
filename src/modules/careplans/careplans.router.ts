import { Router, Request, Response } from "express";
import { requireAuth } from "../../common/middleware/auth.middleware";
import { prisma } from "../../prisma";

const careplansRouter = Router();

/**
 * GET /api/v1/careplans/me
 * Get the active care plan for the authenticated patient.
 */
careplansRouter.get("/me", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.sub;
    const patient = await prisma.patient.findUnique({ where: { userId } });

    if (!patient) {
      return res.status(404).json({ statusCode: 404, message: "Patient not found" });
    }

    const carePlan = await prisma.carePlan.findFirst({
      where: {
        patientId: patient.id,
        status: { in: ["active", "pending_approval"] },
      },
      orderBy: { generatedAt: "desc" },
      include: {
        phases: {
          orderBy: { ordinal: "asc" },
          include: {
            interventions: true,
          },
        },
      },
    });

    if (!carePlan) {
      return res.json(null);
    }

    res.json(carePlan);
  } catch (error: any) {
    res.status(500).json({ statusCode: 500, message: error.message });
  }
});

export default careplansRouter;
