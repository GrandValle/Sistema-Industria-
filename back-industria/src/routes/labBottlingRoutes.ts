import { Router } from "express";
import { LabBottlingController } from "../controllers/LabBottlingController.js";

import { authMiddleware, checkRole } from "../services/Auth/authMiddleware.js";

const router = Router();

router.get(
  "/lab-bottling",
  authMiddleware,
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIAS_1_A_4", "GALERIA_1"]),
  LabBottlingController.index,
);

router.post(
  "/lab-bottling",
  authMiddleware,
  LabBottlingController.store,
);

export { router as labBottlingRoutes };
