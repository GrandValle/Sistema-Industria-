import { Router } from "express";
import { WaterQualityController } from "../controllers/WaterQualityController.js";

import { authMiddleware, checkRole } from "../services/Auth/authMiddleware.js";

const router = Router();

router.get(
  "/water-quality",
  authMiddleware,
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIAS_1_A_4", "GALERIA_2"]),
  WaterQualityController.index,
);

router.post(
  "/water-quality",
  authMiddleware,
  WaterQualityController.store,
);

export { router as waterQualityRoutes };
