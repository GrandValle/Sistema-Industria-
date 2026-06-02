import { Router } from "express";
import { StockController } from "../controllers/StockController.js";

import { authMiddleware, checkRole } from "../services/Auth/authMiddleware.js";

const router = Router();
const stockController = new StockController();


router.get(
  "/inventory", 
  authMiddleware, 
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIA_5"]), 
  stockController.getInventory
);

export { router as corporeRmEstoque };