"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  RefreshCw,
  BarChart2,
  Table as TableIcon,
  Factory,
  Thermometer,
  Droplet,
  Package,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Beaker,
  FileText,
  CheckCircle2,
  User,
  History,
  X,
  PackageOpen,
  TrendingUp,
  CheckSquare,
} from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { api } from "@/services/api";
import { useUsers } from "@/hooks/useUsers";
import { gerarRelatorioPDF } from "@/utils/pdfGenerator";
import HistoricoRelatorios from "@/components/HistoricoRelatorios";
import { KpiCard } from "@/components/widgets/kpi";

interface InsumoEnvase {
  id: number;
  tipo: string;
  lote1: string;
  lote2: string;
  fornecedor: string;
  naoConforme: number;
  quebraEstoque: number;
}

interface EmbalagemEnvase {
  id: number;
  dataEmbalagem: string;
  garrafasEmbaladas: number;
  totalCaixas: number;
}

interface EnvaseControleData {
  id: number;
  usuarioId: number;
  anoMes: string;
  data: string;
  loteNumero: string;
  modeloGarrafaTampa: string;
  tempEnvaseC: number;
  horaInicio: string;
  horaFim: string;
  volTransferidoL: number;
  totalGarrafas: number;
  rendimentoLiquidoPct: number;
  tamborBagNumero: string | null;
  brix: number;
  acidez: number;
  relacao: number;
  ph: number;
  densidade: number;
  cor520nm: number;
  perdaGF: number;
  perdaGC: number;
  perdaGA: number;
  perdaGD: number;
  observacao: string;
  assinaturaOperador: string;
  assinaturaAnalista: string;
  assinaturaGerencia: string;
  insumos: InsumoEnvase[];
  embalagens: EmbalagemEnvase[];
}

