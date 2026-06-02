import { Router } from 'express';
import { ReportController } from '../controllers/ReportController.js';

import { authMiddleware, checkRole } from "../services/Auth/authMiddleware.js";

const routes = Router();
const reportController = new ReportController();


routes.post(
  '/reports', 
  authMiddleware, 
  reportController.create
);


routes.get(
  '/reports', 
  authMiddleware, 
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIAS_1_A_4"]), 
  reportController.list
);


routes.get(
  '/reports/:id', 
  authMiddleware, 
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIAS_1_A_4"]), 
  reportController.getById
);

export { routes as reports };