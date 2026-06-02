import { Router } from "express";
import { PestControlController } from "../controllers/PestControlController.js";

import { authMiddleware, checkRole } from "../services/Auth/authMiddleware.js";

const router = Router();

router.get(
  "/pest-control",
  authMiddleware,
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIAS_1_A_4", "GALERIA_3"]),
  PestControlController.index,
);

router.post(
  "/pest-control",
  authMiddleware,
  PestControlController.store,
);

export { router as pestControlRoutes };
