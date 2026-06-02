import { prisma } from "../config/prisma.js";

export const WineService = {
  //rota para o sitee
  async getAll() {
    return await prisma.wineMonitoramento.findMany({
      include: {
        recepcoes: true,
        vinificacoes: true,
        analisesMosto: true,
        analisesVinho: true,
      },
      orderBy: { createdAt: "desc" },
    });
  },

  //salvamento no app
  async create(data: any) {
    console.log(data)
    return await prisma.wineMonitoramento.create({
      data: {
        usuarioId: data.usuarioId ? Number(data.usuarioId) : 1, // Fixado até termos sistema de login
        assinaturaAnalista: data.assinatura_analista,
        assinaturaGerencia: data.assinatura_gerencia,

        // Receção de Uvas
        recepcoes: {
          create:
            data.recepcoes?.map((rec: any) => ({
              dataRecepcao: rec.data_recepcao,
              produtor: rec.produtor,
              area: rec.area,
              variedade: rec.variedade,
              qtdCaixas: rec.qtd_caixas ? Number(rec.qtd_caixas) : null,
              pesoUvaKg: rec.peso_uva_kg ? Number(rec.peso_uva_kg) : null,
              volumeL: rec.volume_l ? Number(rec.volume_l) : null,
              rendimentoPct: rec.rendimento_pct
                ? Number(rec.rendimento_pct)
                : null,
            })) || [],
        },

        // Vinificação
        vinificacoes: {
          create:
            data.vinificacoes?.map((vin: any) => ({
              dataHora: vin.data_hora,
              tempC: vin.temp_c ? Number(vin.temp_c) : null,
              densidade: vin.densidade ? Number(vin.densidade) : null,
              aroma: vin.aroma,
              remontagem: vin.remontagem,
              trasfega: vin.trasfega,
              turbidez: String(vin.turbidez), // Convertendo pra string caso o app mande número
              acucarCorrecao: vin.acucar_correcao,
              leveduraClarificante: vin.levedura_clarificante,
              conservanteAntiox: vin.conservante_antiox,
              tanqueVol: vin.tanque_vol,
            })) || [],
        },

        // Análise de Mosto
        analisesMosto: {
          create:
            data.analises_mosto?.map((mosto: any) => ({
              variedade: mosto.variedade,
              brix: mosto.brix ? Number(mosto.brix) : null,
              att: mosto.att ? Number(mosto.att) : null,
              ratio: mosto.ratio ? Number(mosto.ratio) : null,
              ph: mosto.ph ? Number(mosto.ph) : null,
              densidade: mosto.densidade ? Number(mosto.densidade) : null,
              observacao: mosto.observacao,
            })) || [],
        },

        // Análise do Vinho Pronto
        analisesVinho: {
          create:
            data.analises_vinho?.map((vinho: any) => ({
              densidade: vinho.densidade ? Number(vinho.densidade) : null,
              alcool: vinho.alcool ? Number(vinho.alcool) : null,
              acidez: vinho.acidez ? Number(vinho.acidez) : null,
              acidezVolatil: vinho.acidez_volatil
                ? Number(vinho.acidez_volatil)
                : null,
              so2Total: vinho.so2_total ? Number(vinho.so2_total) : null,
              so2Livre: vinho.so2_livre ? Number(vinho.so2_livre) : null,
              acucar: vinho.acucar ? Number(vinho.acucar) : null,
              cor620: vinho.cor_620 ? Number(vinho.cor_620) : null,
              turbidez: vinho.turbidez ? Number(vinho.turbidez) : null,
            })) || [],
        },
      },
    });
  },
};
