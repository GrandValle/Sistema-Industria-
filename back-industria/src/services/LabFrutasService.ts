import { prisma } from "../config/prisma.js";

export const LabFrutasService = {
  async getAll() {
    return await prisma.labFrutas.findMany({
      include: {
        variedade: true,
        area: true,
        linha: true,
      },
      orderBy: { dtReferencia: "desc" },
    });
  },

  async create(data: any) {
    let variedadeRecord = await prisma.variedade.findFirst({
      where: { nmVariedade: data.variedade || "Não Informada" },
    });
    if (!variedadeRecord) {
      variedadeRecord = await prisma.variedade.create({
        data: { nmVariedade: data.variedade || "Não Informada" },
      });
    }

    let areaId = null;
    if (data.area) {
      let areaRecord = await prisma.area.findFirst({
        where: { cdArea: data.area },
      });
      if (!areaRecord) {
        areaRecord = await prisma.area.create({ data: { cdArea: data.area } });
      }
      areaId = areaRecord.id;
    }

    let linhaId = null;
    if (data.linha) {
      let linhaRecord = await prisma.linha.findFirst({
        where: { cdLinha: data.linha },
      });
      if (!linhaRecord) {
        linhaRecord = await prisma.linha.create({
          data: { cdLinha: data.linha },
        });
      }
      linhaId = linhaRecord.id;
    }

    return await prisma.labFrutas.create({
      data: {
        usuarioId: Number(data.usuarioId),
        dtReferencia: new Date(data.data),

        variedadeId: variedadeRecord.id,
        areaId: areaId,
        linhaId: linhaId,

        maturacao: data.maturacao,
        cor: data.cor,

        brix: data.brix ? Number(data.brix) : 0,
        ph: data.ph ? Number(data.ph) : 0,
        acidezPercent: data.acidez ? Number(data.acidez) : 0,
        ratio: data.ratio ? Number(data.ratio) : null,
        naoh: data.naoh ? Number(data.naoh) : null,
      },
    });
  },
};
