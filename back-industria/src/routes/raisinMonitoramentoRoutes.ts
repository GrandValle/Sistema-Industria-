import { Router } from "express";
import { RaisinMonitoramentoController } from "../controllers/RaisinMonitoramentoController.js";

import { authMiddleware, checkRole } from "../services/Auth/authMiddleware.js";

const router = Router();

router.get(
  "/raisin",
  authMiddleware,
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIAS_1_A_4", "GALERIA_4"]),
  RaisinMonitoramentoController.index,
);

router.post(
  "/raisin",
  authMiddleware,
  RaisinMonitoramentoController.store,
);

export { router as raisinMonitoramentoRoutes };
