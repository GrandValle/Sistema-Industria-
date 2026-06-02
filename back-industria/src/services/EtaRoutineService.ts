import { prisma } from "../config/prisma.js";

export const EtaRoutineService = {
  async getAll() {
    return await prisma.etaRoutine.findMany({
      orderBy: { data: "desc" }, 
    });
  },

  async create(data: any) {
    console.log("📥 CHEGOU NO BACKEND ETA:", data);

    return await prisma.etaRoutine.create({
      data: {
        data: new Date(data.data), 
        usuarioId: data.usuarioId ? Number(data.usuarioId) : 1,
        responsavel: data.responsavel,
        
        turno: data.turno,
        hora: data.hora,
        
        phAguaBruta: data.ph_agua_bruta ? Number(data.ph_agua_bruta) : null,
        cloroAguaClorada: data.cloro_agua_clorada ? Number(data.cloro_agua_clorada) : null,
        
        limpezaFiltros: Boolean(data.limpeza_filtros),
        aberturaValvulas: Boolean(data.abertura_valvulas),

        
        barrilhaAguaL: data.barrilha?.agua_L ? Number(data.barrilha.agua_L) : null,
        barrilhaProdutoG: data.barrilha?.produto_g ? Number(data.barrilha.produto_g) : null,
        barrilhaFluxoPct: data.barrilha?.fluxo_pct ? Number(data.barrilha.fluxo_pct) : null,

        
        sulfatoAguaL: data.sulfato?.agua_L ? Number(data.sulfato.agua_L) : null,
        sulfatoProdutoG: data.sulfato?.produto_g ? Number(data.sulfato.produto_g) : null,
        sulfatoFluxoPct: data.sulfato?.fluxo_pct ? Number(data.sulfato.fluxo_pct) : null,

        
        cloroAguaL: data.cloro_sol?.agua_L ? Number(data.cloro_sol.agua_L) : null,
        cloroProdutoG: data.cloro_sol?.produto_g ? Number(data.cloro_sol.produto_g) : null,
        cloroFluxoPct: data.cloro_sol?.fluxo_pct ? Number(data.cloro_sol.fluxo_pct) : null,
      },
    });
  }
};