export default function EnvaseControlePage() {
  const [dados, setDados] = useState<EnvaseControleData[]>([]);
  const [loading, setLoading] = useState(true);
  const { getUsername } = useUsers();

  const [busca, setBusca] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");

  const [viewMode, setViewMode] = useState<"tabela" | "graficos">("tabela");
  const [linhasExpandidas, setLinhasExpandidas] = useState<number[]>([]);

  const [isExporting, setIsExporting] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const carregarDados = async () => {
    try {
      setLoading(true);
      const res = await api.get("/envase-controle");
      setDados(res.data);
    } catch (err) {
      console.error("Erro ao buscar Controle de Envase:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const toggleRow = (id: number) => {
    setLinhasExpandidas((prev) =>
      prev.includes(id) ? prev.filter((rowId) => rowId !== id) : [...prev, id],
    );
  };

  const filtrados = useMemo(() => {
    return dados.filter((item) => {
      const lote = item.loteNumero || "";
      const obs = item.observacao || "";
      const user = getUsername(item.usuarioId) || "";
      const temInsumo = item.insumos?.some((ins) =>
        ins.fornecedor.toLowerCase().includes(busca.toLowerCase()),
      );

      const matchTexto =
        lote.toLowerCase().includes(busca.toLowerCase()) ||
        obs.toLowerCase().includes(busca.toLowerCase()) ||
        user.toLowerCase().includes(busca.toLowerCase()) ||
        temInsumo;

      let matchData = true;
      if (item.data) {
        const dataApenasStr = item.data.split("T")[0];
        const dataItem = new Date(`${dataApenasStr}T12:00:00Z`).getTime();

        if (dataInicio) {
          const inicio = new Date(`${dataInicio}T00:00:00Z`).getTime();
          if (dataItem < inicio) matchData = false;
        }
        if (dataFim) {
          const fim = new Date(`${dataFim}T23:59:59Z`).getTime();
          if (dataItem > fim) matchData = false;
        }
      }

      return matchTexto && matchData;
    });
  }, [busca, dataInicio, dataFim, dados, getUsername]);

  const volTotalTransferido = filtrados.reduce(
    (acc, i) => acc + (i.volTransferidoL || 0),
    0,
  );
  const garrafasTotais = filtrados.reduce(
    (acc, i) => acc + (i.totalGarrafas || 0),
    0,
  );
  const rendimentoMedio =
    filtrados.length > 0
      ? (
          filtrados.reduce((acc, i) => acc + (i.rendimentoLiquidoPct || 0), 0) /
          filtrados.length
        ).toFixed(1)
      : "0";
  const perdasTotais = filtrados.reduce(
    (acc, i) => acc + (i.perdaGF + i.perdaGC + i.perdaGA + i.perdaGD),
    0,
  );

  const chartRendimento = useMemo(() => {
    const ordenado = [...filtrados].sort(
      (a, b) => new Date(a.data).getTime() - new Date(b.data).getTime(),
    );
    return ordenado.map((item) => ({
      data: new Date(item.data).toLocaleDateString("pt-BR", {
        timeZone: "UTC",
        day: "2-digit",
        month: "2-digit",
      }),
      lote: item.loteNumero,
      "Rendimento (%)": item.rendimentoLiquidoPct,
      "Vol (L)": item.volTransferidoL,
    }));
  }, [filtrados]);

  const chartPerdas = useMemo(() => {
    return filtrados.slice(0, 15).map((item) => ({
      lote: `Lote ${item.loteNumero}`,
      GF: item.perdaGF,
      GC: item.perdaGC,
      GA: item.perdaGA,
      GD: item.perdaGD,
    }));
  }, [filtrados]);

  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      const userStr = localStorage.getItem("@Industria:User");
      if (!userStr) {
        alert("Sessão expirada. Faça login novamente.");
        setIsExporting(false);
        return;
      }
      const usuarioLogado = JSON.parse(userStr);

      const colunas = [
        "Identificação\n(Data/Lote/Mod)",
        "Produção e Envase\n(Vol/Rend/Total)",
        "Físico-Químico\n(Bx/pH/Ac/Rt/D/C)",
        "Perdas na Linha\n(GF/GC/GA/GD)",
        "Rastreabilidade\n(Insumos Utilizados)",
        "Assinaturas / Obs",
      ];

      const linhas = filtrados.map((item) => {
        const dataFmt = new Date(item.data).toLocaleDateString("pt-BR", {
          timeZone: "UTC",
        });

        const perdasTotal =
          Number(item.perdaGF || 0) +
          Number(item.perdaGC || 0) +
          Number(item.perdaGA || 0) +
          Number(item.perdaGD || 0);

        const insumosTxt =
          item.insumos && item.insumos.length > 0
            ? item.insumos
                .map(
                  (ins) =>
                    `• ${ins.tipo}: ${ins.fornecedor}\n  Lote: ${ins.lote1} | NC: ${ins.naoConforme}`,
                )
                .join("\n\n")
            : "Nenhum insumo registrado.";

        const embalagensTxt =
          item.embalagens && item.embalagens.length > 0
            ? item.embalagens
                .map(
                  (emb) =>
                    `• ${emb.totalCaixas} cx (${emb.garrafasEmbaladas} un)`,
                )
                .join("\n")
            : "Sem fechamento de caixas.";

        return [
          `${dataFmt}\nLote: ${item.loteNumero}\nMod: ${item.modeloGarrafaTampa}\nT: ${item.tempEnvaseC}°C`,

          `Início: ${item.horaInicio}\nFim: ${item.horaFim}\nVol: ${item.volTransferidoL} L\nRend: ${item.rendimentoLiquidoPct}%\nTotal: ${item.totalGarrafas} gfs\n\n[EMBALAGENS]\n${embalagensTxt}`,

          `Bx: ${Number(item.brix).toFixed(1)}\npH: ${Number(item.ph).toFixed(2)}\nAc: ${item.acidez}\nRt: ${item.relacao}\nD: ${item.densidade}\nC520: ${item.cor520nm}`,

          `TOTAL: ${perdasTotal} un\n\nGF: ${item.perdaGF}\nGC: ${item.perdaGC}\nGA: ${item.perdaGA}\nGD: ${item.perdaGD}`,

          insumosTxt,

          `Op: ${item.assinaturaOperador}\nQA: ${item.assinaturaAnalista}\nGer: ${item.assinaturaGerencia || "-"}\n\nObs: ${item.observacao || "N/A"}`,
        ];
      });

      const pdfBlob = await gerarRelatorioPDF({
        titulo: "Laudo Completo de Controle de Envase",
        subtitulo: `Relatório de Produtividade, Qualidade e Rastreabilidade Final (${linhas.length} lotes)`,
        colunas,
        linhas,
        assinatura: "NILSON",
        orientacao: "landscape",
      });

      const base64data = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(pdfBlob as Blob);
        reader.onloadend = () => resolve(reader.result as string);
      });

      await api.post("/reports", {
        modulo: "ENVASE_CONTROLE",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: usuarioLogado.id,
        extensao: "pdf",
      });

      alert("✅ Relatório de Envase assinado e salvo no histórico!");
    } catch (error) {
      console.error("Erro PDF Envase:", error);
      alert("Falha ao gerar o laudo de envase.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const { utils, write } = await import("xlsx");

      const dadosExcel = filtrados.map((item) => {
        const perdasTotal =
          item.perdaGF + item.perdaGC + item.perdaGA + item.perdaGD;

        const insumosStr =
          item.insumos
            ?.map((ins) => `${ins.tipo}(${ins.fornecedor})`)
            .join(", ") || "N/A";

        const totalEmbalado =
          item.embalagens?.reduce(
            (acc, emb) => acc + emb.garrafasEmbaladas,
            0,
          ) || 0;

        return {
          Data: new Date(item.data).toLocaleDateString("pt-BR", {
            timeZone: "UTC",
          }),
          Lote: item.loteNumero,
          Modelo_Garrafa_Tampa: item.modeloGarrafaTampa,
          Hora_Inicio: item.horaInicio,
          Hora_Fim: item.horaFim,
          Volume_Transferido_L: item.volTransferidoL,
          Rendimento_Pct: item.rendimentoLiquidoPct,
          Total_Garrafas_Produzidas: item.totalGarrafas,
          Total_Garrafas_Embaladas: totalEmbalado,
          Temp_Envase_C: item.tempEnvaseC,
          Brix: item.brix,
          pH: item.ph,
          Acidez: item.acidez,
          Ratio: item.relacao,
          Densidade: item.densidade,
          Cor_520nm: item.cor520nm,
          Perda_Fundo_GF: item.perdaGF,
          Perda_Corpo_GC: item.perdaGC,
          Perda_Acabada_GA: item.perdaGA,
          Perda_Danificada_GD: item.perdaGD,
          Perda_Total: perdasTotal,
          Insumos: insumosStr,
          Operador: item.assinaturaOperador,
          Analista_QA: item.assinaturaAnalista,
          Gerencia: item.assinaturaGerencia || "-",
          Observacao: item.observacao || "N/A",
        };
      });

      const ws = utils.json_to_sheet(dadosExcel);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "ControleEnvase");

      const excelBuffer = write(wb, { bookType: "xlsx", type: "array" });
      const base64data = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${Buffer.from(excelBuffer).toString("base64")}`;

      await api.post("/reports", {
        modulo: "ENVASE_CONTROLE",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: 2,
        extensao: "xlsx",
      });

      alert("✅ Planilha de Envase (Excel) salva no histórico!");
    } catch (error) {
      console.error("Erro Excel Envase:", error);
      alert("Erro ao gerar Excel.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10 text-slate-800">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard/gallery-four"
            className="p-2 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft size={20} className="text-slate-600" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tighter flex items-center gap-2 md:gap-3">
              <div className="p-1.5 md:p-2 bg-blue-600 rounded-lg text-white shadow-sm shrink-0">
                <Factory size={20} className="md:w-6 md:h-6" />
              </div>
              <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                <span>CONTROLE DE</span>
                <span className="text-blue-600">ENVASE</span>
              </div>
            </h1>
            <p className="text-slate-500 text-[10px] md:text-xs font-bold uppercase tracking-widest mt-1">
              Acompanhamento produtivo, rendimento e perdas
            </p>
          </div>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <button
            onClick={() => setIsHistoryModalOpen(true)}
            className="flex-1 md:flex-none flex justify-center items-center gap-2 px-4 py-3 md:py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition shadow-sm text-sm"
          >
            <History size={16} className="text-blue-500" />
            <span className="md:inline">Histórico</span>
          </button>
          <button
            onClick={carregarDados}
            className="flex-1 md:flex-none flex justify-center items-center gap-2 px-4 py-3 md:py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition shadow-sm text-sm"
          >
            <RefreshCw
              size={16}
              className={
                loading ? "animate-spin text-blue-500" : "text-blue-500"
              }
            />
            <span className="md:inline">Atualizar</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <KpiCard
          title="Volume Processado"
          value={`${volTotalTransferido.toLocaleString("pt-BR")} L`}
          icon={
            <span className="text-blue-500 flex">
              <Droplet />
            </span>
          }
        />
        <KpiCard
          title="Garrafas Produzidas"
          value={`${garrafasTotais.toLocaleString("pt-BR")} un.`}
          icon={
            <span className="text-amber-500 flex">
              <PackageOpen />
            </span>
          }
        />
        <KpiCard
          title="Rendimento Médio"
          value={`${rendimentoMedio}%`}
          icon={
            <span className="text-emerald-500 flex">
              <TrendingUp />
            </span>
          }
        />
        <KpiCard
          title="Perdas Físicas Totais"
          value={perdasTotais.toString()}
          icon={
            <span className="text-rose-500 flex">
              <AlertTriangle />
            </span>
          }
        />
      </div>

      {/* FILTROS E CONTROLES */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center">
        {/* Toggles de View */}
        <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100 overflow-x-auto w-full xl:w-auto shrink-0">
          <button
            onClick={() => setViewMode("tabela")}
            className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
              viewMode === "tabela"
                ? "bg-white text-blue-700 shadow-sm border border-slate-200"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <TableIcon size={14} /> Diário de Bordo
          </button>
          <button
            onClick={() => setViewMode("graficos")}
            className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
              viewMode === "graficos"
                ? "bg-white text-blue-700 shadow-sm border border-slate-200"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <BarChart2 size={14} /> Análise de Eficiência
          </button>
        </div>

        {/* Busca, Datas e Exportação */}
        <div className="flex flex-col md:flex-row gap-3 w-full xl:w-auto">
          {viewMode !== "graficos" && (
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 w-full md:w-auto justify-between shrink-0">
              <input
                type="date"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-600 uppercase tracking-widest outline-none cursor-pointer w-full md:w-32"
              />
              <span className="text-slate-400 text-[10px] font-black uppercase">
                Até
              </span>
              <input
                type="date"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-600 uppercase tracking-widest outline-none cursor-pointer w-full md:w-32 text-right md:text-left"
              />
            </div>
          )}

          <div className="relative w-full md:w-64 shrink-0">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              size={18}
            />
            <input
              type="text"
              placeholder="Lote, Fornecedor..."
              className="w-full pl-12 pr-4 py-3 md:py-2 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-700 font-bold text-sm h-full transition-all"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          {viewMode !== "graficos" && (
            <div className="flex gap-2 w-full md:w-auto mt-2 md:mt-0">
              <button
                onClick={handleExportPDF}
                disabled={isExporting}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-3 md:py-2 bg-blue-600 text-white text-xs uppercase font-black tracking-wider rounded-xl hover:bg-blue-700 transition-all shadow-sm active:scale-95 disabled:opacity-70"
              >
                <FileText size={16} /> PDF
              </button>
              <button
                onClick={handleExportExcel}
                disabled={isExporting}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-3 md:py-2 bg-slate-800 text-white text-xs uppercase font-black tracking-wider rounded-xl hover:bg-slate-900 transition-all shadow-sm active:scale-95 disabled:opacity-70"
              >
                <FileText size={16} /> EXCEL
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ÁREA DE RESULTADOS */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <RefreshCw className="animate-spin text-blue-500" size={40} />
          <p className="text-sm font-bold uppercase tracking-widest">
            Sincronizando Dados...
          </p>
        </div>
      ) : viewMode === "tabela" ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden w-full">
          {/* TABELA DESKTOP */}
          <div className="hidden md:block overflow-x-auto w-full">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-900 border-b border-slate-800">
                <tr className="text-[10px] uppercase font-black text-slate-400 tracking-widest whitespace-nowrap">
                  <th className="px-4 py-4 w-10"></th>
                  <th className="px-6 py-4">Data / Lote</th>
                  <th className="px-6 py-4">Maquinário / Tempo</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-amber-400">
                    Desempenho (Rendimento)
                  </th>
                  <th className="px-6 py-4 border-l border-slate-800 text-rose-400">
                    Total Perdas Físicas
                  </th>
                  <th className="px-6 py-4 border-l border-slate-800">
                    Operador
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtrados.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest"
                    >
                      Nenhum registro de envase encontrado.
                    </td>
                  </tr>
                ) : (
                  filtrados.map((item) => {
                    const isExpanded = linhasExpandidas.includes(item.id);
                    const perdasSomadas =
                      item.perdaGF + item.perdaGC + item.perdaGA + item.perdaGD;

                    return (
                      <React.Fragment key={item.id}>
                        {/* --- LINHA PRINCIPAL --- */}
                        <tr
                          className={`hover:bg-blue-50/50 whitespace-nowrap transition-colors cursor-pointer ${isExpanded ? "bg-blue-50/30" : ""}`}
                          onClick={() => toggleRow(item.id)}
                        >
                          <td className="px-4 py-4">
                            <button className="text-slate-400 hover:text-blue-600 transition-colors focus:outline-none ml-2">
                              {isExpanded ? (
                                <ChevronUp size={20} />
                              ) : (
                                <ChevronDown size={20} />
                              )}
                            </button>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-black text-slate-800 text-sm uppercase">
                                Lote {item.loteNumero}
                              </span>
                              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">
                                {new Date(item.data).toLocaleDateString(
                                  "pt-BR",
                                  { timeZone: "UTC" },
                                )}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-bold text-slate-700 text-xs uppercase">
                                {item.modeloGarrafaTampa}
                              </span>
                              <span className="text-[10px] text-slate-500 mt-0.5 font-mono">
                                ⏱ {item.horaInicio} às {item.horaFim} | Temp:{" "}
                                {item.tempEnvaseC}°C
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 border-l border-slate-100">
                            <div className="flex flex-col gap-1">
                              <span className="font-black text-amber-600 flex items-center gap-1.5 text-xs">
                                <Droplet size={14} />{" "}
                                {item.rendimentoLiquidoPct}%
                                <span className="font-bold text-[10px] text-slate-400">
                                  ({item.volTransferidoL}L)
                                </span>
                              </span>
                              <span className="text-[10px] font-bold text-slate-600 uppercase">
                                Prod: {item.totalGarrafas} un.
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 border-l border-slate-100">
                            <div className="flex items-center gap-2">
                              <AlertTriangle
                                size={14}
                                className={
                                  perdasSomadas > 0
                                    ? "text-rose-500"
                                    : "text-slate-300"
                                }
                              />
                              <span
                                className={`font-black text-xs uppercase tracking-wider ${perdasSomadas > 0 ? "text-rose-600" : "text-slate-400"}`}
                              >
                                {perdasSomadas} perdas
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 border-l border-slate-100">
                            <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-500 uppercase">
                              <User size={12} className="text-slate-400" />{" "}
                              {getUsername(item.usuarioId)}
                            </div>
                          </td>
                        </tr>

                        {/* --- PAINEL EXPANDIDO (Detalhes) --- */}
                        {isExpanded && (
                          <tr className="bg-slate-50/80 border-b border-slate-200">
                            <td colSpan={6} className="p-0">
                              <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6 shadow-inner">
                                {/* Coluna 1: Qualidade Físico-Química e Perdas */}
                                <div className="space-y-4">
                                  <div>
                                    <h4 className="text-[11px] font-black text-indigo-600 uppercase tracking-widest mb-3 flex items-center gap-1.5 border-b border-indigo-100 pb-2">
                                      <Beaker size={14} /> Análise de Produto
                                    </h4>
                                    <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                                      <div className="bg-white p-2 rounded-lg border border-slate-100 shadow-sm flex justify-between">
                                        <span className="uppercase text-[9px] font-black text-slate-400">
                                          Brix
                                        </span>
                                        <span className="font-black text-slate-800">
                                          {item.brix}
                                        </span>
                                      </div>
                                      <div className="bg-white p-2 rounded-lg border border-slate-100 shadow-sm flex justify-between">
                                        <span className="uppercase text-[9px] font-black text-slate-400">
                                          pH
                                        </span>
                                        <span className="font-black text-slate-800">
                                          {item.ph}
                                        </span>
                                      </div>
                                      <div className="bg-white p-2 rounded-lg border border-slate-100 shadow-sm flex justify-between">
                                        <span className="uppercase text-[9px] font-black text-slate-400">
                                          Acidez
                                        </span>
                                        <span className="font-black text-slate-800">
                                          {item.acidez}
                                        </span>
                                      </div>
                                      <div className="bg-white p-2 rounded-lg border border-slate-100 shadow-sm flex justify-between">
                                        <span className="uppercase text-[9px] font-black text-slate-400">
                                          Ratio
                                        </span>
                                        <span className="font-black text-slate-800">
                                          {item.relacao}
                                        </span>
                                      </div>
                                      <div className="bg-white p-2 rounded-lg border border-slate-100 shadow-sm flex justify-between">
                                        <span className="uppercase text-[9px] font-black text-slate-400">
                                          Dens.
                                        </span>
                                        <span className="font-black text-slate-800">
                                          {item.densidade}
                                        </span>
                                      </div>
                                      <div className="bg-white p-2 rounded-lg border border-slate-100 shadow-sm flex justify-between">
                                        <span className="uppercase text-[9px] font-black text-slate-400">
                                          Cor(520)
                                        </span>
                                        <span className="font-black text-slate-800">
                                          {item.cor520nm}
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  <div>
                                    <h4 className="text-[11px] font-black text-rose-600 uppercase tracking-widest mb-3 flex items-center gap-1.5 border-b border-rose-100 pb-2 mt-4">
                                      <AlertTriangle size={14} /> Detalhamento
                                      de Perdas
                                    </h4>
                                    <div className="flex gap-2">
                                      <span className="px-2 py-1 bg-white border border-rose-200 text-rose-700 rounded-lg text-[10px] font-black shadow-sm">
                                        GF: {item.perdaGF}
                                      </span>
                                      <span className="px-2 py-1 bg-white border border-rose-200 text-rose-700 rounded-lg text-[10px] font-black shadow-sm">
                                        GC: {item.perdaGC}
                                      </span>
                                      <span className="px-2 py-1 bg-white border border-rose-200 text-rose-700 rounded-lg text-[10px] font-black shadow-sm">
                                        GA: {item.perdaGA}
                                      </span>
                                      <span className="px-2 py-1 bg-white border border-rose-200 text-rose-700 rounded-lg text-[10px] font-black shadow-sm">
                                        GD: {item.perdaGD}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* Coluna 2: Insumos */}
                                <div>
                                  <h4 className="text-[11px] font-black text-amber-600 uppercase tracking-widest mb-3 flex items-center gap-1.5 border-b border-amber-100 pb-2">
                                    <Factory size={14} /> Rastreabilidade de
                                    Insumos
                                  </h4>
                                  <div className="space-y-2">
                                    {item.insumos && item.insumos.length > 0 ? (
                                      item.insumos.map((ins, idx) => (
                                        <div
                                          key={idx}
                                          className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm flex flex-col gap-1 relative overflow-hidden"
                                        >
                                          <div
                                            className={`absolute left-0 top-0 bottom-0 w-1 ${ins.tipo === "GARRAFA" ? "bg-sky-400" : ins.tipo === "TAMPA" ? "bg-emerald-400" : "bg-purple-400"}`}
                                          ></div>
                                          <div className="flex justify-between pl-2 items-center">
                                            <span className="font-black text-slate-800 text-[11px] uppercase">
                                              {ins.tipo}
                                            </span>
                                            <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider">
                                              Forn: {ins.fornecedor}
                                            </span>
                                          </div>
                                          <span className="text-[10px] font-bold text-slate-500 pl-2">
                                            Lotes: {ins.lote1} / {ins.lote2}
                                          </span>
                                          {(ins.naoConforme > 0 ||
                                            ins.quebraEstoque > 0) && (
                                            <div className="pl-2 mt-2 pt-2 border-t border-slate-50 flex gap-3 text-[9px] font-black text-rose-600 uppercase tracking-widest">
                                              {ins.naoConforme > 0 && (
                                                <span>
                                                  NC: {ins.naoConforme}
                                                </span>
                                              )}
                                              {ins.quebraEstoque > 0 && (
                                                <span>
                                                  Quebra: {ins.quebraEstoque}
                                                </span>
                                              )}
                                            </div>
                                          )}
                                        </div>
                                      ))
                                    ) : (
                                      <p className="text-xs font-bold text-slate-400 italic">
                                        Nenhum insumo registrado.
                                      </p>
                                    )}
                                  </div>
                                </div>

                                {/* Coluna 3: Embalagens e Assinaturas */}
                                <div className="space-y-4">
                                  <div>
                                    <h4 className="text-[11px] font-black text-emerald-600 uppercase tracking-widest mb-3 flex items-center gap-1.5 border-b border-emerald-100 pb-2">
                                      <Package size={14} /> Fechamento de Caixas
                                    </h4>
                                    <div className="space-y-2">
                                      {item.embalagens &&
                                      item.embalagens.length > 0 ? (
                                        item.embalagens.map((emb, idx) => (
                                          <div
                                            key={idx}
                                            className="bg-white px-3 py-2 rounded-xl border border-slate-100 shadow-sm flex justify-between items-center"
                                          >
                                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                                              {emb.dataEmbalagem}
                                            </span>
                                            <div className="text-right">
                                              <p className="font-black text-slate-800 text-[11px] uppercase">
                                                {emb.totalCaixas} Caixas
                                              </p>
                                              <p className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">
                                                {emb.garrafasEmbaladas} gfs
                                              </p>
                                            </div>
                                          </div>
                                        ))
                                      ) : (
                                        <p className="text-xs font-bold text-slate-400 italic">
                                          Sem registros de embalagem.
                                        </p>
                                      )}
                                    </div>
                                  </div>

                                  <div>
                                    <h4 className="text-[11px] font-black text-slate-600 uppercase tracking-widest mb-3 flex items-center gap-1.5 border-b border-slate-200 pb-2 mt-4">
                                      <FileText size={14} /> Liberação de Lote
                                    </h4>
                                    <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm space-y-2 text-[10px] text-slate-600">
                                      <p className="flex items-center gap-1.5 uppercase font-bold tracking-wider">
                                        <CheckCircle2
                                          size={12}
                                          className="text-emerald-500"
                                        />{" "}
                                        Operador:
                                        <span className="font-black text-slate-800">
                                          {item.assinaturaOperador}
                                        </span>
                                      </p>
                                      <p className="flex items-center gap-1.5 uppercase font-bold tracking-wider">
                                        <CheckCircle2
                                          size={12}
                                          className="text-blue-500"
                                        />{" "}
                                        QA:
                                        <span className="font-black text-slate-800">
                                          {item.assinaturaAnalista}
                                        </span>
                                      </p>
                                      {item.assinaturaGerencia && (
                                        <p className="flex items-center gap-1.5 uppercase font-bold tracking-wider">
                                          <CheckCircle2
                                            size={12}
                                            className="text-purple-500"
                                          />{" "}
                                          Gerência:
                                          <span className="font-black text-slate-800">
                                            {item.assinaturaGerencia}
                                          </span>
                                        </p>
                                      )}
                                      {item.observacao && (
                                        <p className="mt-3 pt-3 border-t border-slate-50 italic font-medium text-slate-500">
                                          "{item.observacao}"
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* CARDS MOBILE */}
          <div className="md:hidden grid grid-cols-1 gap-4 p-4 bg-slate-50">
            {filtrados.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest">
                Nenhum registro de envase encontrado.
              </div>
            ) : (
              filtrados.map((item) => {
                const perdasSomadas =
                  item.perdaGF + item.perdaGC + item.perdaGA + item.perdaGD;

                return (
                  <div
                    key={item.id}
                    className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4"
                  >
                    {/* Header do Card Mobile */}
                    <div className="flex justify-between items-start border-b border-slate-50 pb-3">
                      <div className="flex items-center gap-2">
                        <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                          <Factory size={20} />
                        </div>
                        <div>
                          <span className="font-black text-slate-800 text-base uppercase leading-none block">
                            Lote {item.loteNumero}
                          </span>
                          <span className="text-[9px] font-bold text-slate-400 uppercase mt-1 flex items-center gap-1 tracking-wider">
                            <User size={10} /> {getUsername(item.usuarioId)}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="block text-[10px] font-black bg-slate-100 text-slate-600 px-2 py-1 rounded border border-slate-200 uppercase">
                          {new Date(item.data).toLocaleDateString("pt-BR", {
                            timeZone: "UTC",
                          })}
                        </span>
                        <span className="block text-[9px] font-bold text-slate-400 mt-1 uppercase font-mono">
                          ⏱ {item.horaInicio} - {item.horaFim}
                        </span>
                      </div>
                    </div>

                    {/* Maquinário e Rendimento */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-slate-50/50 p-2.5 rounded-lg border border-slate-100 flex flex-col justify-center">
                        <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">
                          Maquinário
                        </span>
                        <span className="font-bold text-slate-700 text-xs uppercase">
                          {item.modeloGarrafaTampa}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 mt-1">
                          Temp: {item.tempEnvaseC}°C
                        </span>
                      </div>
                      <div className="bg-amber-50/50 p-2.5 rounded-lg border border-amber-100 flex flex-col justify-center items-end">
                        <span className="text-[9px] font-black text-amber-700 uppercase tracking-widest mb-1">
                          Rendimento
                        </span>
                        <span className="font-black text-amber-600 text-sm flex items-center gap-1">
                          <Droplet size={12} /> {item.rendimentoLiquidoPct}%
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 mt-1">
                          Prod: {item.totalGarrafas} un.
                        </span>
                      </div>
                    </div>

                    {/* Perdas */}
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[9px] font-black text-rose-600 uppercase tracking-widest flex items-center gap-1">
                          <AlertTriangle size={12} /> Perdas Físicas (
                          {perdasSomadas})
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <span className="flex-1 text-center py-1.5 bg-rose-50 border border-rose-100 text-rose-700 rounded-lg text-[10px] font-black shadow-sm">
                          GF: {item.perdaGF}
                        </span>
                        <span className="flex-1 text-center py-1.5 bg-rose-50 border border-rose-100 text-rose-700 rounded-lg text-[10px] font-black shadow-sm">
                          GC: {item.perdaGC}
                        </span>
                        <span className="flex-1 text-center py-1.5 bg-rose-50 border border-rose-100 text-rose-700 rounded-lg text-[10px] font-black shadow-sm">
                          GA: {item.perdaGA}
                        </span>
                        <span className="flex-1 text-center py-1.5 bg-rose-50 border border-rose-100 text-rose-700 rounded-lg text-[10px] font-black shadow-sm">
                          GD: {item.perdaGD}
                        </span>
                      </div>
                    </div>

                    {/* Insumos */}
                    <div className="pt-2 border-t border-slate-50">
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2">
                        Insumos Rastreados
                      </p>
                      <div className="space-y-2">
                        {item.insumos && item.insumos.length > 0 ? (
                          item.insumos.map((ins, idx) => (
                            <div
                              key={idx}
                              className="bg-slate-50/50 p-2 rounded-lg border border-slate-100 relative overflow-hidden pl-3"
                            >
                              <div
                                className={`absolute left-0 top-0 bottom-0 w-1 ${ins.tipo === "GARRAFA" ? "bg-sky-400" : ins.tipo === "TAMPA" ? "bg-emerald-400" : "bg-purple-400"}`}
                              ></div>
                              <div className="flex justify-between items-center mb-1">
                                <span className="font-black text-slate-800 text-[10px] uppercase">
                                  {ins.tipo}
                                </span>
                                <span className="text-[9px] font-bold text-slate-400 uppercase">
                                  Forn: {ins.fornecedor}
                                </span>
                              </div>
                              <p className="text-[9px] text-slate-500 font-bold">
                                Lotes: {ins.lote1} / {ins.lote2}
                              </p>
                              {(ins.naoConforme > 0 ||
                                ins.quebraEstoque > 0) && (
                                <div className="mt-1 pt-1 border-t border-slate-100/50 flex gap-3 text-[9px] font-black text-rose-600 uppercase tracking-widest">
                                  {ins.naoConforme > 0 && (
                                    <span>NC: {ins.naoConforme}</span>
                                  )}
                                  {ins.quebraEstoque > 0 && (
                                    <span>Quebra: {ins.quebraEstoque}</span>
                                  )}
                                </div>
                              )}
                            </div>
                          ))
                        ) : (
                          <p className="text-[10px] font-bold text-slate-400 italic">
                            Sem insumos.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Embalagens e Assinaturas */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-50">
                      <div>
                        <p className="text-[8px] font-black text-emerald-600 uppercase tracking-widest mb-1.5">
                          Embalagem
                        </p>
                        {item.embalagens && item.embalagens.length > 0 ? (
                          <div className="space-y-1">
                            {item.embalagens.map((emb, idx) => (
                              <div
                                key={idx}
                                className="bg-emerald-50/50 p-1.5 rounded border border-emerald-100 flex flex-col"
                              >
                                <span className="font-black text-emerald-800 text-[10px] uppercase">
                                  {emb.totalCaixas} Cxs ({emb.garrafasEmbaladas}{" "}
                                  gfs)
                                </span>
                                <span className="text-[8px] font-bold text-emerald-600 mt-0.5 uppercase tracking-wider">
                                  {emb.dataEmbalagem}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[9px] font-bold text-slate-400 italic">
                            Pendente
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1.5">
                          Liberação
                        </p>
                        <div className="space-y-1">
                          <span className="text-[9px] font-bold text-slate-600 flex items-center gap-1 uppercase">
                            <CheckSquare
                              size={10}
                              className="text-emerald-500 shrink-0"
                            />{" "}
                            {item.assinaturaOperador || "Pendente"}
                          </span>
                          <span className="text-[9px] font-bold text-slate-600 flex items-center gap-1 uppercase">
                            <CheckSquare
                              size={10}
                              className="text-blue-500 shrink-0"
                            />{" "}
                            {item.assinaturaAnalista || "Pendente"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Gráfico 1 */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100 flex flex-col">
              <h3 className="font-black text-slate-800 mb-1 text-center text-sm uppercase tracking-wider">
                Evolução do Rendimento Diário (%)
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 text-center">
                Monitoramento de Eficiência
              </p>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartRendimento}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#f1f5f9"
                  />
                  <XAxis
                    dataKey="data"
                    tick={{ fontSize: 10, fill: "#94a3b8", fontWeight: "bold" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={["auto", "auto"]}
                    tick={{ fontSize: 10, fill: "#94a3b8", fontWeight: "bold" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "none",
                      boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                    }}
                  />
                  <Legend
                    wrapperStyle={{
                      fontSize: "12px",
                      fontWeight: "bold",
                      color: "#64748b",
                    }}
                  />
                  <Line
                    type="monotone"
                    name="Rendimento (%)"
                    dataKey="Rendimento (%)"
                    stroke="#10b981"
                    strokeWidth={4}
                    dot={{ r: 4, strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Gráfico 2 */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100 flex flex-col">
              <h3 className="font-black text-slate-800 mb-1 text-center text-sm uppercase tracking-wider">
                Breakdown de Perdas por Lote
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 text-center">
                Distribuição de Quebras (Fundo, Corpo, Acabada, Danificada)
              </p>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartPerdas}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#f1f5f9"
                  />
                  <XAxis
                    dataKey="lote"
                    tick={{ fontSize: 10, fill: "#94a3b8", fontWeight: "bold" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "#94a3b8", fontWeight: "bold" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "#fff7ed" }}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "none",
                      boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                    }}
                  />
                  <Legend
                    wrapperStyle={{
                      fontSize: "11px",
                      fontWeight: "bold",
                      color: "#64748b",
                    }}
                  />
                  <Bar
                    name="Fundo (GF)"
                    dataKey="GF"
                    stackId="a"
                    fill="#fca5a5"
                  />
                  <Bar
                    name="Corpo (GC)"
                    dataKey="GC"
                    stackId="a"
                    fill="#ef4444"
                  />
                  <Bar
                    name="Acabada (GA)"
                    dataKey="GA"
                    stackId="a"
                    fill="#be123c"
                  />
                  <Bar
                    name="Danificada (GD)"
                    dataKey="GD"
                    stackId="a"
                    fill="#881337"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE HISTÓRICO DE LAUDOS */}
      {isHistoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 sm:p-6">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-white">
              <h2 className="text-xl font-black text-slate-800 flex items-center gap-3">
                <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                  <History size={20} />
                </div>
                Histórico de Laudos (Envase)
              </h2>
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto bg-slate-50/50">
              <HistoricoRelatorios modulo="ENVASE_CONTROLE" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
