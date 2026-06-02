import { prisma } from "../config/prisma.js";

export const RaisinMonitoramentoService = {
  async getAll() {
    return await prisma.raisinMonitoramento.findMany({
      include: {
        lotes: true,
      },
      orderBy: { dataInicio: "desc" },
    });
  },

  async create(data: any) {
    console.log(data);

    let loteRecord = await prisma.lote.findUnique({
      where: { cdLote: data.lote || "LOTE-INDEFINIDO" },
    });

    if (!loteRecord) {
      loteRecord = await prisma.lote.create({
        data: {
          cdLote: data.lote || "LOTE-INDEFINIDO",
          descricao: "Lote criado automaticamente pelo Monitoramento de Passas",
          ativo: true,
        },
      });
    }

    return await prisma.raisinMonitoramento.create({
      data: {
        usuarioId: data.usuarioId ? Number(data.usuarioId) : 1,

        lote: data.lote || "LOTE-INDEFINIDO",
        variedade: data.variedade,
        brixFruta: data.brix_fruta ? Number(data.brix_fruta) : null,

        dataInicio: new Date(data.data_inicio),
        dataFim: new Date(data.data_fim),
        tempSecagemC: data.temp_secagem_c ? Number(data.temp_secagem_c) : null,

        pesoInicialKg: data.peso_ini_kg ? Number(data.peso_ini_kg) : null,
        pesoFinalKg: data.peso_fim_kg ? Number(data.peso_fim_kg) : null,

        rendimentoPct: data.rendimento_pct ? Number(data.rendimento_pct) : null,
        umidadePct: data.umidade_pct ? Number(data.umidade_pct) : null,
        qtdEmbalagemUn: data.qtd_embalagem_un
          ? Number(data.qtd_embalagem_un)
          : null,

        observacao: data.observacao,
        assinaturaAnalista: data.assinatura_analista,

        lotes: {
          connect: { id: loteRecord.id },
        },
      },
    });
  },
};
