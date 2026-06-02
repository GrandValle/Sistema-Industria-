"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  RefreshCw,
  BarChart2,
  Table as TableIcon,
  Flame,
  Droplets,
  Percent,
  Package,
  User,
  FileText,
  CheckCircle2,
  History,
  X,
  TrendingUp,
  ArrowRight,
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

interface RaisinLote {
  id: number;
  cdLote: string;
  descricao: string;
}

interface RaisinData {
  id: number;
  usuarioId: number;
  lote: string;
  variedade: string;
  brixFruta: number;
  dataInicio: string;
  dataFim: string;
  tempSecagemC: number;
  pesoInicialKg: number;
  pesoFinalKg: number;
  rendimentoPct: number;
  umidadePct: number;
  qtdEmbalagemUn: number;
  observacao: string;
  assinaturaAnalista: string;
  lotes: RaisinLote[];
}

export default function RaisinPage() {
  const [dados, setDados] = useState<RaisinData[]>([]);
  const [loading, setLoading] = useState(true);
  const { getUsername } = useUsers();

  const [busca, setBusca] = useState("");
  const [dataBuscaInicio, setDataBuscaInicio] = useState("");
  const [dataBuscaFim, setDataBuscaFim] = useState("");

  const [viewMode, setViewMode] = useState<"tabela" | "graficos">("tabela");

  const [isExporting, setIsExporting] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const carregarDados = async () => {
    try {
      setLoading(true);
      const res = await api.get("/raisin");
      setDados(res.data);
    } catch (err) {
      console.error("Erro ao buscar Produção de Passas:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const filtrados = useMemo(() => {
    return dados.filter((item) => {
      const lote = item.lote || "";
      const variedade = item.variedade || "";
      const obs = item.observacao || "";
      const user = getUsername(item.usuarioId) || "";

      const matchTexto =
        lote.toLowerCase().includes(busca.toLowerCase()) ||
        variedade.toLowerCase().includes(busca.toLowerCase()) ||
        obs.toLowerCase().includes(busca.toLowerCase()) ||
        user.toLowerCase().includes(busca.toLowerCase());

      let matchData = true;
      if (item.dataInicio) {
        const dataApenasStr = item.dataInicio.split("T")[0];
        const dataItem = new Date(`${dataApenasStr}T12:00:00Z`).getTime();

        if (dataBuscaInicio) {
          const inicio = new Date(`${dataBuscaInicio}T00:00:00Z`).getTime();
          if (dataItem < inicio) matchData = false;
        }
        if (dataBuscaFim) {
          const fim = new Date(`${dataBuscaFim}T23:59:59Z`).getTime();
          if (dataItem > fim) matchData = false;
        }
      }

      return matchTexto && matchData;
    });
  }, [busca, dataBuscaInicio, dataBuscaFim, dados, getUsername]);

  const calculaDiasProcesso = (ini: string, fim: string) => {
    const d1 = new Date(ini).getTime();
    const d2 = new Date(fim).getTime();
    const diffDays = Math.round((d2 - d1) / (1000 * 3600 * 24));
    return diffDays === 0 ? "Mesmo dia" : `${diffDays} dia(s)`;
  };

  const pesoEntrada = filtrados.reduce(
    (acc, i) => acc + (i.pesoInicialKg || 0),
    0,
  );
  const pesoSaida = filtrados.reduce((acc, i) => acc + (i.pesoFinalKg || 0), 0);
  const mediaRendimento =
    filtrados.length > 0
      ? (
          filtrados.reduce((acc, i) => acc + (i.rendimentoPct || 0), 0) /
          filtrados.length
        ).toFixed(1)
      : "0";
  const mediaUmidade =
    filtrados.length > 0
      ? (
          filtrados.reduce((acc, i) => acc + (i.umidadePct || 0), 0) /
          filtrados.length
        ).toFixed(1)
      : "0";

  const chartMassas = useMemo(() => {
    return filtrados.slice(0, 15).map((item) => ({
      lote: item.lote,
      "Fruta Fresca (Kg)": item.pesoInicialKg,
      "Passa Final (Kg)": item.pesoFinalKg,
    }));
  }, [filtrados]);

  const chartQualidade = useMemo(() => {
    const ordenado = [...filtrados].sort(
      (a, b) =>
        new Date(a.dataInicio).getTime() - new Date(b.dataInicio).getTime(),
    );
    return ordenado.map((item) => ({
      data: new Date(item.dataInicio).toLocaleDateString("pt-BR", {
        timeZone: "UTC",
        day: "2-digit",
        month: "2-digit",
      }),
      Lote: item.lote,
      "Umidade Final (%)": item.umidadePct,
      "Rendimento (%)": item.rendimentoPct,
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
        "Lote / Período",
        "Variedade / Brix",
        "Processo de Secagem\n(Tempo / Temp)",
        "Balanço de Massa\n(Peso Inic. / Final)",
        "Qualidade\n(Rend. / Umidade)",
        "Embalagem / QA",
      ];

      const linhas = filtrados.map((item) => {
        const dtIni = new Date(item.dataInicio).toLocaleDateString("pt-BR", {
          timeZone: "UTC",
        });
        const dtFim = new Date(item.dataFim).toLocaleDateString("pt-BR", {
          timeZone: "UTC",
        });

        return [
          `Lote: ${item.lote}\nIni: ${dtIni}\nFim: ${dtFim}`,

          `${item.variedade}\nBx Fruta: ${Number(item.brixFruta).toFixed(1)}`,

          `Tempo: ${calculaDiasProcesso(item.dataInicio, item.dataFim)} dias\nTemp: ${item.tempSecagemC}°C`,

          `Fresca: ${item.pesoInicialKg.toLocaleString("pt-BR")} kg\nPassa: ${item.pesoFinalKg.toLocaleString("pt-BR")} kg`,

          `Rend: ${item.rendimentoPct}%\nUmid: ${item.umidadePct}%`,

          `Qtd: ${item.qtdEmbalagemUn} un.\nQA: ${item.assinaturaAnalista}`,
        ];
      });

      const pdfBlob = await gerarRelatorioPDF({
        titulo: "Laudo de Secagem e Produção de Passas",
        subtitulo: `Relatório Técnico de Rendimento e Umidade - Unidade Indústria (${linhas.length} lotes)`,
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
        modulo: "RAISIN_CONTROL",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: usuarioLogado.id,
        extensao: "pdf",
      });

      alert("✅ Laudo de Secagem e Passas salvo com sucesso no histórico!");
    } catch (error) {
      console.error("Erro PDF Passas:", error);
      alert("Falha ao gerar laudo de produção de passas.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const { utils, write } = await import("xlsx");

      const dadosExcel = filtrados.map((item) => ({
        Lote: item.lote,
        Data_Inicio: new Date(item.dataInicio).toLocaleDateString("pt-BR", {
          timeZone: "UTC",
        }),
        Data_Fim: new Date(item.dataFim).toLocaleDateString("pt-BR", {
          timeZone: "UTC",
        }),
        Variedade: item.variedade,
        Brix_Fruta: item.brixFruta,
        Dias_Processo: calculaDiasProcesso(item.dataInicio, item.dataFim),
        Temp_Secagem_C: item.tempSecagemC,
        Peso_Inicial_Fresca_Kg: item.pesoInicialKg,
        Peso_Final_Passa_Kg: item.pesoFinalKg,
        Rendimento_Pct: item.rendimentoPct,
        Umidade_Final_Pct: item.umidadePct,
        Qtd_Embalagem_Un: item.qtdEmbalagemUn,
        Analista_Responsavel: item.assinaturaAnalista,
        Data_Registro: new Date(item.lote).toLocaleString("pt-BR"),
      }));

      const ws = utils.json_to_sheet(dadosExcel);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "ControlePassas");

      const excelBuffer = write(wb, { bookType: "xlsx", type: "array" });
      const base64data = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${Buffer.from(excelBuffer).toString("base64")}`;

      await api.post("/reports", {
        modulo: "RAISIN_CONTROL",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: 2,
        extensao: "xlsx",
      });

      alert("✅ Planilha de Passas (Excel) salva no histórico!");
    } catch (error) {
      console.error("Erro Excel Passas:", error);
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
              <div className="p-1.5 md:p-2 bg-orange-600 rounded-lg text-white shadow-sm shrink-0">
                <Flame size={20} className="md:w-6 md:h-6" />
              </div>
              <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                <span>SECAGEM</span>
                <span className="text-orange-600">PASSAS</span>
              </div>
            </h1>
            <p className="text-slate-500 text-[10px] md:text-xs font-bold uppercase tracking-widest mt-1">
              Controle de estufa, umidade e rendimento
            </p>
          </div>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <button
            onClick={() => setIsHistoryModalOpen(true)}
            className="flex-1 md:flex-none flex justify-center items-center gap-2 px-4 py-3 md:py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition shadow-sm text-sm"
          >
            <History size={16} className="text-orange-500" />
            <span className="md:inline">Histórico</span>
          </button>
          <button
            onClick={carregarDados}
            className="flex-1 md:flex-none flex justify-center items-center gap-2 px-4 py-3 md:py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition shadow-sm text-sm"
          >
            <RefreshCw
              size={16}
              className={
                loading ? "animate-spin text-orange-500" : "text-orange-500"
              }
            />
            <span className="md:inline">Atualizar</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <KpiCard
          title="Massa Entrada (Fresca)"
          value={`${pesoEntrada.toLocaleString("pt-BR")} Kg`}
          icon={
            <span className="text-slate-400 flex">
              <Package />
            </span>
          }
        />
        <KpiCard
          title="Massa Saída (Passa)"
          value={`${pesoSaida.toLocaleString("pt-BR")} Kg`}
          icon={
            <span className="text-amber-600 flex">
              <Flame />
            </span>
          }
        />
        <KpiCard
          title="Rendimento Médio"
          value={`${mediaRendimento}%`}
          icon={
            <span className="text-rose-500 flex">
              <TrendingUp />
            </span>
          }
        />
        <KpiCard
          title="Umidade Média Final"
          value={`${mediaUmidade}%`}
          icon={
            <span className="text-sky-500 flex">
              <Droplets />
            </span>
          }
        />
      </div>

      {/* FILTROS E ABAS */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center">
        <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100 overflow-x-auto w-full xl:w-auto shrink-0">
          <button
            onClick={() => setViewMode("tabela")}
            className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
              viewMode === "tabela"
                ? "bg-white text-orange-700 shadow-sm border border-slate-200"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <TableIcon size={14} /> Tabela de Lotes
          </button>
          <button
            onClick={() => setViewMode("graficos")}
            className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
              viewMode === "graficos"
                ? "bg-white text-orange-700 shadow-sm border border-slate-200"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <BarChart2 size={14} /> Análise de Eficiência
          </button>
        </div>

        <div className="flex flex-col md:flex-row gap-3 w-full xl:w-auto">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 w-full md:w-auto justify-between shrink-0">
            <input
              type="date"
              value={dataBuscaInicio}
              onChange={(e) => setDataBuscaInicio(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-600 uppercase tracking-widest outline-none cursor-pointer w-full md:w-32"
            />
            <span className="text-slate-400 text-[10px] font-black uppercase">
              Até
            </span>
            <input
              type="date"
              value={dataBuscaFim}
              onChange={(e) => setDataBuscaFim(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-600 uppercase tracking-widest outline-none cursor-pointer w-full md:w-32 text-right md:text-left"
            />
          </div>

          <div className="relative w-full md:w-64 shrink-0">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              size={18}
            />
            <input
              type="text"
              placeholder="Lote, Variedade..."
              className="w-full pl-12 pr-4 py-3 md:py-2 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-orange-500 outline-none text-slate-700 font-bold text-sm h-full transition-all"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          <div className="flex gap-2 w-full md:w-auto">
            <button
              onClick={handleExportPDF}
              disabled={isExporting}
              className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-3 md:py-2 bg-orange-600 text-white text-xs uppercase font-black tracking-wider rounded-xl hover:bg-orange-700 transition-all shadow-sm active:scale-95 disabled:opacity-70"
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
        </div>
      </div>

      {/* CONTEÚDO DINÂMICO */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <RefreshCw className="animate-spin text-orange-500" size={40} />
          <p className="text-sm font-bold uppercase tracking-widest">
            Sincronizando Lotes...
          </p>
        </div>
      ) : viewMode === "tabela" ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden w-full">
          {/* TABELA DESKTOP */}
          <div className="hidden md:block overflow-x-auto w-full">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-900 border-b border-slate-800">
                <tr className="text-[10px] uppercase font-black text-slate-400 tracking-widest whitespace-nowrap">
                  <th className="px-6 py-4">Lote / Variedade</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-orange-400">
                    Tempo & Temp. Secagem
                  </th>
                  <th className="px-6 py-4 border-l border-slate-800 text-rose-400">
                    Massa: Inicial → Final
                  </th>
                  <th className="px-6 py-4 text-amber-400">
                    Qualidade (Rend / Umidade)
                  </th>
                  <th className="px-6 py-4 border-l border-slate-800">
                    Embalado
                  </th>
                  <th className="px-6 py-4 border-l border-slate-800">
                    Responsável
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
                      Nenhum lote de passa encontrado.
                    </td>
                  </tr>
                ) : (
                  filtrados.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-orange-50/50 transition-colors whitespace-nowrap"
                    >
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-black text-slate-800 text-sm uppercase">
                            {item.lote}
                          </span>
                          <span className="text-[10px] text-orange-600 font-bold uppercase mt-0.5">
                            {item.variedade}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 border-l border-slate-100">
                        <div className="flex flex-col gap-1.5">
                          <span className="font-black text-slate-700 flex items-center gap-1.5 text-xs">
                            <Flame size={14} className="text-orange-500" />{" "}
                            {item.tempSecagemC} °C
                          </span>
                          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                            {new Date(item.dataInicio).toLocaleDateString(
                              "pt-BR",
                              { timeZone: "UTC" },
                            )}{" "}
                            -{" "}
                            {new Date(item.dataFim).toLocaleDateString(
                              "pt-BR",
                              { timeZone: "UTC" },
                            )}
                          </span>
                          <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200 text-[9px] font-black uppercase w-fit">
                            Duração:{" "}
                            {calculaDiasProcesso(item.dataInicio, item.dataFim)}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 border-l border-slate-100">
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <span className="block font-black text-slate-400 text-[9px] uppercase">
                              Fresca
                            </span>
                            <span className="font-black text-slate-700 text-xs">
                              {item.pesoInicialKg} kg
                            </span>
                          </div>
                          <ArrowRight size={14} className="text-slate-300" />
                          <div>
                            <span className="block font-black text-orange-600 text-[9px] uppercase">
                              Seca
                            </span>
                            <span className="font-black text-orange-700 text-xs">
                              {item.pesoFinalKg} kg
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1.5">
                          <span className="font-black text-rose-600 flex items-center gap-1.5 text-xs">
                            <TrendingUp size={14} /> Rend: {item.rendimentoPct}%
                          </span>
                          <span className="font-black text-sky-600 flex items-center gap-1.5 text-xs">
                            <Droplets size={14} /> Umi: {item.umidadePct}%
                          </span>
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                            Brix Inicial: {item.brixFruta}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 border-l border-slate-100">
                        <div className="flex items-center gap-2">
                          <Package size={16} className="text-slate-400" />
                          <span className="font-black text-slate-700 text-xs">
                            {item.qtdEmbalagemUn} un.
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 border-l border-slate-100">
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] font-black text-slate-700 flex items-center gap-1.5 uppercase">
                            <CheckCircle2
                              size={14}
                              className="text-emerald-500"
                            />{" "}
                            {item.assinaturaAnalista}
                          </span>
                          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">
                            <User size={10} className="inline mr-1" />{" "}
                            {getUsername(item.usuarioId)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* CARDS MOBILE */}
          <div className="md:hidden grid grid-cols-1 gap-4 p-4 bg-slate-50">
            {filtrados.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest">
                Nenhum lote encontrado.
              </div>
            ) : (
              filtrados.map((item) => (
                <div
                  key={item.id}
                  className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4"
                >
                  <div className="flex justify-between items-start border-b border-slate-50 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-orange-100 text-orange-600 rounded-lg">
                        <Flame size={20} />
                      </div>
                      <div>
                        <span className="font-black text-slate-800 text-base uppercase leading-none block">
                          Lote {item.lote}
                        </span>
                        <span className="text-[9px] font-bold text-orange-600 uppercase mt-1 tracking-wider">
                          {item.variedade}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="block text-[10px] font-black bg-slate-100 text-slate-600 px-2 py-1 rounded border border-slate-200 uppercase">
                        {calculaDiasProcesso(item.dataInicio, item.dataFim)}
                      </span>
                    </div>
                  </div>

                  {/* Conversão de Massa Mobile */}
                  <div className="bg-slate-50/50 p-3 rounded-xl border border-slate-100 flex items-center justify-between">
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">
                        Entrada (Fresca)
                      </p>
                      <p className="font-black text-slate-700 text-sm">
                        {item.pesoInicialKg} Kg
                      </p>
                    </div>
                    <ArrowRight size={16} className="text-slate-300" />
                    <div className="text-right">
                      <p className="text-[8px] font-black text-orange-600 uppercase tracking-widest mb-1">
                        Saída (Passa)
                      </p>
                      <p className="font-black text-orange-700 text-sm">
                        {item.pesoFinalKg} Kg
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-3">
                      <div>
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">
                          Temperatura
                        </p>
                        <p className="font-black text-rose-600 text-xs flex items-center gap-1">
                          <Flame size={12} /> {item.tempSecagemC}°C
                        </p>
                      </div>
                      <div>
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">
                          Qualidade
                        </p>
                        <div className="space-y-1">
                          <span className="block font-black text-rose-600 text-[10px] uppercase">
                            Rend: {item.rendimentoPct}%
                          </span>
                          <span className="block font-black text-sky-600 text-[10px] uppercase">
                            Umi: {item.umidadePct}%
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="border-l border-slate-100 pl-3 space-y-3">
                      <div>
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">
                          Embalado
                        </p>
                        <p className="font-black text-slate-700 text-xs flex items-center gap-1">
                          <Package size={12} /> {item.qtdEmbalagemUn} un.
                        </p>
                      </div>
                      <div>
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">
                          Liberação
                        </p>
                        <span className="font-black text-emerald-600 text-[9px] uppercase flex items-center gap-1">
                          <CheckCircle2 size={10} /> {item.assinaturaAnalista}
                        </span>
                      </div>
                    </div>
                  </div>

                  {item.observacao && (
                    <div className="pt-2 border-t border-slate-50">
                      <p className="text-[8px] font-black text-slate-400 uppercase mb-1">
                        Observações
                      </p>
                      <p className="font-medium text-slate-600 text-[11px] italic leading-tight">
                        {item.observacao}
                      </p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Gráfico 1: Qualidade */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100 flex flex-col">
              <h3 className="font-black text-slate-800 mb-1 text-center text-sm uppercase tracking-wider">
                Curva de Rendimento vs Umidade (%)
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 text-center">
                Correlação técnica entre secagem e aproveitamento
              </p>
              <ResponsiveContainer width="100%" height="90%">
                <LineChart data={chartQualidade}>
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
                    yAxisId="left"
                    tick={{ fontSize: 10, fill: "#94a3b8", fontWeight: "bold" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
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
                    yAxisId="left"
                    type="monotone"
                    name="Rendimento (%)"
                    dataKey="Rendimento (%)"
                    stroke="#e11d48"
                    strokeWidth={4}
                    dot={{ r: 4, strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    name="Umidade Final (%)"
                    dataKey="Umidade Final (%)"
                    stroke="#0ea5e9"
                    strokeWidth={4}
                    dot={{ r: 4, strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Gráfico 2: Massas */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100 flex flex-col">
              <h3 className="font-black text-slate-800 mb-1 text-center text-sm uppercase tracking-wider">
                Massa Fresca vs Massa Passa
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 text-center">
                Acompanhamento de conversão por Lote (Kg)
              </p>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={chartMassas}>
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
                    name="Fruta Fresca (Kg)"
                    dataKey="Fruta Fresca (Kg)"
                    fill="#94a3b8"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={32}
                  />
                  <Bar
                    name="Passa Final (Kg)"
                    dataKey="Passa Final (Kg)"
                    fill="#ea580c"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={32}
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
                <div className="p-2 bg-orange-100 text-orange-600 rounded-lg">
                  <History size={20} />
                </div>
                Histórico de Laudos (Passas)
              </h2>
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto bg-slate-50/50">
              <HistoricoRelatorios modulo="RAISIN_CONTROL" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
