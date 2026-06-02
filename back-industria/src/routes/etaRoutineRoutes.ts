import { Router } from "express";
import { EtaRoutineController } from "../controllers/EtaRoutineController.js";

import { authMiddleware, checkRole } from "../services/Auth/authMiddleware.js";

const router = Router();

router.get(
  "/eta-routine",
  authMiddleware,
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIAS_1_A_4", "GALERIA_2"]),
  EtaRoutineController.index,
);

router.post(
  "/eta-routine",
  authMiddleware,
  EtaRoutineController.store,
);

export { router as etaRoutineRoutes };
