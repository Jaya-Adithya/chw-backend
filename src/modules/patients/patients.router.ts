import { Router, Request, Response } from "express";
import { requireAuth } from "../../common/middleware/auth.middleware";
import { prisma } from "../../prisma";
import { PatientsService } from "./patients.service";
import { PatientStateAssembler } from "./patient-state.assembler";

const patientsRouter = Router();

// We use the prisma instance from the main server
const patientsService = new PatientsService(prisma as any);
const stateAssembler = new PatientStateAssembler(prisma as any);

/**
 * GET /api/v1/patients/me/state
 * Returns the fully assembled PatientState for the current user.
 */
patientsRouter.get("/me/state", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.sub;
    const patient = await patientsService.byUserId(userId);
    
    if (!patient) {
      return res.status(404).json({ 
        statusCode: 404, 
        message: "Patient record not found for this user" 
      });
    }

    const state = await stateAssembler.assemble(patient.id);
    res.json(state);
  } catch (error: any) {
    res.status(500).json({ 
      statusCode: 500, 
      message: error.message || "Internal Server Error" 
    });
  }
});

export default patientsRouter;
