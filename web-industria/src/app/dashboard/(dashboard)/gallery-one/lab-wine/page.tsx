"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  RefreshCw,
  BarChart2,
  Table as TableIcon,
  TrendingUp,
  FileText,
  History,
  X,
  Wine,
  User,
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
import { gerarRelatorioPDF } from "@/utils/pdfGenerator";
import HistoricoRelatorios from "@/components/HistoricoRelatorios";

interface LabWineData {
  id: number;
  dtReferencia: string;
  marcaTq: string;
  alcoolPercent: number;
  densidade: number;
  acidezTotalGL: number;
  acidezVolatilGL: number;
  so2TotalGL: number;
  so2LivreGL: number;
  turbidezNTU: number;
  indiceCorIC: number;
  ph: number;
  acucarGL: number;
  analista: { nmUsuario: string };
  lote: { cdLote: string; descricao: string };
}

export default function LabWinePage() {
  const [dados, setDados] = useState<LabWineData[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState("");

  const [viewMode, setViewMode] = useState<"tabela" | "graficos">("tabela");
  const [metricaComparacao, setMetricaComparacao] =
    useState<keyof LabWineData>("alcoolPercent");

  const [isExporting, setIsExporting] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const carregarDados = async () => {
    try {
      setLoading(true);
      const res = await api.get("/lab-wine");
      setDados(res.data);
    } catch (err) {
      console.error("Erro ao buscar LabWine:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const filtrados = useMemo(() => {
    return dados.filter(
      (item) =>
        item.lote?.cdLote.toLowerCase().includes(busca.toLowerCase()) ||
        item.analista?.nmUsuario.toLowerCase().includes(busca.toLowerCase()) ||
        item.marcaTq.toLowerCase().includes(busca.toLowerCase()),
    );
  }, [busca, dados]);

  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      // 1. Auditoria e Segurança (Padrão Indústria)
      const userStr = localStorage.getItem("@Industria:User");
      if (!userStr) {
        alert("Sessão expirada. Faça login novamente.");
        setIsExporting(false);
        return;
      }
      const usuarioLogado = JSON.parse(userStr);

      // 2. Colunas Técnicas (Agrupadas por tipo de análise)
      const colunas = [
        "Data / Lote / TQ",
        "Análise Alcóolica\n(Alc / Açúcar / Dens)",
        "Equilíbrio\n(pH / AT / AV)",
        "Conservação\n(SO2 Livre / Total)",
        "Físico-Cromática\n(Turb / Cor)",
        "Responsável",
      ];

      // 3. Mapeamento das Linhas (Organização e Precisão)
      const linhas = filtrados.map((item) => {
        const dataFmt = new Date(item.dtReferencia).toLocaleDateString(
          "pt-BR",
          { timeZone: "UTC" },
        );

        return [
          // Identificação do Tanque
          `${dataFmt}\nL: ${item.lote?.cdLote || "-"}\nTQ-${item.marcaTq}`,

          // Graduação e Extrato
          `${Number(item.alcoolPercent).toFixed(2)}%\n${item.acucarGL} g/L\nD: ${item.densidade}`,

          // Equilíbrio Químico (pH e Acidez)
          `pH: ${Number(item.ph).toFixed(2)}\nAT: ${item.acidezTotalGL} g/L\nAV: ${item.acidezVolatilGL} g/L`,

          // Estabilização (SO2)
          `Livre: ${item.so2LivreGL} mg/L\nTotal: ${item.so2TotalGL} mg/L`,

          // Visual e Límpidez
          `${item.turbidezNTU} NTU\n${item.indiceCorIC} IC`,

          // Analista
          item.analista?.nmUsuario || "N/A",
        ];
      });

      // 4. Geração do PDF em Modo Paisagem
      const pdfBlob = await gerarRelatorioPDF({
        titulo: "Laudo de Análise Química de Vinhos (LabWine)",
        subtitulo: `Relatório de controle de tanques e estabilização (${linhas.length} amostras)`,
        colunas,
        linhas,
        assinatura: "NILSON",
        orientacao: "landscape", // 🚀 Imprescindível para a densidade de dados do vinho
      });

      // 5. Conversão para Base64
      const base64data = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(pdfBlob as Blob);
        reader.onloadend = () => resolve(reader.result as string);
      });

      // 6. Salvamento no Histórico com ID real do usuário
      await api.post("/reports", {
        modulo: "LAB_WINE",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: usuarioLogado.id,
        extensao: "pdf",
      });

      alert("✅ Laudo LabWine assinado e salvo no histórico!");
    } catch (error) {
      console.error("Erro no PDF LabWine:", error);
      alert("Falha ao gerar o laudo enológico.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const { utils, write } = await import("xlsx");

      const dadosExcel = filtrados.map((item) => ({
        Data: new Date(item.dtReferencia).toLocaleDateString("pt-BR", {
          timeZone: "UTC",
        }),
        Lote: item.lote?.cdLote || "N/A",
        Tanque: item.marcaTq,
        Alcool_Percent: item.alcoolPercent,
        Acucar_GL: item.acucarGL,
        Densidade: item.densidade,
        pH: item.ph,
        Acidez_Total: item.acidezTotalGL,
        Acidez_Volatil: item.acidezVolatilGL,
        SO2_Livre: item.so2LivreGL,
        SO2_Total: item.so2TotalGL,
        Turbidez_NTU: item.turbidezNTU,
        Indice_Cor_IC: item.indiceCorIC,
        Analista: item.analista?.nmUsuario || "N/A",
      }));

      const ws = utils.json_to_sheet(dadosExcel);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "AnaliseQuimica");

      const excelBuffer = write(wb, { bookType: "xlsx", type: "array" });

      const base64data = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${Buffer.from(excelBuffer).toString("base64")}`;

      await api.post("/reports", {
        modulo: "LAB_WINE",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: 2,
        extensao: "xlsx",
      });

      alert("✅ Planilha LabWine (Excel) salva no histórico!");
    } catch (error) {
      console.error("Erro Excel:", error);
      alert("Erro ao gerar Excel.");
    } finally {
      setIsExporting(false);
    }
  };

  const chartEvolucao = useMemo(() => {
    const ordenado = [...filtrados].sort(
      (a, b) =>
        new Date(a.dtReferencia).getTime() - new Date(b.dtReferencia).getTime(),
    );
    return ordenado.map((item) => ({
      data: new Date(item.dtReferencia).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
      }),
      lote: item.lote?.cdLote,
      valor: item[metricaComparacao as keyof LabWineData],
    }));
  }, [filtrados, metricaComparacao]);

  const chartComparacaoLotes = useMemo(() => {
    const agrupado: Record<string, any> = {};

    filtrados.forEach((item) => {
      const lote = item.lote?.cdLote || "Sem Lote";
      if (!agrupado[lote]) agrupado[lote] = { lote, count: 0, soma: 0 };

      const valor = item[metricaComparacao as keyof LabWineData] as number;
      agrupado[lote].soma += valor || 0;
      agrupado[lote].count += 1;
    });

    return Object.values(agrupado).map((grupo) => ({
      lote: grupo.lote,
      media: Number((grupo.soma / grupo.count).toFixed(2)),
    }));
  }, [filtrados, metricaComparacao]);

  const nomesMetricas: Record<string, string> = {
    alcoolPercent: "Álcool (%)",
    ph: "pH",
    acidezTotalGL: "Acidez Total (g/L)",
    acidezVolatilGL: "Acidez Volátil (g/L)",
    so2LivreGL: "SO2 Livre (mg/L)",
    so2TotalGL: "SO2 Total (mg/L)",
    acucarGL: "Açúcar (g/L)",
    densidade: "Densidade",
    turbidezNTU: "Turbidez (NTU)",
    indiceCorIC: "Índice de Cor (IC)",
  };

  

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard/gallery-one"
            className="p-2 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft size={20} className="text-slate-600" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tighter flex items-center gap-2 md:gap-3">
              <div className="p-1.5 md:p-2 bg-purple-600 rounded-lg text-white shadow-sm shrink-0">
                <Wine size={20} className="md:w-6 md:h-6" />
              </div>
              <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                <span>LAB</span>
                <span className="text-purple-600">WINE</span>
              </div>
            </h1>
            <p className="text-slate-500 text-[10px] md:text-xs font-bold uppercase tracking-widest mt-1">
              Controle químico completo e comparativos
            </p>
          </div>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <button
            onClick={() => setIsHistoryModalOpen(true)}
            className="flex-1 md:flex-none flex justify-center items-center gap-2 px-4 py-3 md:py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition shadow-sm text-sm"
          >
            <History size={16} className="text-purple-500" />
            <span className="md:inline">Histórico</span>
          </button>
          <button
            onClick={carregarDados}
            className="flex-1 md:flex-none flex justify-center items-center gap-2 px-4 py-3 md:py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition shadow-sm text-sm"
          >
            <RefreshCw
              size={16}
              className={
                loading ? "animate-spin text-purple-500" : "text-purple-500"
              }
            />
            <span className="md:inline">Atualizar</span>
          </button>
        </div>
      </div>

      {/* FILTROS E CONTROLES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm items-center">
        {/* Busca */}
        <div className="lg:col-span-5 relative">
          <Search
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            size={18}
          />
          <input
            type="text"
            placeholder="Filtrar lote, tanque ou analista..."
            className="w-full pl-12 pr-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-purple-500 outline-none text-slate-700 font-bold text-sm transition-all"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>

        {/* Toggles de View */}
        <div className="lg:col-span-3 flex bg-slate-50 p-1 rounded-xl border border-slate-100 h-full">
          <button
            onClick={() => setViewMode("tabela")}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs uppercase font-black tracking-wider transition-all ${
              viewMode === "tabela"
                ? "bg-white text-purple-700 shadow-sm border border-slate-200"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <TableIcon size={14} /> Dados
          </button>
          <button
            onClick={() => setViewMode("graficos")}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs uppercase font-black tracking-wider transition-all ${
              viewMode === "graficos"
                ? "bg-white text-purple-700 shadow-sm border border-slate-200"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <BarChart2 size={14} /> Comparações
          </button>
        </div>

        {/* Exportações */}
        <div className="lg:col-span-4 flex gap-2 w-full">
          <button
            onClick={handleExportPDF}
            disabled={isExporting}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-purple-600 text-white text-xs uppercase font-black tracking-wider rounded-xl hover:bg-purple-700 transition-all shadow-sm active:scale-95 disabled:opacity-70"
          >
            <FileText size={16} /> PDF
          </button>
          <button
            onClick={handleExportExcel}
            disabled={isExporting}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-slate-800 text-white text-xs uppercase font-black tracking-wider rounded-xl hover:bg-slate-900 transition-all shadow-sm active:scale-95 disabled:opacity-70"
          >
            <FileText size={16} /> EXCEL
          </button>
        </div>
      </div>

      {/* ÁREA DE RESULTADOS */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <RefreshCw className="animate-spin text-purple-500" size={40} />
          <p className="text-sm font-bold uppercase tracking-widest">
            Sincronizando Dados...
          </p>
        </div>
      ) : viewMode === "tabela" ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {/* TABELA DESKTOP */}
          <div className="hidden md:block overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-900 border-b border-slate-800">
                <tr className="text-[10px] uppercase font-black text-slate-400 tracking-widest whitespace-nowrap">
                  <th className="px-6 py-4">Data</th>
                  <th className="px-6 py-4">Lote / Tanque</th>
                  <th className="px-6 py-4">Analista</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-purple-400">
                    Álcool %
                  </th>
                  <th className="px-6 py-4 text-purple-400">Açúcar</th>
                  <th className="px-6 py-4 text-purple-400">Densidade</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-cyan-400">
                    pH
                  </th>
                  <th className="px-6 py-4 text-cyan-400">Acidez Total</th>
                  <th className="px-6 py-4 text-cyan-400">Acidez Volátil</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-amber-500">
                    SO2 Livre
                  </th>
                  <th className="px-6 py-4 text-amber-500">SO2 Total</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-emerald-400">
                    Turbidez
                  </th>
                  <th className="px-6 py-4 text-emerald-400">Cor (IC)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtrados.length === 0 ? (
                  <tr>
                    <td
                      colSpan={13}
                      className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest"
                    >
                      Nenhum dado encontrado.
                    </td>
                  </tr>
                ) : (
                  filtrados.map((item, idx) => (
                    <tr
                      key={item.id || idx}
                      className="hover:bg-purple-50/50 transition-colors whitespace-nowrap"
                    >
                      <td className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase">
                        {new Date(item.dtReferencia).toLocaleDateString(
                          "pt-BR",
                          { timeZone: "UTC" },
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 text-xs font-bold uppercase">
                          <span className="text-slate-800">
                            {item.lote?.cdLote || "N/A"}
                          </span>
                          <span className="text-slate-300">|</span>
                          <span className="text-purple-600 bg-purple-50 px-2 py-0.5 rounded border border-purple-100">
                            TQ-{item.marcaTq}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-500 uppercase">
                          <User size={12} className="text-slate-400" />
                          {item.analista?.nmUsuario || "N/A"}
                        </div>
                      </td>
                      <td className="px-6 py-4 border-l border-slate-100 text-right font-black text-purple-600">
                        {item.alcoolPercent}
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-slate-700">
                        {item.acucarGL}
                      </td>
                      <td className="px-6 py-4 text-right text-[11px] font-bold text-slate-600 font-mono">
                        {item.densidade}
                      </td>
                      <td className="px-6 py-4 border-l border-slate-100 text-right font-black text-cyan-600">
                        {item.ph}
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-slate-700">
                        {item.acidezTotalGL}
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-slate-700">
                        {item.acidezVolatilGL}
                      </td>
                      <td className="px-6 py-4 border-l border-slate-100 text-right font-black text-amber-600">
                        {item.so2LivreGL}
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-slate-700">
                        {item.so2TotalGL}
                      </td>
                      <td className="px-6 py-4 border-l border-slate-100 text-right font-black text-emerald-600">
                        {item.turbidezNTU}
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-slate-700">
                        {item.indiceCorIC}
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
                Nenhum dado encontrado.
              </div>
            ) : (
              filtrados.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3"
                >
                  <div className="flex justify-between items-start border-b border-slate-50 pb-3">
                    <div className="flex-1 pr-2">
                      <div className="flex items-center gap-2">
                        <Wine size={16} className="text-purple-600" />
                        <p className="font-black text-slate-800 text-sm uppercase leading-tight">
                          {item.lote?.cdLote || "N/A"}
                        </p>
                      </div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase mt-1 flex items-center gap-1">
                        <User size={10} /> {item.analista?.nmUsuario || "N/A"}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="text-[10px] font-black text-purple-700 bg-purple-100 px-2 py-1 rounded border border-purple-200 uppercase">
                        TQ-{item.marcaTq}
                      </span>
                      <span className="text-[8px] font-black text-slate-400 uppercase mt-0.5">
                        {new Date(item.dtReferencia).toLocaleDateString(
                          "pt-BR",
                          { timeZone: "UTC" },
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">
                        Álcool (%)
                      </p>
                      <p className="font-black text-purple-600 text-xs">
                        {item.alcoolPercent}
                      </p>
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">
                        Açúcar
                      </p>
                      <p className="font-black text-slate-700 text-xs">
                        {item.acucarGL}
                      </p>
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">
                        Densidade
                      </p>
                      <p className="font-black text-slate-600 text-[11px] font-mono">
                        {item.densidade}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-50">
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">
                        pH
                      </p>
                      <p className="font-black text-cyan-600 text-xs">
                        {item.ph}
                      </p>
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">
                        Acidez Tot.
                      </p>
                      <p className="font-bold text-slate-700 text-xs">
                        {item.acidezTotalGL}
                      </p>
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">
                        Acidez Vol.
                      </p>
                      <p className="font-bold text-slate-700 text-xs">
                        {item.acidezVolatilGL}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-50">
                    <div className="bg-amber-50/50 p-2 rounded-lg border border-amber-100 flex justify-between items-center">
                      <div>
                        <p className="text-[8px] font-black text-amber-700 uppercase">
                          SO2 Livre
                        </p>
                        <p className="font-black text-amber-600 text-xs">
                          {item.so2LivreGL}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[8px] font-black text-amber-700 uppercase">
                          SO2 Total
                        </p>
                        <p className="font-black text-amber-600 text-xs">
                          {item.so2TotalGL}
                        </p>
                      </div>
                    </div>
                    <div className="bg-emerald-50/50 p-2 rounded-lg border border-emerald-100 flex justify-between items-center">
                      <div>
                        <p className="text-[8px] font-black text-emerald-700 uppercase">
                          Turbidez
                        </p>
                        <p className="font-black text-emerald-600 text-xs">
                          {item.turbidezNTU}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[8px] font-black text-emerald-700 uppercase">
                          Cor (IC)
                        </p>
                        <p className="font-black text-emerald-600 text-xs">
                          {item.indiceCorIC}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        /* ÁREA DE GRÁFICOS */
        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center gap-4">
            <div className="p-3 bg-purple-50 rounded-xl">
              <TrendingUp className="text-purple-600" size={24} />
            </div>
            <div className="w-full md:w-auto">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                Indicador de Comparação
              </label>
              <select
                className="w-full md:w-64 bg-slate-50 border-none outline-none text-slate-800 font-bold rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-purple-500 cursor-pointer"
                value={metricaComparacao}
                onChange={(e) =>
                  setMetricaComparacao(e.target.value as keyof LabWineData)
                }
              >
                {Object.entries(nomesMetricas).map(([chave, nome]) => (
                  <option key={chave} value={chave}>
                    {nome}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">
                Evolução Temporal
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
                    tick={{ fontSize: 10, fill: "#94a3b8", fontWeight: "bold" }}
                    axisLine={false}
                    tickLine={false}
                    domain={["auto", "auto"]}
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
                    name={nomesMetricas[metricaComparacao]}
                    dataKey="valor"
                    stroke="#9333ea"
                    strokeWidth={4}
                    dot={{ r: 4, strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">
                Comparação por Lote
              </p>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={chartComparacaoLotes}>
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
                    cursor={{ fill: "#f8fafc" }}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "none",
                      boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                    }}
                  />
                  <Bar
                    name="Média"
                    dataKey="media"
                    fill="#9333ea"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE HISTÓRICO */}
      {isHistoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-white">
              <h2 className="text-xl font-black text-slate-800 flex items-center gap-3">
                <div className="p-2 bg-purple-100 text-purple-600 rounded-lg">
                  <History size={20} />
                </div>
                Histórico de Laudos (LabWine)
              </h2>
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto bg-slate-50/50">
              <HistoricoRelatorios modulo="LAB_WINE" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
