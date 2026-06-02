import { Router } from "express";
import { CleaningLogController } from "../controllers/CleaningLogController.js";

import { authMiddleware, checkRole } from "../services/Auth/authMiddleware.js";

const router = Router();

router.get(
  "/cleaning",
  authMiddleware,
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIAS_1_A_4", "GALERIA_3"]),
  CleaningLogController.index,
);

router.post(
  "/cleaning",
  authMiddleware,
  CleaningLogController.store,
);

export { router as cleaningLogRoutes };
