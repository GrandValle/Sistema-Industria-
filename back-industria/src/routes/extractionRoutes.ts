import { Router } from 'express';
import { ExtractionController } from '../controllers/ExtractionController.js';
import { authMiddleware, checkRole } from '../services/Auth/authMiddleware.js';


const router = Router();


router.get(
  '/extraction', 
  authMiddleware, 
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIAS_1_A_4", "GALERIA_4"]), 
  ExtractionController.index
);


router.post(
  '/extraction', 
  authMiddleware, 
);

export { router as extractionRoutes };