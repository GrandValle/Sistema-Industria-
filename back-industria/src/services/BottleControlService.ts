import { prisma } from "../config/prisma.js";

export const BottleControlService = {

    // dados para o site
  async getAll() {
    return await prisma.bottleControl.findMany({
      include: {
        insumos: true, // ttraz a rastreabilidade
      },
      orderBy: { dataControle: "asc" },
    });
  },

  //salvamento para o site
  async create(data: any) {
    return await prisma.bottleControl.create({
      data: {
        usuarioId: Number(data.usuarioId),
        anoMes: data.ano_mes,
        dataControle: new Date(data.data),
        loteProducao: data.lote_producao,
        
        // Não Conformidades e Perdas
        ncGd: data.nc_gd ? Number(data.nc_gd) : 0,
        ncGc: data.nc_gc ? Number(data.nc_gc) : 0,
        ncPerdas: data.nc_perdas ? Number(data.nc_perdas) : 0,

        observacao: data.observacao,

        // Assinaturas
        assinaturaOperador: data.assinatura_operador,
        assinaturaAnalista: data.assinatura_analista,
        assinaturaGerencia: data.assinatura_gerencia,

        // Rastreabilidade (A Lista Dinâmica)
        insumos: {
          create: data.insumos?.map((insumo: any) => ({
            modeloGarrafa: insumo.modelo_garrafa,
            fornecedor: insumo.fornecedor,
            loteGarrafa: insumo.lote_garrafa,
            codigoBarras: insumo.codigo_barras,
          })) || []
        }
      }
    });
  }


};
