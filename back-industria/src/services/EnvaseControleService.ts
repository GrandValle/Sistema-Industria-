import { prisma } from "../config/prisma.js";

export const EnvaseControleService = {
  async getAll() {
    return await prisma.envaseControle.findMany({
      include: {
        insumos: true,
        embalagens: true,
      },
      orderBy: { data: "desc" },
    });
  },

  async create(data: any) {
    console.log("📦 LENDO PACOTE DE ENVASE:", data);

    const insumosParaSalvar: any[] = [];

    if (data.insumo_garrafa) {
      insumosParaSalvar.push({
        tipo: "GARRAFA",
        lote1: data.insumo_garrafa.lote_1,
        lote2: data.insumo_garrafa.lote_2,
        fornecedor: data.insumo_garrafa.fornecedor,
        naoConforme: data.insumo_garrafa.nao_conforme
          ? Number(data.insumo_garrafa.nao_conforme)
          : null,
        quebraEstoque: data.insumo_garrafa.quebra_estoque
          ? Number(data.insumo_garrafa.quebra_estoque)
          : null,
      });
    }

    if (data.insumo_tampa) {
      insumosParaSalvar.push({
        tipo: "TAMPA",
        lote1: data.insumo_tampa.lote_1,
        lote2: data.insumo_tampa.lote_2,
        fornecedor: data.insumo_tampa.fornecedor,
        naoConforme: data.insumo_tampa.nao_conforme
          ? Number(data.insumo_tampa.nao_conforme)
          : null,
        quebraEstoque: data.insumo_tampa.quebra_estoque
          ? Number(data.insumo_tampa.quebra_estoque)
          : null,
      });
    }

    if (data.insumo_rotulo) {
      insumosParaSalvar.push({
        tipo: "ROTULO",
        lote1: data.insumo_rotulo.lote_1,
        lote2: data.insumo_rotulo.lote_2,
        fornecedor: data.insumo_rotulo.fornecedor,
        naoConforme: data.insumo_rotulo.nao_conforme
          ? Number(data.insumo_rotulo.nao_conforme)
          : null,
        quebraEstoque: data.insumo_rotulo.quebra_estoque
          ? Number(data.insumo_rotulo.quebra_estoque)
          : null,
      });
    }

    const envase = await prisma.envaseControle.create({
      data: {
        usuarioId: data.usuarioId ? Number(data.usuarioId) : 1,
        anoMes: data.ano_mes,
        data: new Date(data.data),
        loteNumero: data.lote_numero,

        modeloGarrafaTampa: data.modelo_garrafa_tampa,
        tempEnvaseC: data.temp_envase_c ? Number(data.temp_envase_c) : null,

        horaInicio: data.hora_ini,
        horaFim: data.hora_fim,
        volTransferidoL: data.vol_transferido_L
          ? Number(data.vol_transferido_L)
          : null,
        totalGarrafas: data.total_garrafas ? Number(data.total_garrafas) : null,
        rendimentoLiquidoPct: data.rendimento_liq_pct
          ? Number(data.rendimento_liq_pct)
          : null,

        brix: data.brix ? Number(data.brix) : null,
        acidez: data.acidez ? Number(data.acidez) : null,
        relacao: data.relacao ? Number(data.relacao) : null,
        ph: data.ph ? Number(data.ph) : null,
        densidade: data.densidade ? Number(data.densidade) : null,
        cor520nm: data.cor_520nm ? Number(data.cor_520nm) : null,

        perdaGF: data.perda_gf ? Number(data.perda_gf) : null,
        perdaGC: data.perda_gc ? Number(data.perda_gc) : null,
        perdaGA: data.perda_ga ? Number(data.perda_ga) : null,
        perdaGD: data.perda_gd ? Number(data.perda_gd) : null,

        observacao: data.observacao,

        assinaturaOperador: data.assinatura_operador,
        assinaturaAnalista: data.assinatura_analista,
        assinaturaGerencia: data.assinatura_gerencia,

        insumos: {
          create: insumosParaSalvar,
        },

        embalagens: {
          create:
            data.embalagens?.map((emb: any) => {
              let dataFormatada = emb.data_embalagem || null;
              if (dataFormatada) {
                dataFormatada = String(dataFormatada).substring(0, 10);
              }
              return {
                dataEmbalagem: dataFormatada,
                garrafasEmbaladas: emb.garrafas_embaladas
                  ? Number(emb.garrafas_embaladas)
                  : null,
                totalCaixas: emb.total_caixas ? Number(emb.total_caixas) : null,
              };
            }) || [],
        },
        fotos: {
          create:
            data.fotos?.map((base64String: string) => {
              const base64Data = base64String.replace(
                /^data:image\/\w+;base64,/,
                "",
              );
              return {
                foto: Buffer.from(base64Data, "base64"),
              };
            }) || [],
        },
      },
    });

    if (data.tamboresUtilizados && data.tamboresUtilizados.length > 0) {
      await prisma.tamborEstoque.updateMany({
        where: {
          id: {
            in: data.tamboresUtilizados,
          },
        },
        data: {
          status: "USADO_ENVASE",
          motivoBaixa: "Envase/Produção", 
          observacaoBaixa: `Utilizado na Ficha de Envase - Lote N° ${data.lote_numero}`, 
          dataBaixa: new Date(), 
          usuarioBaixaId: data.usuarioId ? Number(data.usuarioId) : 1, 
        },
      });

      console.log(
        `📦 MÁGICA: ${data.tamboresUtilizados.length} tambores receberam baixa automática e foram vinculados ao lote de Envase!`,
      );
    }

    return envase;
  },
};
