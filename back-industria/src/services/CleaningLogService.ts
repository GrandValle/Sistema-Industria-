import type { TipoSolucao2 } from "@prisma/client";
import { prisma } from "../config/prisma.js";

export const CleaningLogService = {
  // dados para o site
  async getAll() {
    return await prisma.cleaningLog.findMany({
      include: {
        solucoes: true,// Traz a lista de soluções químicas usadas
      },
      orderBy: { dtReferencia: "desc" },
    });
  },

  async create(data: any) {
    console.log(data)

    const formatTime = (timeString: string) => {
      if (!timeString) return null;
      const [hours, minutes] = timeString.split(':');
      const paddedHours = hours.padStart(2, '0');
      return new Date(`1970-01-01T${paddedHours}:${minutes}:00Z`);
    }

    const mapearSolucao = (sigla: string): TipoSolucao2 => {
      const mapa: Record<string, TipoSolucao2> = {
        S1: "SODA_CAUSTICA",
        S2: "ACIDO_NITRICO",
        S3: "ACIDO_PERACETICO",
        S4: "HIPOCLORITO",
      };
      return mapa[sigla as keyof typeof mapa]; 
    };

    return await prisma.cleaningLog.create({
      data: {
        usuarioId: Number(data.usuarioId),
        area: data.area,
        dtReferencia: new Date(data.data),

        // Dados Iniciais
        phAguaInicial: data.ph_agua_inicial
          ? Number(data.ph_agua_inicial)
          : null,

        // Processo de Limpeza (CIP)
        horaInicioLimpeza: formatTime(data.hora_inicio_limpeza),
        horaFimLimpeza: formatTime(data.hora_fim_limpeza),
        concentracaoPercentual: data.concentracao_pct
          ? Number(data.concentracao_pct)
          : null,
        temperaturaCelsius: data.temperatura_c
          ? Number(data.temperatura_c)
          : null,

        // Processo de Enxágue
        horaInicioEnxague: formatTime(data.hora_inicio_enxague),
        horaFimEnxague: formatTime(data.hora_fim_enxague),
        phAguaEnxague: data.ph_agua_enxague
          ? Number(data.ph_agua_enxague)
          : null,

        // Observações e Assinaturas
        observacao: data.observacao,
        operador: data.operador,
        responsavelAnalista: data.responsavel_analista,
        responsavelGerencia: data.responsavel_gerencia,

        // Mapeamento Dinâmico do Array de Soluções (S1, S2, ...)
        solucoes: {
          create:
            data.tipo_solucao?.map((sigla: string) => ({
              tipo: mapearSolucao(sigla),
            })) || [],
        },
      },
    });
  },
};
