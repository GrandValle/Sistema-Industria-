import { Router } from "express";
import { EnvaseControleController } from "../controllers/EnvaseControleController.js";

import { authMiddleware, checkRole } from "../services/Auth/authMiddleware.js";

const router = Router();

router.get(
  "/envase-controle",
  authMiddleware,
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIAS_1_A_4", "GALERIA_4"]),
  EnvaseControleController.index,
);

router.post(
  "/envase-controle",
  authMiddleware,
  EnvaseControleController.store,
);

export { router as envaseControleRoutes };
