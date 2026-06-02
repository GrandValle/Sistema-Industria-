import { Router } from 'express';
import { WineController } from '../controllers/WineController.js';
import { authMiddleware, checkRole } from '../services/Auth/authMiddleware.js';


const router = Router();


router.get(
  '/wine', 
  authMiddleware, 
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIAS_1_A_4", "GALERIA_4"]), 
  WineController.index
);


router.post(
  '/wine', 
  authMiddleware, 
  WineController.store
);

export { router as wineRoutes };