import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../../config/prisma.js";

const JWT_SECRET = process.env.JWT_SECRET || "chave_super_secreta_gv";

interface TokenPayload {
  id: number;
  role: string;
  iat: number;
  exp: number;
}

export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ error: "Token não fornecido." });
  }

  const [, token] = authHeader.split(" ");

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as TokenPayload;

    const user = await prisma.usuario.findUnique({
      where: { id: decoded.id },
      select: { blAtivo: true, role: true, nmUsuario: true },
    });

    if (!user) {
      return res
        .status(401)
        .json({ error: "Usuário não encontrado no sistema." });
    }

    if (!user.blAtivo) {
      return res.status(401).json({
        error:
          "Acesso bloqueado. Este usuário foi inativado pelo administrador.",
      });
    }

    (req as any).user = {
      id: decoded.id,
      role: user.role,
      nome: user.nmUsuario,
    };

    return next();
  } catch (err) {
    return res.status(401).json({ error: "Token inválido ou expirado." });
  }
}

export function checkRole(rolesPermitidas: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;

    if (!user || !rolesPermitidas.includes(user.role)) {
      return res
        .status(403)
        .json({
          error:
            "Acesso negado. Nível de permissão insuficiente para este módulo.",
        });
    }

    return next();
  };
}
