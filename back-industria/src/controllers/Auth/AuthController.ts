import type { Request, Response } from "express";
import { AuthService } from "../../services/Auth/AuthService.js";
import { prisma } from "../../config/prisma.js";
import bcrypt from "bcrypt";

export const AuthController = {
  async listarOperadores(req: Request, res: Response) {
    try {
      const operadores = await AuthService.listarOperadores();
      return res.status(200).json(operadores);
    } catch (error: any) {
      return res.status(500).json({ error: "Erro ao buscar operadores" });
    }
  },

  async loginApp(req: Request, res: Response) {
    try {
      const { id, senha } = req.body;

      const resultado = await AuthService.loginApp(Number(id), senha);
      
      return res.status(200).json(resultado);
    } catch (error: any) {
      return res
        .status(400)
        .json({ error: error.message || "Erro ao fazer login" });
    }
  },

  async cadastrarApp(req: Request, res: Response) {
    try {
      const { nome, senha, role, masterPass } = req.body;

      console.log("Senha digitada na tela:", masterPass);
      console.log("Senha salva no .env:", process.env.MASTER_PASSWORD);

      const rolesCriticos = ["ADMIN", "GALERIAS_1_A_5", "GALERIA_5"];

      if (rolesCriticos.includes(role)) {
        if (!masterPass || masterPass !== process.env.MASTER_PASSWORD) {
          return res
            .status(401)
            .json({ error: "Código de autorização inválido ou ausente." });
        }
      }

      const resultado = await AuthService.cadastrarOperador(
        nome,
        senha,
        String(role),
      );

      return res.status(201).json(resultado);
    } catch (error: any) {
      return res
        .status(400)
        .json({ error: error.message || "Erro ao cadastrar operador" });
    }
  },

  async listarTodosUsuarios(req: Request, res: Response) {
    try {
      const usuarios = await AuthService.listarTodosUsuarios();
      return res.status(200).json(usuarios);
    } catch (error) {
      return res
        .status(500)
        .json({ error: "Erro na listagem administrativa." });
    }
  },

  async atualizarCargo(req: Request, res: Response) {
    const { id } = req.params;
    const { role, masterPass } = req.body;

    const adminLogado = (req as any).user;

    const rolesCriticos = ["ADMIN", "GALERIAS_1_A_5", "GALERIA_5"];

    if (rolesCriticos.includes(role)) {
      if (!masterPass) {
        return res.status(401).json({
          error: "A sua senha de login é obrigatória para esta ação.",
        });
      }

      const adminData = await prisma.usuario.findUnique({
        where: { id: adminLogado.id },
      });

      if (!adminData) {
        return res
          .status(401)
          .json({ error: "Erro na autenticação do administrador." });
      }

      const senhaValida = await bcrypt.compare(
        String(masterPass),
        String(adminData.senha),
      );

      if (!senhaValida) {
        return res
          .status(401)
          .json({ error: "Senha incorreta. Autorização negada." });
      }
    }

    try {
      const atualizado = await AuthService.alterarCargo(Number(id), role);
      return res.status(200).json(atualizado);
    } catch (error) {
      return res.status(500).json({ error: "Erro ao atualizar cargo." });
    }
  },

  async alternarStatus(req: Request, res: Response) {
    const { id } = req.params;

    try {
      const atualizado = await AuthService.alternarStatusUsuario(Number(id));
      return res.status(200).json(atualizado);
    } catch (error) {
      return res
        .status(500)
        .json({ error: "Erro ao alterar status do usuário." });
    }
  },
};
