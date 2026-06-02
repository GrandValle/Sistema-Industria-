import { Router } from "express";
import { TamborEstoqueController } from "../controllers/TamborEstoqueController.js";

import { authMiddleware, checkRole } from "../services/Auth/authMiddleware.js";

const routes = Router();
const tamborController = new TamborEstoqueController();



routes.get(
  "/tambores/disponiveis", 
  authMiddleware, 
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIAS_1_A_4", "OPERADOR", "GALERIA_1"]), 
  tamborController.listarDisponiveis
);


routes.post( 
  "/tambores/:id/baixa", 
  authMiddleware, 
  tamborController.darBaixa
);



routes.get(
  "/tambores/baixados", 
  authMiddleware, 
  checkRole(["ADMIN", "GALERIAS_1_A_5", "GALERIAS_1_A_4"]), 
  tamborController.listarBaixados
);

export { routes as tamborRouter };