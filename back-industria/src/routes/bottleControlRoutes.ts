import { Router } from "express";
import { BottleControlController } from "../controllers/BottleControlController.js";
import { authMiddleware, checkRole } from "../services/Auth/authMiddleware.js";

const router = Router();

router.get(
  "/bottle-control",
  authMiddleware,
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIAS_1_A_4", "GALERIA_4"]),
  BottleControlController.index,
);

router.post(
  "/bottle-control",
  authMiddleware,
  BottleControlController.store,
);

export { router as bottleControlRoutes };
