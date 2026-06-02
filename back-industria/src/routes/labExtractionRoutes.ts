import { Router } from "express";
import { LabExtractionController } from "../controllers/LabExtractionController.js";

import { authMiddleware, checkRole } from "../services/Auth/authMiddleware.js";

const router = Router();

router.get(
  "/lab-extractions",
  authMiddleware,
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIAS_1_A_4", "GALERIA_1"]),
  LabExtractionController.index,
);

router.post(
  "/lab-extractions",
  authMiddleware,
  LabExtractionController.store,
);

export { router as labExtractionRoutes };
