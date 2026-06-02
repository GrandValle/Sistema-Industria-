"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  RefreshCw,
  BarChart2,
  Table as TableIcon,
  Package,
  AlertTriangle,
  CheckSquare,
  Factory,
  PackageOpen,
  FileText,
  History,
  X,
  TrendingDown,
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

interface InsumoGarrafa {
  id: number;
  bottleControlId: number;
  modeloGarrafa: string;
  fornecedor: string;
  loteGarrafa: string;
  codigoBarras: string;
}

interface BottleControlData {
  id: number;
  usuarioId: number;
  anoMes: string;
  dataControle: string;
  loteProducao: string;
  ncGd: number;
  ncGc: number;
  ncPerdas: number;
  observacao: string | null;
  assinaturaOperador: string;
  assinaturaAnalista: string;
  assinaturaGerencia: string;
  insumos: InsumoGarrafa[];
}

export default function BottleControlPage() {
  const [dados, setDados] = useState<BottleControlData[]>([]);
  const [loading, setLoading] = useState(true);
  const { getUsername } = useUsers();

  const [busca, setBusca] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");

  const [viewMode, setViewMode] = useState<"tabela" | "graficos">("tabela");
  const [metricaGrafico, setMetricaGrafico] = useState<
    "ncPerdas" | "ncGd" | "ncGc"
  >("ncPerdas");

  const [isExporting, setIsExporting] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const carregarDados = async () => {
    try {
      setLoading(true);
      const res = await api.get("/bottle-control");
      setDados(res.data);
    } catch (err) {
      console.error("Erro ao buscar Controle de Garrafas:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const filtrados = useMemo(() => {
    return dados.filter((item) => {
      const lote = item.loteProducao || "";
      const obs = item.observacao || "";
      const user = getUsername(item.usuarioId) || "";

      const temInsumoMatch = item.insumos?.some(
        (ins) =>
          ins.modeloGarrafa.toLowerCase().includes(busca.toLowerCase()) ||
          ins.fornecedor.toLowerCase().includes(busca.toLowerCase()) ||
          ins.loteGarrafa.toLowerCase().includes(busca.toLowerCase()),
      );

      const matchTexto =
        lote.toLowerCase().includes(busca.toLowerCase()) ||
        obs.toLowerCase().includes(busca.toLowerCase()) ||
        user.toLowerCase().includes(busca.toLowerCase()) ||
        temInsumoMatch;

      let matchData = true;
      if (item.dataControle) {
        const dataApenasStr = item.dataControle.split("T")[0];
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

  const totalLotes = filtrados.length;
  const totalPerdas = filtrados.reduce((acc, i) => acc + (i.ncPerdas || 0), 0);
  const totalNCs = filtrados.reduce(
    (acc, i) => acc + (i.ncGd || 0) + (i.ncGc || 0),
    0,
  );

  const fornecedorMaisFrequente = useMemo(() => {
    const contagem: Record<string, number> = {};
    filtrados.forEach((i) => {
      i.insumos?.forEach((ins) => {
        if (ins.fornecedor)
          contagem[ins.fornecedor] = (contagem[ins.fornecedor] || 0) + 1;
      });
    });
    const ordenado = Object.entries(contagem).sort((a, b) => b[1] - a[1]);
    return ordenado.length > 0 ? ordenado[0][0] : "N/A";
  }, [filtrados]);

  const chartEvolucao = useMemo(() => {
    const ordenado = [...filtrados].sort(
      (a, b) =>
        new Date(a.dataControle).getTime() - new Date(b.dataControle).getTime(),
    );
    return ordenado.map((item) => ({
      data: new Date(item.dataControle).toLocaleDateString("pt-BR", {
        timeZone: "UTC",
        day: "2-digit",
        month: "2-digit",
      }),
      Lote: item.loteProducao,
      "Perdas Físicas": item.ncPerdas,
      "NC (Defeitos)": item.ncGd + item.ncGc,
    }));
  }, [filtrados]);

  const chartPerdasPorLote = useMemo(() => {
    return filtrados.slice(0, 15).map((item) => ({
      lote: item.loteProducao,
      valor: item[metricaGrafico],
    }));
  }, [filtrados, metricaGrafico]);

  const descricoesMetricas: Record<string, string> = {
    ncPerdas: "Perdas Totais (Quebra/Descarte)",
    ncGd: "Não Conformidade: Garrafa Danificada (GD)",
    ncGc: "Não Conformidade: Gargalo/Corpo (GC)",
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
        "Data / Lote",
        "Competência",
        "Insumos Utilizados\n(Modelo / Fornecedor)",
        "Não Conformidades\n(GD / GC)",
        "Perdas Totais",
        "Assinaturas de Linha",
      ];

      const linhas = filtrados.map((item) => {
        const dataFmt = new Date(item.dataControle).toLocaleDateString(
          "pt-BR",
          { timeZone: "UTC" },
        );

        const insumosTxt =
          item.insumos && item.insumos.length > 0
            ? item.insumos
                .map((i: any) => `• ${i.modeloGarrafa} (Forn: ${i.fornecedor})`)
                .join("\n")
            : "Sem insumos registrados";

        return [
          `${dataFmt}\nLote: ${item.loteProducao}`,

          item.anoMes,

          insumosTxt,

          `GD: ${item.ncGd} un.\nGC: ${item.ncGc} un.`,

          `${item.ncPerdas} un.`,

          `Op: ${item.assinaturaOperador || "-"}\nAnalista: ${item.assinaturaAnalista || "-"}`,
        ];
      });

      const pdfBlob = await gerarRelatorioPDF({
        titulo: "Laudo de Controle de Garrafas e Insumos (Envase)",
        subtitulo: `Relatório de Inspeção de Insumos e Índice de Quebras - Unidade Indústria (${linhas.length} lotes)`,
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
        modulo: "BOTTLE_CONTROL",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: usuarioLogado.id,
        extensao: "pdf",
      });

      alert("✅ Laudo de Insumos e Quebras salvo com sucesso!");
    } catch (error) {
      console.error("Erro PDF Insumos:", error);
      alert("Falha ao gerar laudo técnico de insumos.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const { utils, write } = await import("xlsx");

      const dadosExcel = filtrados.map((item) => ({
        Data_Controle: new Date(item.dataControle).toLocaleDateString("pt-BR", {
          timeZone: "UTC",
        }),
        Lote_Producao: item.loteProducao,
        Competencia: item.anoMes,
        Modelos_Garrafas:
          item.insumos?.map((i) => i.modeloGarrafa).join(", ") || "N/A",
        Fornecedores:
          item.insumos?.map((i) => i.fornecedor).join(", ") || "N/A",
        NC_Garrafa_Defeito_GD: item.ncGd,
        NC_Garrafa_Caca_GC: item.ncGc,
        NC_Perdas_Unidades: item.ncPerdas,
        Operador: item.assinaturaOperador || "-",
        Analista: item.assinaturaAnalista || "-",
        Data_Registro: new Date(item.anoMes).toLocaleString("pt-BR"),
      }));

      const ws = utils.json_to_sheet(dadosExcel);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "ControleGarrafas");

      const excelBuffer = write(wb, { bookType: "xlsx", type: "array" });
      const base64data = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${Buffer.from(excelBuffer).toString("base64")}`;

      await api.post("/reports", {
        modulo: "BOTTLE_CONTROL",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: 2,
        extensao: "xlsx",
      });

      alert("✅ Planilha de Insumos (Excel) salva no histórico!");
    } catch (error) {
      console.error("Erro Excel Insumos:", error);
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
                <Package size={20} className="md:w-6 md:h-6" />
              </div>
              <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                <span>CONTROLE</span>
                <span className="text-orange-600">GARRAFAS</span>
              </div>
            </h1>
            <p className="text-slate-500 text-[10px] md:text-xs font-bold uppercase tracking-widest mt-1">
              Inspeção de insumos, quebras e NCs na linha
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
            <RefreshCw size={16} className={loading ? "animate-spin text-orange-500" : "text-orange-500"} />
            <span className="md:inline">Atualizar</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <KpiCard
          title="Lotes Analisados"
          value={totalLotes.toString()}
          icon={<span className="text-slate-600 flex"><Factory /></span>}
        />
        <KpiCard
          title="Volume de Perdas"
          value={`${totalPerdas} un.`}
          icon={<span className="text-rose-500 flex"><TrendingDown /></span>}
        />
        <KpiCard
          title="Total Não Conformidades"
          value={`${totalNCs} alertas`}
          icon={<span className="text-amber-500 flex"><AlertTriangle /></span>}
        />
        <div className="bg-orange-50 p-4 rounded-2xl border border-orange-100 shadow-sm flex flex-col justify-between h-full">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-black text-orange-700 uppercase tracking-widest">
              Fornecedor Mais Ativo
            </span>
            <div className="p-2 bg-white rounded-lg shadow-sm">
              <PackageOpen className="text-orange-500" size={16} />
            </div>
          </div>
          <p className="text-lg font-black text-orange-900 truncate tracking-tight" title={fornecedorMaisFrequente}>
            {fornecedorMaisFrequente}
          </p>
        </div>
      </div>

      {/* FILTROS E CONTROLES */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center">
        
        {/* Toggles de View */}
        <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100 overflow-x-auto w-full xl:w-auto shrink-0">
          <button
            onClick={() => setViewMode("tabela")}
            className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
              viewMode === "tabela" ? "bg-white text-orange-700 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <TableIcon size={14} /> Registros de Lote
          </button>
          <button
            onClick={() => setViewMode("graficos")}
            className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
              viewMode === "graficos" ? "bg-white text-orange-700 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <BarChart2 size={14} /> Análise de Quebras/NC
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
              <span className="text-slate-400 text-[10px] font-black uppercase">Até</span>
              <input
                type="date"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-600 uppercase tracking-widest outline-none cursor-pointer w-full md:w-32 text-right md:text-left"
              />
            </div>
          )}

          <div className="relative w-full md:w-64 shrink-0">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Lote, Fornecedor, Modelo..."
              className="w-full pl-12 pr-4 py-3 md:py-2 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-orange-500 outline-none text-slate-700 font-bold text-sm h-full transition-all"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          {viewMode !== "graficos" && (
            <div className="flex gap-2 w-full md:w-auto mt-2 md:mt-0">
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
          )}
        </div>
      </div>

      {/* ÁREA DE RESULTADOS */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <RefreshCw className="animate-spin text-orange-500" size={40} />
          <p className="text-sm font-bold uppercase tracking-widest">Sincronizando Dados...</p>
        </div>
      ) : viewMode === "tabela" ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden w-full">
          
          {/* TABELA DESKTOP */}
          <div className="hidden md:block overflow-x-auto w-full">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-900 border-b border-slate-800">
                <tr className="text-[10px] uppercase font-black text-slate-400 tracking-widest whitespace-nowrap">
                  <th className="px-6 py-4">Data / Competência</th>
                  <th className="px-6 py-4">Lote de Produção</th>
                  <th className="px-6 py-4 border-l border-slate-800">Insumos (Garrafas)</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-amber-400">Não Conformidades (GD/GC)</th>
                  <th className="px-6 py-4 text-rose-400">Total de Perdas</th>
                  <th className="px-6 py-4 border-l border-slate-800">Liberação / Assinaturas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtrados.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest">
                      Nenhum controle de garrafa encontrado.
                    </td>
                  </tr>
                ) : (
                  filtrados.map((item) => (
                    <tr key={item.id} className="hover:bg-orange-50/50 transition-colors whitespace-nowrap">
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-black text-slate-800 text-xs uppercase">
                            {new Date(item.dataControle).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                          </span>
                          <span className="text-[10px] text-slate-500 font-bold tracking-widest uppercase mt-0.5">
                            Mês Ref: {item.anoMes}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Factory size={16} className="text-orange-500" />
                          <span className="font-black text-slate-800 text-sm uppercase">
                            {item.loteProducao}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 border-l border-slate-100">
                        {item.insumos && item.insumos.length > 0 ? (
                          <div className="flex flex-col gap-1.5 max-w-62.5">
                            {item.insumos.map((ins, idx) => (
                              <div key={idx} className="flex flex-col bg-slate-50 p-2 rounded-lg border border-slate-200">
                                <span className="font-bold text-[11px] text-slate-700 flex items-center gap-1.5 uppercase">
                                  <PackageOpen size={14} className="text-slate-400" /> {ins.modeloGarrafa}
                                </span>
                                <span className="text-[9px] font-bold text-slate-500 uppercase mt-0.5 tracking-wider">
                                  Forn: {ins.fornecedor} | Lote: {ins.loteGarrafa}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400 uppercase italic">
                            Sem insumo cadastrado
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 border-l border-slate-100">
                        <div className="flex flex-col gap-1.5">
                          <span className={`px-2 py-1 rounded text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 w-fit ${item.ncGd > 0 ? "bg-amber-100 text-amber-800 border border-amber-200" : "bg-slate-50 text-slate-400 border border-slate-100"}`}>
                            {item.ncGd > 0 && <AlertTriangle size={12} />} NC GD: {item.ncGd}
                          </span>
                          <span className={`px-2 py-1 rounded text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 w-fit ${item.ncGc > 0 ? "bg-amber-100 text-amber-800 border border-amber-200" : "bg-slate-50 text-slate-400 border border-slate-100"}`}>
                            {item.ncGc > 0 && <AlertTriangle size={12} />} NC GC: {item.ncGc}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span className={`text-sm font-black flex items-baseline gap-1 ${item.ncPerdas > 0 ? "text-rose-600" : "text-emerald-600"}`}>
                          {item.ncPerdas}
                          <span className="text-[9px] font-bold text-slate-400 uppercase">
                            un.
                          </span>
                        </span>
                      </td>

                      <td className="px-6 py-4 border-l border-slate-100">
                        <div className="flex flex-col gap-1.5 max-w-50">
                          <div className="flex flex-col gap-1">
                            <span className="text-[10px] font-bold text-slate-600 flex items-center gap-1.5 uppercase" title="Operador">
                              <CheckSquare size={14} className="text-emerald-500 shrink-0" /> {item.assinaturaOperador || "Pendente"}
                            </span>
                            <span className="text-[10px] font-bold text-slate-600 flex items-center gap-1.5 uppercase" title="Analista QA">
                              <CheckSquare size={14} className="text-blue-500 shrink-0" /> {item.assinaturaAnalista || "Pendente"}
                            </span>
                          </div>
                          {item.observacao && (
                            <span className="text-[10px] text-slate-500 italic truncate flex items-center gap-1 mt-1 border-t border-slate-100 pt-1.5">
                              <FileText size={12} className="shrink-0" /> {item.observacao}
                            </span>
                          )}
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
                  Nenhum controle encontrado.
               </div>
            ) : (
                filtrados.map((item) => (
                  <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
                     
                     <div className="flex justify-between items-start border-b border-slate-50 pb-3">
                        <div className="flex items-center gap-2">
                           <div className="p-2 bg-orange-100 text-orange-600 rounded-lg">
                              <Factory size={20} />
                           </div>
                           <div>
                              <span className="font-black text-slate-800 text-base uppercase leading-none block">
                                 {item.loteProducao}
                              </span>
                              <span className="text-[9px] font-bold text-slate-400 uppercase mt-1 flex items-center gap-1 tracking-wider">
                                 Mês Ref: {item.anoMes}
                              </span>
                           </div>
                        </div>
                        <div className="text-right shrink-0">
                           <span className="block text-[10px] font-black bg-slate-100 text-slate-600 px-2 py-1 rounded border border-slate-200 uppercase">
                              {new Date(item.dataControle).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                           </span>
                        </div>
                     </div>

                     {/* INSUMOS MOBILE */}
                     <div>
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2">Insumos (Garrafas)</p>
                        {item.insumos && item.insumos.length > 0 ? (
                           <div className="space-y-1.5">
                              {item.insumos.map((ins, idx) => (
                                 <div key={idx} className="bg-slate-50/50 p-2 rounded-lg border border-slate-100">
                                    <p className="font-bold text-[11px] text-slate-700 flex items-center gap-1.5 uppercase">
                                       <PackageOpen size={12} className="text-slate-400" /> {ins.modeloGarrafa}
                                    </p>
                                    <p className="text-[9px] font-bold text-slate-500 uppercase mt-0.5 tracking-wider">
                                       Forn: {ins.fornecedor} | Lote: {ins.loteGarrafa}
                                    </p>
                                 </div>
                              ))}
                           </div>
                        ) : (
                           <span className="text-[10px] font-bold text-slate-400 uppercase italic">
                             Sem insumo cadastrado
                           </span>
                        )}
                     </div>

                     {/* NC E PERDAS MOBILE */}
                     <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-50">
                        <div className="space-y-1.5">
                           <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Não Conformidades</p>
                           <div className="flex flex-col gap-1">
                              <span className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 w-fit ${item.ncGd > 0 ? "bg-amber-100 text-amber-800 border border-amber-200" : "bg-slate-50 text-slate-400 border border-slate-100"}`}>
                                {item.ncGd > 0 && <AlertTriangle size={10} />} GD: {item.ncGd}
                              </span>
                              <span className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 w-fit ${item.ncGc > 0 ? "bg-amber-100 text-amber-800 border border-amber-200" : "bg-slate-50 text-slate-400 border border-slate-100"}`}>
                                {item.ncGc > 0 && <AlertTriangle size={10} />} GC: {item.ncGc}
                              </span>
                           </div>
                        </div>
                        <div className="flex flex-col justify-center items-end bg-slate-50/50 p-2 rounded-lg border border-slate-100 h-full">
                           <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest text-right">Perdas Totais</p>
                           <span className={`text-lg font-black flex items-baseline gap-1 mt-1 ${item.ncPerdas > 0 ? "text-rose-600" : "text-emerald-600"}`}>
                             {item.ncPerdas} <span className="text-[9px] font-bold text-slate-400 uppercase">un.</span>
                           </span>
                        </div>
                     </div>

                     {/* ASSINATURAS MOBILE */}
                     <div className="pt-2 border-t border-slate-50">
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2">Liberação</p>
                        <div className="grid grid-cols-2 gap-2 mb-2">
                           <span className="text-[9px] font-bold text-slate-600 flex items-center gap-1.5 uppercase">
                             <CheckSquare size={12} className="text-emerald-500 shrink-0" /> {item.assinaturaOperador || "Pendente"}
                           </span>
                           <span className="text-[9px] font-bold text-slate-600 flex items-center gap-1.5 uppercase justify-end">
                             <CheckSquare size={12} className="text-blue-500 shrink-0" /> {item.assinaturaAnalista || "Pendente"}
                           </span>
                        </div>
                        {item.observacao && (
                           <p className="text-[10px] text-slate-500 italic flex items-start gap-1.5 mt-2 bg-slate-50 p-2 rounded-lg">
                             <FileText size={12} className="shrink-0 mt-0.5" /> {item.observacao}
                           </p>
                        )}
                     </div>

                  </div>
                ))
            )}
          </div>
        </div>

      ) : (
        /* ÁREA DE GRÁFICOS */
        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center gap-4 justify-between">
            <div className="flex items-center gap-4 w-full md:w-auto">
              <div className="p-3 bg-orange-50 rounded-xl hidden md:block">
                 <Package className="text-orange-600" size={24} />
              </div>
              <div className="w-full md:w-auto">
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Métrica de Análise (Por Lote)
                </label>
                <select
                  className="w-full md:w-64 bg-slate-50 border-none outline-none text-slate-800 font-bold rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-orange-500 cursor-pointer"
                  value={metricaGrafico}
                  onChange={(e) => setMetricaGrafico(e.target.value as "ncPerdas" | "ncGd" | "ncGc")}
                >
                  {Object.entries(descricoesMetricas).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider max-w-xs md:text-right">
              Cruze o histórico de perdas com os lotes de garrafa para identificar fornecedores críticos.
            </p>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100">
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 text-center">Evolução de Quebras e Defeitos</p>
              <ResponsiveContainer width="100%" height="90%">
                <LineChart data={chartEvolucao}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="data" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }} />
                  <Line type="monotone" name="Total Perdas" dataKey="Perdas Físicas" stroke="#e11d48" strokeWidth={4} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                  <Line type="monotone" name="Total NCs (GD+GC)" dataKey="NC (Defeitos)" stroke="#d97706" strokeWidth={4} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100">
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 text-center">Incidência por Lote Produtivo</p>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={chartPerdasPorLote}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="lote" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: '#fff7ed' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }} />
                  <Bar name={descricoesMetricas[metricaGrafico]} dataKey="valor" fill="#ea580c" radius={[6, 6, 0, 0]} maxBarSize={60} />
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
              <HistoricoRelatorios modulo="BOTTLE_CONTROL" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
