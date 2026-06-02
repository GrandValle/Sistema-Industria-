import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || "chave_super_secreta_gv";

export const AuthService = {
  async listarOperadores() {
    return await prisma.usuario.findMany({
      where: {
        blAtivo: true,
      },
      select: {
        id: true,
        nmUsuario: true,
        role: true,
        blAtivo: true,
      },
      orderBy: {
        id: "asc",
      },
    });
  },

  
  async loginApp(id: number, senhafornecida: string) {
    const usuario = await prisma.usuario.findUnique({
      where: { id },
    });

    if (!usuario) throw new Error("Usuário não encontrado");
    if (!usuario.senha) throw new Error("Usuário não possui senha cadastrada");

    const senhaValida = await bcrypt.compare(senhafornecida, usuario.senha);
    if (!senhaValida) throw new Error("Senha incorreta");

    const token = jwt.sign(
      {
        id: usuario.id,
        role: usuario.role,
        nome: usuario.nmUsuario,
      },
      JWT_SECRET,
      { expiresIn: "1d" },
    );

    return {
      usuario: {
        id: usuario.id,
        nome: usuario.nmUsuario,
        role: usuario.role,
      },
      token,
    };
  },

  async cadastrarOperador(
    nome: string,
    senha: string,
    cargoEscolhido: string = "OPERADOR",
  ) {
    const usuarioExistente = await prisma.usuario.findFirst({
      where: { nmUsuario: nome },
    });

    if (usuarioExistente) {
      throw new Error("Já existe um operador com este nome.");
    }

    const salt = await bcrypt.genSalt(10);
    const senhaHash = await bcrypt.hash(senha, salt);

    const novoOperador = await prisma.usuario.create({
      data: {
        nmUsuario: nome,
        senha: senhaHash,
        role: cargoEscolhido as Role,
        blAtivo: true,
      },
      select: {
        id: true,
        nmUsuario: true,
        role: true,
        blAtivo: true,
      },
    });

    return novoOperador;
  },

  async listarTodosUsuarios() {
    return await prisma.usuario.findMany({
      select: { id: true, nmUsuario: true, role: true, blAtivo: true },
      orderBy: { nmUsuario: "asc" },
    });
  },

  async alterarCargo(id: number, novoRole: string) {
    return await prisma.usuario.update({
      where: { id },
      data: {
        role: novoRole as Role,
      },
    });
  },

  async alternarStatusUsuario(id: number) {
    const user = await prisma.usuario.findUnique({ where: { id } });

    if (!user) throw new Error("Usuário não encontrado");

    return await prisma.usuario.update({
      where: { id },
      data: { blAtivo: !user.blAtivo },
    });
  },
};
