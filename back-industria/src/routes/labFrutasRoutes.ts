import { Router } from "express";
import { LabFrutasController } from "../controllers/LabFrutasController.js";

import { authMiddleware, checkRole } from "../services/Auth/authMiddleware.js";

const router = Router();

router.get(
  "/lab-frutas",
  authMiddleware,
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIAS_1_A_4", "GALERIA_1"]),
  LabFrutasController.index,
);

router.post(
  "/lab-frutas",
  authMiddleware,
  LabFrutasController.store,
);

export { router as labFrutasRoutes };
