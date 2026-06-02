import type { TipoPraga } from '@prisma/client';
import { prisma } from '../config/prisma.js'; 

export const PestControlService = {
  
  async getAll() {
    return await prisma.pestControl.findMany({
      include: {
        registros: true 
      },
      orderBy: { dtReferencia: 'desc' }
    });
  },

  async create(data: any) {
    console.log("📥 CHEGOU NO BACKEND PRAGAS:", data);

    const normalizeEnum = (str: string) => {
      if (!str) return str;
      return str
        .normalize('NFD') 
        .replace(/[\u0300-\u036f]/g, '') 
        .toUpperCase(); 
    };

    const registrosParaSalvar: any[] = [];

    if (data.registros) {
      
      for (const [chave, registro] of Object.entries<any>(data.registros)) {
        
        
        if (Number(registro.quantidade) > 0) {
          const [area, praga] = chave.split('_'); 

          registrosParaSalvar.push({
            area: area,
            tipoPraga: normalizeEnum(praga),
            quantidade: Number(registro.quantidade),
            numeroArmadilha: String(registro.armadilha || "1") 
          });
        }
      }
    }

    return await prisma.pestControl.create({
      data: {
        dtReferencia: new Date(data.data),
        
        usuarioId: data.usuarioId ? Number(data.usuarioId) : 1, 
        observacoesGerais: data.observacoes_gerais || null,

        registros: {
          create: registrosParaSalvar,
        },
      },
    });
  }
};