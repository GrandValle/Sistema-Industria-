import { prisma } from "../config/prisma.js";

export const SweetsService = {
  async getAll() {
    return await prisma.sweetsMonitoramento.findMany({
      include: {
        recepcoes: true,
        ingredientes: {
          include: {
            fruta: true,
            agua: true,
            acucar: true,
            pectina: true,
            suco: true,
          },
        },
        analises: { include: { analiseFruta: true, analiseDoce: true } },
        perdasProducao: true,
        perdasEmbalagem: {
          include: { potes: true, tampas: true, rotulos: true },
        },
      },
      orderBy: { data: "desc" },
    });
  },

  async create(data: any) {
    return await prisma.sweetsMonitoramento.create({
      data: {
        usuarioId: data.usuarioId ? Number(data.usuarioId) : 1,
        loteProduto: data.lote_produto,
        data: new Date(data.data),
        observacoes: data.observacoes,
        assinaturaResponsavel: data.assinatura_responsavel,

        // Horários de Processo (Novos campos)
        horaIniEnvase: data.hora_ini_envase,
        horaFimEnvase: data.hora_fim_envase,
        horaIniPasteurizacao: data.hora_ini_pasteurizacao,
        horaFimPasteurizacao: data.hora_fim_pasteurizacao,

        // Monitoramento de °Brix (Nova Tabela Filha)
        brixHorarios:
          data.brix_horarios && data.brix_horarios.length > 0
            ? {
                create: data.brix_horarios.map((bh: any) => ({
                  horario: bh.horario,
                  brix: bh.brix ? Number(bh.brix) : null,
                })),
              }
            : undefined,

        recepcoes: {
          create: data.recepcoes.map((rec: any) => ({
            turno: rec.turno,
            produtor: rec.produtor,
            fruta: rec.fruta,
            variedade: rec.variedade,
            horaIni: rec.hora_ini,
            horaFim: rec.hora_fim,
            pesoTotalKg: rec.peso_total_kg ? Number(rec.peso_total_kg) : null,
            volPolpaKg: rec.vol_polpa_kg ? Number(rec.vol_polpa_kg) : null,
            volDoceKg: rec.vol_doce_kg ? Number(rec.vol_doce_kg) : null,
            totalPotes: rec.total_potes ? Number(rec.total_potes) : null,
            totalCaixas: rec.total_caixas ? Number(rec.total_caixas) : null,
          })),
        },

        ingredientes: {
          create: data.ingredientes.map((ing: any) => ({
            fruta: {
              create: {
                variedadeMarca: ing.ingrediente_fruta?.variedade_marca,
                fornecedor: ing.ingrediente_fruta?.fornecedor,
                pesoKg: Number(ing.ingrediente_fruta?.peso_kg || 0),
              },
            },
            agua: {
              create: {
                variedadeMarca: ing.ingrediente_agua?.variedade_marca,
                fornecedor: ing.ingrediente_agua?.fornecedor,
                pesoKg: Number(ing.ingrediente_agua?.peso_kg || 0),
              },
            },
            acucar: {
              create: {
                variedadeMarca: ing.ingrediente_acucar?.variedade_marca,
                fornecedor: ing.ingrediente_acucar?.fornecedor,
                pesoKg: Number(ing.ingrediente_acucar?.peso_kg || 0),
              },
            },
            pectina: {
              create: {
                variedadeMarca: ing.ingrediente_pectina?.variedade_marca,
                fornecedor: ing.ingrediente_pectina?.fornecedor,
                pesoKg: Number(ing.ingrediente_pectina?.peso_kg || 0),
              },
            },
            suco: {
              create: {
                variedadeMarca: ing.ingrediente_suco?.variedade_marca,
                fornecedor: ing.ingrediente_suco?.fornecedor,
                pesoKg: Number(ing.ingrediente_suco?.peso_kg || 0),
              },
            },
          })),
        },

        analises: {
          create: data.analises.map((ana: any) => ({
            analiseFruta: {
              create: {
                brix: Number(ana.analise_fruta?.brix || 0),
                acidez: Number(ana.analise_fruta?.acidez || 0),
                relacao: Number(ana.analise_fruta?.relacao || 0),
                ph: Number(ana.analise_fruta?.ph || 0),
              },
            },
            analiseDoce: {
              create: {
                brix: Number(ana.analise_doce?.brix || 0),
                acidez: Number(ana.analise_doce?.acidez || 0),
                relacao: Number(ana.analise_doce?.relacao || 0),
                ph: Number(ana.analise_doce?.ph || 0),
              },
            },
          })),
        },

        perdasProducao: {
          create: data.perdas_producao.map((perda: any) => ({
            perdaPontoPreto: Number(perda.perda_ponto_preto || 0),
            perdaCorpoEstranho: Number(perda.perda_corpo_estranho || 0),
            perdaPoteQuebrado: Number(perda.perda_pote_quebrado || 0),
            perdaPoteContaminado: Number(perda.perda_pote_contaminado || 0),
            perdaTampaAmassada: Number(perda.perda_tampa_amassada || 0),
            perdaFaltaLote: perda.perda_falta_lote,
            perdaExtras: perda.perda_extras,
          })),
        },

        perdasEmbalagem: {
          create: data.perdas_embalagem.map((emb: any) => ({
            potes: {
              create: {
                fornecedor: emb.emb_potes?.fornecedor,
                naoConforme: Number(emb.emb_potes?.nao_conforme || 0),
                quebraEstoque: Number(emb.emb_potes?.quebra_estoque || 0),
              },
            },
            tampas: {
              create: {
                fornecedor: emb.emb_tampas?.fornecedor,
                naoConforme: Number(emb.emb_tampas?.nao_conforme || 0),
                quebraEstoque: Number(emb.emb_tampas?.quebra_estoque || 0),
              },
            },
            rotulos: {
              create: {
                fornecedor: emb.emb_rotulos?.fornecedor,
                naoConforme: Number(emb.emb_rotulos?.nao_conforme || 0),
                quebraEstoque: Number(emb.emb_rotulos?.quebra_estoque || 0),
              },
            },
          })),
        },
      },
    });
  },
};
