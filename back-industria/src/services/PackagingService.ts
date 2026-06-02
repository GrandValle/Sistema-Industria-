import { prisma } from "../config/prisma.js";

export const PackagingService = {
  
    
  async getAll() {
    return await prisma.packagingMonitoramento.findMany({
      include: { registros: true }, 
      orderBy: { data: 'desc' }
    });
  },

  
  async create(data: any) {
    //console.log(data)
   return await prisma.packagingMonitoramento.create({
      data: {
        usuarioId: data.usuarioId ? Number(data.usuarioId) : 1, 
        data: new Date(data.data),
        lote: data.lote,
        assinaturaOperador: data.assinatura_operador,
        
        
        modeloGarrafa: data.modelo_garrafa,
        jornadaInicio: data.jornada_inicio,
        jornadaFim: data.jornada_fim,
        jornadaAlmocoInicio: data.jornada_almoco_ini,
        jornadaAlmocoFim: data.jornada_almoco_fim,

        
        registros: {
          create: data.registros.map((reg: any) => ({
            horario: reg.horario,
            observacao: reg.observacao,
            
            pastPressao: reg.past_pressao ? Number(reg.past_pressao) : null,
            pastTempAgua: reg.past_temp_agua ? Number(reg.past_temp_agua) : null,
            pastTempSuco: reg.past_temp_suco ? Number(reg.past_temp_suco) : null,
            
            lavTemp: reg.lav_temp ? Number(reg.lav_temp) : null,
            envaseBombaHz: reg.envase_bomba_hz ? Number(reg.envase_bomba_hz) : null,
            envaseTempAtual: reg.envase_temp_atual ? Number(reg.envase_temp_atual) : null,
            envaseTempGarrafa: reg.envase_temp_garrafa ? Number(reg.envase_temp_garrafa) : null,
            
            tampVazao: reg.tamp_vazao ? Number(reg.tamp_vazao) : null,
            tampPerda: reg.tamp_perda ? Number(reg.tamp_perda) : null,
          }))
        }
      }
    });
  }
};