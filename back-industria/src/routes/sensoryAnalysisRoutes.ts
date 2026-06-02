import { Router } from "express";
import { SensoryAnalysisController } from "../controllers/SensoryAnalysisController.js";

import { authMiddleware, checkRole } from "../services/Auth/authMiddleware.js";

const router = Router();

router.get(
  "/sensory-analysis",
  authMiddleware,
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIAS_1_A_4", "GALERIA_4"]),
  SensoryAnalysisController.index,
);

router.post(
  "/sensory-analysis",
  authMiddleware,
  SensoryAnalysisController.store,
);

export { router as sensoryAnalysisRoutes };
