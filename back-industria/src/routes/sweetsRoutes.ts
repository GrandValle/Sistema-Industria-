import { Router } from 'express';
import { SweetsController } from '../controllers/SweetsController.js';
import { authMiddleware, checkRole } from '../services/Auth/authMiddleware.js';


const router = Router();



router.get(
  '/sweets', 
  authMiddleware, 
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIAS_1_A_4", "GALERIA_4", ]), 
  SweetsController.index
);



router.post(
  '/sweets', 
  authMiddleware, 
  SweetsController.store
);

export { router as sweetsRoutes };