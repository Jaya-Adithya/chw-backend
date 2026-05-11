import { Router, Request, Response } from "express";
import { requireAuth } from "../../common/middleware/auth.middleware";
import { prisma } from "../../prisma";

const checkinsRouter = Router();

/**
 * POST /api/v1/checkins
 * Create a new check-in for the authenticated patient.
 */
checkinsRouter.post("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.sub;
    const patient = await prisma.patient.findUnique({ where: { userId } });

    if (!patient) {
      return res.status(404).json({ statusCode: 404, message: "Patient not found" });
    }

    const { kind, payload } = req.body;

    const checkin = await prisma.checkin.create({
      data: {
        patientId: patient.id,
        kind: kind ?? "daily",
        payload: payload ?? {},
      },
    });

    res.status(201).json(checkin);
  } catch (error: any) {
    res.status(500).json({ statusCode: 500, message: error.message });
  }
});

/**
 * GET /api/v1/checkins
 * List check-ins for the authenticated patient.
 */
checkinsRouter.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.sub;
    const patient = await prisma.patient.findUnique({ where: { userId } });

    if (!patient) {
      return res.json([]);
    }

    const checkins = await prisma.checkin.findMany({
      where: { patientId: patient.id },
      orderBy: { submittedAt: "desc" },
      take: 50,
    });

    res.json(checkins);
  } catch (error: any) {
    res.status(500).json({ statusCode: 500, message: error.message });
  }
});

export default checkinsRouter;
