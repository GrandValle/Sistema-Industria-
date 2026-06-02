import { prisma } from "../config/prisma.js";

export const LabExtractionService = {
  async getAll() {
    return await prisma.labExtraction.findMany({
      include: {
        variedade: true,
        fornecedor: true,

        sequencias: true,
      },
      orderBy: { dtReferencia: "desc" },
    });
  },

  async create(data: any) {
    let variedadeRecord = await prisma.variedade.findFirst({
      where: { nmVariedade: data.variedade },
    });
    if (!variedadeRecord) {
      variedadeRecord = await prisma.variedade.create({
        data: { nmVariedade: data.variedade || "Não Informada" },
      });
    }

    let fornecedorRecord = await prisma.fornecedor.findFirst({
      where: { nmFornecedor: data.fornecedor },
    });
    if (!fornecedorRecord) {
      fornecedorRecord = await prisma.fornecedor.create({
        data: { nmFornecedor: data.fornecedor || "Não Informado" },
      });
    }

    const extracao = await prisma.labExtraction.create({
      data: {
        usuarioId: Number(data.usuarioId), 
        dtReferencia: new Date(data.data),

        variedadeId: variedadeRecord.id,
        fornecedorId: fornecedorRecord.id,

        naoh: data.naoh ? Number(data.naoh) : 0,
        brix: data.brix ? Number(data.brix) : 0,
        acidezPercent: data.acidez ? Number(data.acidez) : 0,
        ph: data.ph ? Number(data.ph) : 0,
        ratio: data.ratio ? Number(data.ratio) : 0,

        densidade: data.densidade ? Number(data.densidade) : 0,
        temperatura: data.temp ? Number(data.temp) : 0,
        aroma: data.aroma || "",

        cor420nm: data.cor_420nm ? Number(data.cor_420nm) : null,
        cor520nm: data.cor_520nm ? Number(data.cor_520nm) : null,
        cor620nm: data.cor_620nm ? Number(data.cor_620nm) : null,

        qtdeBag: data.qtde_bag ? Number(data.qtde_bag) : 0,
        volumeTotal: data.volume ? Number(data.volume) : 0,

        sequencias: {
          create:
            data.sequencias?.map((seq: any) => ({
              numeroInicial: seq.inicio ? Number(seq.inicio) : 0,
              numeroFinal: seq.fim ? Number(seq.fim) : 0,
            })) || [],
        },
      },
    });



    const tamboresParaSalvar: any[] = [];

    if (data.sequencias && data.sequencias.length > 0) {
     for (const seq of data.sequencias) {
        const inicio = Number(seq.inicio);
        const fim = Number(seq.fim);

        if (inicio > 0 && fim >= inicio) {
          for (let i = inicio; i <= fim; i++) {
            tamboresParaSalvar.push({
              numeroTambor: String(i),
              usuarioId: Number(data.usuarioId), 
              dataEnvaseBag: extracao.dtReferencia,

              variedadeUva:
                variedadeRecord.nmVariedade ||
                data.variedade ||
                "Não informada",
              fornecedor: fornecedorRecord.nmFornecedor || "Não informado",
              acidez: data.acidez ? Number(data.acidez) : null,
              relacao: data.ratio ? Number(data.ratio) : null,

              cor420nm: data.cor_420nm ? Number(data.cor_420nm) : null,
              cor520nm: data.cor_520nm ? Number(data.cor_520nm) : null,
              cor620nm: data.cor_620nm ? Number(data.cor_620nm) : null,

              status: "DISPONIVEL",
            });
          }
        }
      }

      if (tamboresParaSalvar.length > 0) {
        await prisma.tamborEstoque.createMany({
          data: tamboresParaSalvar,
        });
      }
    }

    return extracao;
  },
};
