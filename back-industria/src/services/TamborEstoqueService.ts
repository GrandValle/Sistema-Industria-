import { prisma } from "../config/prisma.js";

export class TamborEstoqueService {
  async listarDisponiveis() {
    return await prisma.tamborEstoque.findMany({
      where: {
        status: "DISPONIVEL",
      },
      orderBy: {
        dataEnvaseBag: "asc",
      },
    });
  }
  
  async listarBaixados() {
    return await prisma.tamborEstoque.findMany({
      where: {
        status: {
          in: ["BAIXA_MANUAL", "USADO_ENVASE"], // 👈 Agora ele busca os dois tipos de baixa!
        },
      },
      orderBy: { dataBaixa: "desc" },
    });
  }

  async darBaixa(
    id: number,
    usuarioId: number,
    motivoBaixa: string,
    observacaoBaixa?: string,
  ) {
    const tambor = await prisma.tamborEstoque.findUnique({ where: { id } });

    if (!tambor) {
      throw new Error("Tambor não encontrado.");
    }
    if (tambor.status !== "DISPONIVEL") {
      throw new Error(
        `Este tambor não pode receber baixa manual pois seu status atual é: ${tambor.status}`,
      );
    }

    return await prisma.tamborEstoque.update({
      where: { id },
      data: {
        status: "BAIXA_MANUAL",
        motivoBaixa,
        observacaoBaixa: observacaoBaixa || null,
        dataBaixa: new Date(),
        usuarioBaixaId: usuarioId,
      },
    });
  }
}
