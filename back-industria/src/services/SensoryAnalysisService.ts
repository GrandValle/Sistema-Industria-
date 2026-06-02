import { prisma } from "../config/prisma.js";
import { TipoAnaliseSensorial, CriterioSensorial } from "@prisma/client";

export const SensoryAnalysisService = {
  async getAll() {
    return await prisma.sensoryAnalysis.findMany({
      include: {
        scores: true,
      },
      orderBy: { dataAnalise: "desc" },
    });
  },

  async create(data: any) {
    console.log("Dados recebidos:", data);

    const mapTipoAnalise = (tipo: string): TipoAnaliseSensorial => {
      const tipoUpper = tipo?.toUpperCase();
      return tipoUpper === "GELEIA_DOCE" ? "GELEIA_DOCE" : "SUCO";
    };

    const mapCriterio = (criterio: string): CriterioSensorial => {
      const mapping: Record<string, CriterioSensorial> = {
        aparencia: "APARENCIA",
        sabor: "SABOR",
        acidez: "ACIDEZ",
        docura: "DOCURA",
        aroma: "AROMA",
        cor: "COR",
        textura: "TEXTURA",
        avaliacao_global: "AVALIACAO_GLOBAL",
      };

      return mapping[criterio.toLowerCase()] || "AVALIACAO_GLOBAL";
    };

    const buildScoresArray = (data: any) => {
      const scores: Array<{ criterio: CriterioSensorial; nota: number }> = [];

      if (data.aparencia !== undefined) {
        scores.push({
          criterio: CriterioSensorial.APARENCIA,
          nota: Number(data.aparencia),
        });
      }
      if (data.sabor !== undefined) {
        scores.push({
          criterio: CriterioSensorial.SABOR,
          nota: Number(data.sabor),
        });
      }
      if (data.acidez !== undefined) {
        scores.push({
          criterio: CriterioSensorial.ACIDEZ,
          nota: Number(data.acidez),
        });
      }
      if (data.docura !== undefined) {
        scores.push({
          criterio: CriterioSensorial.DOCURA,
          nota: Number(data.docura),
        });
      }
      if (data.aroma !== undefined) {
        scores.push({
          criterio: CriterioSensorial.AROMA,
          nota: Number(data.aroma),
        });
      }
      if (data.cor !== undefined) {
        scores.push({
          criterio: CriterioSensorial.COR,
          nota: Number(data.cor),
        });
      }
      if (data.textura !== undefined) {
        scores.push({
          criterio: CriterioSensorial.TEXTURA,
          nota: Number(data.textura),
        });
      }
      if (data.avaliacao_global !== undefined) {
        scores.push({
          criterio: CriterioSensorial.AVALIACAO_GLOBAL,
          nota: Number(data.avaliacao_global),
        });
      }

      return scores;
    };

    const scoresArray = buildScoresArray(data);
    console.log("Scores construídos:", scoresArray);

    const createData: any = {
      usuarioId: Number(data.usuarioId),
      tipoAnalise: mapTipoAnalise(data.tipo_analise),
      dataAnalise: new Date(data.data),
      lote: data.lote || "NÃO INFORMADO",
      comentarios: data.comentarios,
    };

    if (scoresArray.length > 0) {
      createData.scores = {
        create: scoresArray,
      };
    }

    return await prisma.sensoryAnalysis.create({
      data: createData,
    });
  },
};
