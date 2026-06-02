import { prisma } from "../config/prisma.js";

export const LabWineService = {
  // dados para o site
  async getAll() {
    return await prisma.labWine.findMany({
      include: {
        analista: { select: { nmUsuario: true } }, // traz o nome do analista
        lote: true, // traz os dados do lote
      },
      orderBy: { dtReferencia: "desc" },
    });
  },

  // Grava o JSON do App
  async create(data: any) {
    const cdLote = String(data.loteId || data.lote || "LOTE-INDEFINIDO");

     let loteRecord = await prisma.lote.findUnique({
    where: { cdLote: cdLote }, 
  });

    if (!loteRecord) {
    loteRecord = await prisma.lote.create({
      data: {
        cdLote: cdLote,
        descricao: "Lote criado automaticamente pelo Laboratório de Vinhos",
        ativo: true,
      },
    });
  }
    // 2. Cria a Análise de Vinho
    return await prisma.labWine.create({
      data: {
        dtReferencia: new Date(data.data),

        analistaId: data.usuarioId,

        marcaTq: data.marcaTq || "Não informada",
        loteId: loteRecord.id,

        alcoolPercent: data.alcoolPercent ? Number(data.alcoolPercent) : null,
        densidade: data.densidade ? Number(data.densidade) : null,
        acidezTotalGL: data.acidezTotalGL ? Number(data.acidezTotalGL) : null,
        acidezVolatilGL: data.acidezVolatilGL ? Number(data.acidezVolatilGL) : null,
        so2TotalGL: data.so2TotalGL ? Number(data.so2TotalGL) : null,
        so2LivreGL: data.so2LivreGL ? Number(data.so2LivreGL) : null,
        turbidezNTU: data.turbidezNTU ? Number(data.turbidezNTU) : null,
        indiceCorIC: data.indiceCorIC ? Number(data.indiceCorIC) : null,
        ph: data.ph ? Number(data.ph) : null,
        acucarGL: data.acucarGL ? Number(data.acucarGL) : null,

      },
    });
  },
};
