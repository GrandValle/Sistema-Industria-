"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  RefreshCw,
  BarChart2,
  Table as TableIcon,
  Eye,
  Heart,
  Sparkles,
  AlertCircle,
  FileText,
  User,
  Filter,
  History,
  X,
  FileSpreadsheet,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from "recharts";
import { api } from "@/services/api";
import { useUsers } from "@/hooks/useUsers";
import { gerarRelatorioPDF } from "@/utils/pdfGenerator";
import HistoricoRelatorios from "@/components/HistoricoRelatorios";
import { KpiCard } from "@/components/widgets/kpi";

interface SensoryScore {
  id: number;
  sensoryAnalysisId: number;
  criterio: string;
  nota: number;
}

interface SensoryAnalysisData {
  id: number;
  usuarioId: number;
  tipoAnalise: string;
  dataAnalise: string;
  lote: string;
  comentarios: string;
  scores: SensoryScore[];
}

export default function SensoryAnalysisPage() {
  const [dados, setDados] = useState<SensoryAnalysisData[]>([]);
  const [loading, setLoading] = useState(true);
  const { getUsername } = useUsers();

  const [busca, setBusca] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");

  const [filtroTipo, setFiltroTipo] = useState("");
  const [filtroNota, setFiltroNota] = useState("");

  const [viewMode, setViewMode] = useState<"tabela" | "graficos">("tabela");

  const [isExporting, setIsExporting] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const carregarDados = async () => {
    try {
      setLoading(true);
      const res = await api.get("/sensory-analysis");
      setDados(res.data);
    } catch (err) {
      console.error("Erro ao buscar Análise Sensorial:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const getNotaGlobal = (scores: SensoryScore[]) => {
    if (!scores || scores.length === 0) return 0;
    const globalObj = scores.find((s) => s.criterio === "AVALIACAO_GLOBAL");
    if (globalObj) return globalObj.nota;

    const soma = scores.reduce((acc, s) => acc + s.nota, 0);
    return Number((soma / scores.length).toFixed(1));
  };

  const filtrados = useMemo(() => {
    return dados.filter((item) => {
      if (filtroTipo && item.tipoAnalise !== filtroTipo) return false;

      const notaFinal = getNotaGlobal(item.scores);
      if (filtroNota === "excelente" && (notaFinal < 9 || notaFinal === 0))
        return false;
      if (
        filtroNota === "bom" &&
        (notaFinal < 7 || notaFinal >= 9 || notaFinal === 0)
      )
        return false;
      if (filtroNota === "alerta" && (notaFinal >= 7 || notaFinal === 0))
        return false;
      if (filtroNota === "sem_nota" && notaFinal !== 0) return false;

      const lote = item.lote || "";
      const obs = item.comentarios || "";
      const user = getUsername(item.usuarioId) || "";

      const matchTexto =
        lote.toLowerCase().includes(busca.toLowerCase()) ||
        obs.toLowerCase().includes(busca.toLowerCase()) ||
        user.toLowerCase().includes(busca.toLowerCase());

      let matchData = true;
      if (item.dataAnalise) {
        const dataApenasStr = item.dataAnalise.split("T")[0];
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
  }, [busca, dataInicio, dataFim, filtroTipo, filtroNota, dados, getUsername]);

  const totalAnalisados = filtrados.length;

  const mediaPainel = useMemo(() => {
    const validos = filtrados.filter((i) => getNotaGlobal(i.scores) > 0);
    if (validos.length === 0) return "0.0";
    const soma = validos.reduce((acc, i) => acc + getNotaGlobal(i.scores), 0);
    return (soma / validos.length).toFixed(1);
  }, [filtrados]);

  const chartRadar = useMemo(() => {
    const somaCriterios: Record<string, { soma: number; count: number }> = {};

    filtrados.forEach((item) => {
      item.scores?.forEach((s) => {
        if (s.criterio !== "AVALIACAO_GLOBAL") {
          if (!somaCriterios[s.criterio])
            somaCriterios[s.criterio] = { soma: 0, count: 0 };
          somaCriterios[s.criterio].soma += s.nota;
          somaCriterios[s.criterio].count += 1;
        }
      });
    });

    return Object.entries(somaCriterios).map(([criterio, dados]) => ({
      subject: criterio.replace("_", " "),
      A: Number((dados.soma / dados.count).toFixed(1)),
      fullMark: 9,
    }));
  }, [filtrados]);

  const chartEvolucao = useMemo(() => {
    const validos = filtrados.filter((i) => getNotaGlobal(i.scores) > 0);
    const ordenado = validos.sort(
      (a, b) =>
        new Date(a.dataAnalise).getTime() - new Date(b.dataAnalise).getTime(),
    );
    return ordenado.map((item) => ({
      data: new Date(item.dataAnalise).toLocaleDateString("pt-BR", {
        timeZone: "UTC",
        day: "2-digit",
        month: "2-digit",
      }),
      Lote: item.lote,
      "Avaliação Global": getNotaGlobal(item.scores),
    }));
  }, [filtrados]);

  const getCorNota = (nota: number) => {
    if (nota === 0) return "bg-slate-100 text-slate-500 border-slate-200";
    if (nota >= 9) return "bg-emerald-100 text-emerald-800 border-emerald-300";
    if (nota >= 7) return "bg-amber-100 text-amber-800 border-amber-300";
    return "bg-rose-100 text-rose-800 border-rose-300";
  };

  const formataCriterio = (criterio: string) => {
    if (criterio === "AVALIACAO_GLOBAL") return "GLOBAL";
    return criterio.substring(0, 3).toUpperCase();
  };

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
        "Data / Produto",
        "Lote",
        "Avaliador",
        "Nota Global",
        "Detalhamento\n(Critérios Analisados)",
        "Comentários Técnicos",
      ];

      const linhas = filtrados.map((item) => {
        const dataFmt = new Date(item.dataAnalise).toLocaleDateString("pt-BR", {
          timeZone: "UTC",
        });

        const global = getNotaGlobal(item.scores);

        const criteriosTxt =
          item.scores && item.scores.length > 0
            ? item.scores
                .filter((s: any) => s.criterio !== "AVALIACAO_GLOBAL")
                .map(
                  (s: any) =>
                    `• ${s.criterio.replace("_", " ").toUpperCase()}: ${s.nota}`,
                )
                .join("\n")
            : "Sem detalhamento técnico";

        return [
          `${dataFmt}\n${item.tipoAnalise.replace("_", " ").toUpperCase()}`,

          item.lote || "N/A",

          getUsername(item.usuarioId),

          global > 0 ? `SCORE: ${global} / 10` : "PENDENTE",

          criteriosTxt,

          item.comentarios || "Sem observações adicionais.",
        ];
      });

      const pdfBlob = await gerarRelatorioPDF({
        titulo: "Laudo de Análise Sensorial e Degustação",
        subtitulo: `Painel de aceitação técnica e perfil sensorial - Unidade Indústria (${linhas.length} amostras)`,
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
        modulo: "SENSORY_ANALYSIS",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: usuarioLogado.id,
        extensao: "pdf",
      });

      alert("✅ Laudo Sensorial assinado e salvo no histórico!");
    } catch (error) {
      console.error("Erro PDF Sensorial:", error);
      alert("Falha ao gerar laudo sensorial.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const { utils, write } = await import("xlsx");

      const dadosExcel = filtrados.map((item) => ({
        Data: new Date(item.dataAnalise).toLocaleDateString("pt-BR", {
          timeZone: "UTC",
        }),
        Tipo_Produto: item.tipoAnalise.replace("_", " "),
        Lote: item.lote,
        Avaliador: getUsername(item.usuarioId),
        Nota_Global: getNotaGlobal(item.scores),
        Atributos_Notas:
          item.scores
            ?.filter((s) => s.criterio !== "AVALIACAO_GLOBAL")
            .map((s) => `${s.criterio.replace("_", " ")}: ${s.nota}`)
            .join(" | ") || "N/A",
        Comentarios: item.comentarios || "N/A",
        Data_Registro: new Date(item.dataAnalise).toLocaleString("pt-BR"),
      }));

      const ws = utils.json_to_sheet(dadosExcel);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "AnaliseSensorial");

      const excelBuffer = write(wb, { bookType: "xlsx", type: "array" });
      const base64data = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${Buffer.from(excelBuffer).toString("base64")}`;

      await api.post("/reports", {
        modulo: "SENSORY_ANALYSIS",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: 2,
        extensao: "xlsx",
      });

      alert("✅ Planilha Sensorial (Excel) salva no histórico!");
    } catch (error) {
      console.error("Erro Excel Sensorial:", error);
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
              <div className="p-1.5 md:p-2 bg-rose-600 rounded-lg text-white shadow-sm shrink-0">
                <Heart size={20} className="md:w-6 md:h-6" />
              </div>
              <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                <span>PAINEL</span>
                <span className="text-rose-600">SENSORIAL</span>
              </div>
            </h1>
            <p className="text-slate-500 text-[10px] md:text-xs font-bold uppercase tracking-widest mt-1">
              Degustação, aceitação e perfil organoléptico
            </p>
          </div>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <button
            onClick={() => setIsHistoryModalOpen(true)}
            className="flex-1 md:flex-none flex justify-center items-center gap-2 px-4 py-3 md:py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition shadow-sm text-sm"
          >
            <History size={16} className="text-rose-500" />
            <span className="md:inline">Histórico</span>
          </button>
          <button
            onClick={carregarDados}
            className="flex-1 md:flex-none flex justify-center items-center gap-2 px-4 py-3 md:py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition shadow-sm text-sm"
          >
            <RefreshCw
              size={16}
              className={
                loading ? "animate-spin text-rose-500" : "text-rose-500"
              }
            />
            <span className="md:inline">Atualizar</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <KpiCard
          title="Laudos Sensoriais"
          value={totalAnalisados.toString()}
          icon={
            <span className="text-slate-600 flex">
              <FileText />
            </span>
          }
        />
        <KpiCard
          title="Média do Painel (Global)"
          value={`${mediaPainel} / 9`}
          icon={
            <span className="text-rose-500 flex">
              <Heart />
            </span>
          }
        />
        <div className="bg-rose-50 p-4 rounded-2xl border border-rose-100 shadow-sm flex flex-col justify-between h-full sm:col-span-2">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-black text-rose-700 uppercase tracking-widest">
              Status de Qualidade
            </span>
            <div className="p-2 bg-white rounded-lg shadow-sm">
              <Heart className="text-rose-500" size={16} />
            </div>
          </div>
          <p className="text-lg md:text-xl font-black text-rose-900 truncate tracking-tight">
            {Number(mediaPainel) >= 8
              ? "Produto de Alta Aceitação"
              : Number(mediaPainel) >= 6
                ? "Aceitável / Regular"
                : "Análise em Curso"}
          </p>
        </div>
      </div>

      {/* FILTROS E ABAS (Estilo Glassmorphism mantido da sua versão original) */}
      <div className="bg-white/80 backdrop-blur-sm p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-sm space-y-4 sm:space-y-5">
        {/* Linha superior: Abas + Data + Busca + Exportar */}
        <div className="flex flex-col gap-6 w-full">
          {/* 1. SELETOR DE ABAS (NAV) */}
          <div className="flex p-1.5 bg-slate-100/80 rounded-xl border border-slate-200 w-full md:w-fit overflow-x-auto shrink-0">
            <button
              onClick={() => setViewMode("tabela")}
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all duration-200 whitespace-nowrap ${
                viewMode === "tabela"
                  ? "bg-white text-rose-700 shadow-sm border border-slate-200"
                  : "text-slate-400 hover:text-slate-600 hover:bg-white/40"
              }`}
            >
              <TableIcon size={14} /> Tabela de Degustação
            </button>
            <button
              onClick={() => setViewMode("graficos")}
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all duration-200 whitespace-nowrap ${
                viewMode === "graficos"
                  ? "bg-white text-rose-700 shadow-sm border border-slate-200"
                  : "text-slate-400 hover:text-slate-600 hover:bg-white/40"
              }`}
            >
              <Eye size={14} /> Radar Organoléptico
            </button>
          </div>

          {/* 2. BARRA DE FERRAMENTAS (BUSCA E DATAS) */}
          <div className="flex flex-col xl:flex-row items-center justify-between gap-4">
            <div className="flex flex-col md:flex-row items-center gap-3 w-full xl:w-auto">
              {/* Range de Datas */}
              {viewMode !== "graficos" && (
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 w-full md:w-auto justify-between shrink-0">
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

              {/* Campo de Busca */}
              <div className="relative w-full md:w-72 shrink-0">
                <Search
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  placeholder="Buscar lote, comentário..."
                  className="w-full pl-12 pr-4 py-3 md:py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-400 transition-all h-full"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                />
              </div>
            </div>

            {/* BOTÕES DE EXPORTAÇÃO */}
            {viewMode !== "graficos" && (
              <div className="flex items-center gap-2 w-full xl:w-auto mt-2 xl:mt-0">
                <button
                  onClick={handleExportPDF}
                  disabled={isExporting}
                  className="flex-1 xl:flex-none flex items-center justify-center gap-2 px-5 py-3 md:py-2 bg-rose-600 text-white text-xs uppercase tracking-wider font-black rounded-xl hover:bg-rose-700 transition-all active:scale-95 disabled:opacity-50"
                >
                  <FileText size={16} /> {isExporting ? "Gerando..." : "PDF"}
                </button>

                <button
                  onClick={handleExportExcel}
                  disabled={isExporting}
                  className="flex-1 xl:flex-none flex items-center justify-center gap-2 px-5 py-3 md:py-2 bg-slate-800 text-white text-xs uppercase tracking-wider font-black rounded-xl hover:bg-slate-900 transition-all active:scale-95 disabled:opacity-50"
                >
                  <FileSpreadsheet size={16} />{" "}
                  {isExporting ? "Gerando..." : "EXCEL"}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Linha inferior: Filtros específicos - empilha em mobile */}
        {viewMode !== "graficos" && (
          <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t border-slate-200/50">
            <div className="flex flex-col sm:flex-row gap-3 w-full">
              <select
                className="flex-1 bg-white border border-slate-200 text-slate-700 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-rose-500/30 text-xs font-bold uppercase tracking-wider appearance-none cursor-pointer"
                value={filtroTipo}
                onChange={(e) => setFiltroTipo(e.target.value)}
              >
                <option value="">Todos os Produtos</option>
                <option value="SUCO">Apenas Sucos</option>
                <option value="GELEIA_DOCE">Apenas Geleias/Doces</option>
              </select>

              <select
                className="flex-1 bg-white border border-slate-200 text-slate-700 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-rose-500/30 text-xs font-bold uppercase tracking-wider appearance-none cursor-pointer"
                value={filtroNota}
                onChange={(e) => setFiltroNota(e.target.value)}
              >
                <option value="">Todas as Notas (Global)</option>
                <option value="excelente">Excelente (Nota 9+)</option>
                <option value="bom">Bom (Nota 7 a 8)</option>
                <option value="alerta">Alerta (Abaixo de 7)</option>
                <option value="sem_nota">Sem Avaliação</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <RefreshCw className="animate-spin text-rose-500" size={40} />
          <p className="text-sm font-bold uppercase tracking-widest">
            Sincronizando Análises...
          </p>
        </div>
      ) : viewMode === "tabela" ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden w-full">
          {/* TABELA DESKTOP */}
          <div className="hidden md:block overflow-x-auto w-full">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-900 border-b border-slate-800">
                <tr className="text-[10px] uppercase font-black text-slate-400 tracking-widest whitespace-nowrap">
                  <th className="px-6 py-4">Data / Produto</th>
                  <th className="px-6 py-4">Avaliador (Usuário)</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-rose-400">
                    Nota Global
                  </th>
                  <th className="px-6 py-4 border-l border-slate-800 text-rose-400">
                    Espectro de Atributos (Notas)
                  </th>
                  <th className="px-6 py-4 border-l border-slate-800">
                    Comentários (Laudo)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtrados.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest"
                    >
                      Nenhuma avaliação encontrada.
                    </td>
                  </tr>
                ) : (
                  filtrados.map((item) => {
                    const notaGlobal = getNotaGlobal(item.scores);

                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-rose-50/50 transition-colors whitespace-nowrap"
                      >
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-1.5">
                            <span className="font-black text-slate-800 text-sm uppercase">
                              {item.lote}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">
                                {new Date(item.dataAnalise).toLocaleDateString(
                                  "pt-BR",
                                  { timeZone: "UTC" },
                                )}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest border ${item.tipoAnalise === "SUCO" ? "bg-orange-50 text-orange-600 border-orange-200" : "bg-purple-50 text-purple-600 border-purple-200"}`}
                              >
                                {item.tipoAnalise.replace("_", " ")}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4 border-l border-slate-100">
                          <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-500 uppercase">
                            <User size={12} className="text-slate-400" />{" "}
                            {getUsername(item.usuarioId)}
                          </div>
                        </td>

                        <td className="px-6 py-4 border-l border-slate-100">
                          {notaGlobal > 0 ? (
                            <div className="flex items-center gap-2">
                              <Sparkles
                                size={18}
                                className={
                                  notaGlobal >= 9
                                    ? "text-emerald-500"
                                    : notaGlobal >= 7
                                      ? "text-amber-500"
                                      : "text-rose-500"
                                }
                              />
                              <span
                                className={`font-black text-lg ${notaGlobal >= 9 ? "text-emerald-600" : notaGlobal >= 7 ? "text-amber-600" : "text-rose-600"}`}
                              >
                                {notaGlobal}{" "}
                                <span className="text-[10px] font-bold text-slate-400">
                                  / 9
                                </span>
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic flex items-center gap-1.5 text-[10px] font-bold uppercase">
                              <AlertCircle size={14} /> Pendente
                            </span>
                          )}
                        </td>

                        <td className="px-6 py-4 border-l border-slate-100">
                          <div className="flex flex-wrap gap-1.5 max-w-62.5">
                            {item.scores && item.scores.length > 0 ? (
                              item.scores.map((score) => (
                                <div
                                  key={score.id}
                                  className={`flex items-center border rounded-lg px-2 py-1 text-[9px] font-black uppercase tracking-wider ${getCorNota(score.nota)}`}
                                  title={score.criterio}
                                >
                                  <span className="opacity-70 mr-1.5">
                                    {formataCriterio(score.criterio)}:
                                  </span>
                                  <span className="text-[11px]">
                                    {score.nota}
                                  </span>
                                </div>
                              ))
                            ) : (
                              <span className="text-slate-300 italic text-[10px] font-bold uppercase">
                                Sem atributos detalhados.
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-6 py-4 border-l border-slate-100 text-slate-600">
                          {item.comentarios ? (
                            <div
                              className="flex items-start gap-1.5 max-w-50"
                              title={item.comentarios}
                            >
                              <FileText
                                size={14}
                                className="text-slate-400 shrink-0 mt-0.5"
                              />
                              <p className="italic text-[11px] whitespace-normal line-clamp-2 font-medium">
                                {item.comentarios}
                              </p>
                            </div>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                      </tr>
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
                Nenhuma avaliação encontrada.
              </div>
            ) : (
              filtrados.map((item) => {
                const notaGlobal = getNotaGlobal(item.scores);
                return (
                  <div
                    key={item.id}
                    className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4"
                  >
                    <div className="flex justify-between items-start border-b border-slate-50 pb-3">
                      <div>
                        <span className="font-black text-slate-800 text-base uppercase leading-none block mb-1">
                          {item.lote}
                        </span>
                        <span
                          className={`w-fit px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest border ${item.tipoAnalise === "SUCO" ? "bg-orange-50 text-orange-600 border-orange-200" : "bg-purple-50 text-purple-600 border-purple-200"}`}
                        >
                          {item.tipoAnalise.replace("_", " ")}
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="block text-[10px] font-black bg-slate-100 text-slate-600 px-2 py-1 rounded border border-slate-200 uppercase">
                          {new Date(item.dataAnalise).toLocaleDateString(
                            "pt-BR",
                            { timeZone: "UTC" },
                          )}
                        </span>
                        <span className="text-[9px] font-bold text-slate-400 uppercase mt-1 flex items-center justify-end gap-1 tracking-wider">
                          <User size={10} /> {getUsername(item.usuarioId)}
                        </span>
                      </div>
                    </div>

                    <div
                      className={`p-3 rounded-xl border flex items-center justify-between ${notaGlobal >= 9 ? "bg-emerald-50 border-emerald-100" : notaGlobal >= 7 ? "bg-amber-50 border-amber-100" : notaGlobal > 0 ? "bg-rose-50 border-rose-100" : "bg-slate-50 border-slate-100"}`}
                    >
                      <span
                        className={`text-[10px] font-black uppercase tracking-widest ${notaGlobal >= 9 ? "text-emerald-700" : notaGlobal >= 7 ? "text-amber-700" : notaGlobal > 0 ? "text-rose-700" : "text-slate-500"}`}
                      >
                        Nota Global
                      </span>
                      {notaGlobal > 0 ? (
                        <div className="flex items-center gap-1.5">
                          <Sparkles
                            size={16}
                            className={
                              notaGlobal >= 9
                                ? "text-emerald-500"
                                : notaGlobal >= 7
                                  ? "text-amber-500"
                                  : "text-rose-500"
                            }
                          />
                          <span
                            className={`font-black text-xl leading-none ${notaGlobal >= 9 ? "text-emerald-600" : notaGlobal >= 7 ? "text-amber-600" : "text-rose-600"}`}
                          >
                            {notaGlobal}{" "}
                            <span className="text-xs font-bold opacity-60">
                              /9
                            </span>
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-[10px] font-bold uppercase flex items-center gap-1">
                          <AlertCircle size={12} /> Pendente
                        </span>
                      )}
                    </div>

                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2">
                        Espectro de Atributos
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {item.scores && item.scores.length > 0 ? (
                          item.scores.map((score) => (
                            <div
                              key={score.id}
                              className={`flex items-center border rounded-lg px-2 py-1 text-[9px] font-black uppercase tracking-wider ${getCorNota(score.nota)}`}
                            >
                              <span className="opacity-70 mr-1.5">
                                {formataCriterio(score.criterio)}:
                              </span>
                              <span className="text-[11px]">{score.nota}</span>
                            </div>
                          ))
                        ) : (
                          <span className="text-slate-400 italic text-[10px] font-bold uppercase">
                            Sem atributos detalhados.
                          </span>
                        )}
                      </div>
                    </div>

                    {item.comentarios && (
                      <div className="pt-2 border-t border-slate-50">
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">
                          Comentários
                        </p>
                        <p className="font-medium text-slate-600 text-[11px] italic leading-tight bg-slate-50 p-2 rounded-lg border border-slate-100">
                          {item.comentarios}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Gráfico 1: Radar */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100 flex flex-col">
              <h3 className="font-black text-slate-800 mb-1 text-center text-sm uppercase tracking-wider">
                Perfil Sensorial Médio (Radar)
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 text-center">
                Média de todos os lotes filtrados
              </p>
              <div className="h-72">
                {chartRadar.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-slate-400 italic font-bold text-xs uppercase tracking-widest">
                    Dados insuficientes para formar o perfil.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart
                      cx="50%"
                      cy="50%"
                      outerRadius="75%"
                      data={chartRadar}
                    >
                      <PolarGrid stroke="#f1f5f9" />
                      <PolarAngleAxis
                        dataKey="subject"
                        tick={{
                          fill: "#475569",
                          fontSize: 10,
                          fontWeight: "bold",
                        }}
                      />
                      <PolarRadiusAxis
                        angle={30}
                        domain={[0, 9]}
                        tick={{ fill: "#94a3b8", fontSize: 10 }}
                      />
                      <Radar
                        name="Média do Painel"
                        dataKey="A"
                        stroke="#e11d48"
                        fill="#f43f5e"
                        fillOpacity={0.5}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: "12px",
                          border: "none",
                          boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                        }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Gráfico 2: Evolução */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100 flex flex-col">
              <h3 className="font-black text-slate-800 mb-1 text-center text-sm uppercase tracking-wider">
                Evolução da Nota Global (Tempo)
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 text-center">
                Variação de qualidade organoléptica
              </p>
              <ResponsiveContainer width="100%" height="90%">
                <LineChart data={chartEvolucao}>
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
                    domain={[0, 9]}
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
                      fontSize: "11px",
                      fontWeight: "bold",
                      color: "#64748b",
                    }}
                  />
                  <Line
                    type="monotone"
                    name="Nota Global Média"
                    dataKey="Avaliação Global"
                    stroke="#f43f5e"
                    strokeWidth={4}
                    dot={{ r: 4, fill: "#e11d48" }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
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
                <div className="p-2 bg-rose-100 text-rose-600 rounded-lg">
                  <History size={20} />
                </div>
                Histórico de Laudos (Sensorial)
              </h2>
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto bg-slate-50/50">
              <HistoricoRelatorios modulo="SENSORY_ANALYSIS" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
