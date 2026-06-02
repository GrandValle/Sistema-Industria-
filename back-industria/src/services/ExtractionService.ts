import { prisma } from "../config/prisma.js";

export const ExtractionService = {
  //para dados do site
  async getAll() {
    return await prisma.extractionControl.findMany({
      include: {
        temperaturas: true,
        analises: true,
        tambores: true,
      },
      orderBy: { dataRecepcao: "desc" },
    });
  },

  //salvamento do app
  async create(data: any) {
    console.log(data)
    return await prisma.extractionControl.create({
      data: {
        usuarioId: Number(data.usuarioId),
        anoMes: data.ano_mes,
        dataRecepcao: new Date(data.data_recepcao),

        //  Recepção
        produtor: data.produtor,
        area: data.area,
        variedade: data.variedade,
        qtdCaixas: data.qtd_caixas ? Number(data.qtd_caixas) : null,
        pesoTotalKg: data.peso_total_kg ? Number(data.peso_total_kg) : null,
        horaIniExtracao: data.hora_ini_extracao,
        horaFimExtracao: data.hora_fim_extracao,
        rendimentoLiqPct: data.rendimento_liq_pct
          ? Number(data.rendimento_liq_pct)
          : null,

        // Insumos
        enzimaTipo: data.enzima_tipo,
        enzimaFornecedor: data.enzima_forn,
        enzimaTotalMl: data.enzima_total_ml
          ? Number(data.enzima_total_ml)
          : null,
        bagLote: data.bag_lote,
        bagFornecedor: data.bag_forn,
        bagNaoConforme: data.bag_nao_conforme
          ? Number(data.bag_nao_conforme)
          : null,

        // Assinaturas e Observações
        observacao: data.observacao,
        assinaturaAnalista: data.assinatura_analista,
        assinaturaGerencia: data.assinatura_gerencia,

        // 1. Temperaturas (Convertendo os 3 blocos do App para as 3 linhas no Banco)
        temperaturas: {
          create: [
            {
              etapa: "ENZIMATICO",
              tempIni: data.temp_enzimatico?.temp_ini
                ? Number(data.temp_enzimatico.temp_ini)
                : null,
              tempFim: data.temp_enzimatico?.temp_fim
                ? Number(data.temp_enzimatico.temp_fim)
                : null,
              horaIni: data.temp_enzimatico?.hora_ini,
              horaFim: data.temp_enzimatico?.hora_fim,
            },
            {
              etapa: "PASTEURIZACAO",
              tempIni: data.temp_pasteurizacao?.temp_ini
                ? Number(data.temp_pasteurizacao.temp_ini)
                : null,
              tempFim: data.temp_pasteurizacao?.temp_fim
                ? Number(data.temp_pasteurizacao.temp_fim)
                : null,
              horaIni: data.temp_pasteurizacao?.hora_ini,
              horaFim: data.temp_pasteurizacao?.hora_fim,
            },
            {
              etapa: "ENVASE",
              tempIni: data.temp_envase?.temp_ini
                ? Number(data.temp_envase.temp_ini)
                : null,
              tempFim: data.temp_envase?.temp_fim
                ? Number(data.temp_envase.temp_fim)
                : null,
              horaIni: data.temp_envase?.hora_ini,
              horaFim: data.temp_envase?.hora_fim,
            },
          ],
        },

        // 2. Análises Físico-Químicas (Mapeando a Uva e o Suco)
        analises: {
          create: [
            {
              tipo: "UVA",
              brix: data.analise_uva?.brix
                ? Number(data.analise_uva.brix)
                : null,
              acidez: data.analise_uva?.acidez
                ? Number(data.analise_uva.acidez)
                : null,
              relacao: data.analise_uva?.relacao
                ? Number(data.analise_uva.relacao)
                : null,
              ph: data.analise_uva?.ph ? Number(data.analise_uva.ph) : null,
              densidade: data.analise_uva?.densidade
                ? Number(data.analise_uva.densidade)
                : null,
            },
            {
              tipo: "SUCO",
              brix: data.analise_suco?.brix
                ? Number(data.analise_suco.brix)
                : null,
              acidez: data.analise_suco?.acidez
                ? Number(data.analise_suco.acidez)
                : null,
              relacao: data.analise_suco?.relacao
                ? Number(data.analise_suco.relacao)
                : null,
              ph: data.analise_suco?.ph ? Number(data.analise_suco.ph) : null,
              densidade: data.analise_suco?.densidade
                ? Number(data.analise_suco.densidade)
                : null,
            },
          ],
        },

        // 3. Tambores (A nossa lista dinâmica do App)
        tambores: {
          create:
            data.tambores?.map((tambor: any) => ({
              numero: tambor.numero,
              volumeL: tambor.volume_L ? Number(tambor.volume_L) : 0,
            })) || [],
        },
      },
    });
  },
};
