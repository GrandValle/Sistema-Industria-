import { Router } from "express";
import { LabWineController } from "../controllers/LabWineController.js";

import { authMiddleware, checkRole } from "../services/Auth/authMiddleware.js";

const router = Router();

router.get(
  "/lab-wine",
  authMiddleware,
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIAS_1_A_4", "GALERIA_1"]),
  LabWineController.index,
);

router.post(
  "/lab-wine",
  authMiddleware,
  LabWineController.store,
);

export { router as labWineRoutes };
