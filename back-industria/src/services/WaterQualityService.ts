import { prisma } from "../config/prisma.js";

export const WaterQualityService = {
  async getAll() {
    return await prisma.waterQuality.findMany({
      orderBy: { data: "desc" },
    });
  },

 async create(data: any) {
    console.log("📥 CHEGOU NO BACKEND:", data);

    return await prisma.waterQuality.create({
      data: {
        data: new Date(data.data), // 👈 Ajustado de dtReferencia para data
        usuarioId: data.usuarioId ? Number(data.usuarioId) : 1,
        responsavel: data.responsavel,
        
        turno: data.turno, 
        hora: data.hora,   
        
        // 👇 Tudo ajustado para os nomes curtos do seu schema
        ph01: data.ph_01 ? Number(data.ph_01) : null,
        ph03: data.ph_03 ? Number(data.ph_03) : null,
        
        cloro02: data.cloro_02 ? Number(data.cloro_02) : null,
        cloro03: data.cloro_03 ? Number(data.cloro_03) : null,
        
        turbidez01: data.turbidez_01 ? Number(data.turbidez_01) : null,
        turbidez03: data.turbidez_03 ? Number(data.turbidez_03) : null,
        
        obs: data.obs || null, // 👈 Ajustado de observacoes para obs
      },
    });
  }
};
