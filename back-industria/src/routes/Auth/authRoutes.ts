import { Router } from "express";
import { AuthController } from "../../controllers/Auth/AuthController.js";
import { authMiddleware, checkRole } from "../../services/Auth/authMiddleware.js";

const router = Router();



router.get(
  "/auth/operadores", 
  AuthController.listarOperadores
);


router.post(
  "/auth/app/login", 
  AuthController.loginApp
);

router.post(
  "/auth/app/cadastrar", 
  AuthController.cadastrarApp
);




router.get(
  "/auth/usuarios", 
  authMiddleware, 
  checkRole(["ADMIN"]), 
  AuthController.listarTodosUsuarios 
);




router.patch(
  "/auth/usuarios/:id/role", 
  authMiddleware, 
  checkRole(["ADMIN"]), 
  AuthController.atualizarCargo 
);


router.patch(
  "/auth/usuarios/:id/status", 
  authMiddleware, 
  checkRole(["ADMIN"]), 
  AuthController.alternarStatus 
);

export { router as authRoutes };