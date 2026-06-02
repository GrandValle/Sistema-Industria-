import { prisma } from '../config/prisma.js';

export const LabBottlingService = {
    // rota para o site
    async getAll() {
    return await prisma.labBottling.findMany({
      include: {
        lotes: true // vai trazer a relação com a tabela Lote
      },
      orderBy: { dtReferencia: 'desc' }
    });
  },

  async create(data: any) {
    // lidar com o Lote (Encontra ou Cria)
    let loteRecord = await prisma.lote.findUnique({
      where: { cdLote: data.lote || "LOTE-INDEFINIDO" }
    });

    if (!loteRecord) {
      loteRecord = await prisma.lote.create({
        data: {
          cdLote: data.lote || "LOTE-INDEFINIDO",
          descricao: "Lote criado automaticamente pelo Laboratório de Envase",
          ativo: true
        }
      });
    }

    //  Cria a Análise de Envase e vincula ao Lote
    return await prisma.labBottling.create({
      data: {
        usuarioId: Number(data.usuarioId),
        dtReferencia: new Date(data.data),
        lote: data.lote || "LOTE-INDEFINIDO", // String exigida no schema
        modeloGarrafa: data.modelo_garrafa || "Não Informado",

        // Análise Físico-Química
        naoh: data.naoh ? Number(data.naoh) : null,
        brix: data.brix ? Number(data.brix) : null,
        acidezPercent: data.acidez ? Number(data.acidez) : null,
        ratio: data.ratio ? Number(data.ratio) : null,
        ph: data.ph ? Number(data.ph) : null,
        densidade: data.densidade ? Number(data.densidade) : null,
        
      // ---> Mapeando pro banco aqui <---
        cor420nm: data.cor_420nm ? Number(data.cor_420nm) : null,
        cor520nm: data.cor_520nm ? Number(data.cor_520nm) : null,
        cor620nm: data.cor_620nm ? Number(data.cor_620nm) : null,

        // Qualitativo (Texto)
        sensorial: data.sensorial,
        observacao: data.observacao,

        // Vinculando o relacionamento N:N implícito do Prisma
        lotes: {
          connect: { id: loteRecord.id }
        }
      }
    });
  }
};