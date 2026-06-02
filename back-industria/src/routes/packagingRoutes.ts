import { Router } from 'express';
import { PackagingController } from '../controllers/PackagingController.js';
import { authMiddleware, checkRole } from '../services/Auth/authMiddleware.js';


const router = Router();



router.get(
  '/packaging', 
  authMiddleware, 
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIAS_1_A_4", "GALERIA_4"]), 
  PackagingController.index
);



router.post(
  '/packaging', 
  authMiddleware, 
  PackagingController.store
);

export { router as packagingRoutes };