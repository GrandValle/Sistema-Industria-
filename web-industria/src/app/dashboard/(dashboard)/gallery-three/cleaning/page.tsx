"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  RefreshCw,
  BarChart2,
  Table as TableIcon,
  Sparkles,
  Thermometer,
  Clock,
  Beaker,
  CheckCircle2,
  UserCheck,
  FileText,
  History,
  X,
  Database,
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

interface CleaningSolution {
  id: number;
  cleaningLogId: number;
  tipo: string;
}

interface CleaningLogData {
  id: number;
  usuarioId: number;
  area: string;
  dtReferencia: string;
  phAguaInicial: number;
  horaInicioLimpeza: string;
  horaFimLimpeza: string;
  concentracaoPercentual: number;
  temperaturaCelsius: number;
  horaInicioEnxague: string;
  horaFimEnxague: string;
  phAguaEnxague: number;
  observacao: string;
  operador: string;
  responsavelAnalista: string;
  responsavelGerencia: string | null;
  solucoes: CleaningSolution[];
}

export default function CleaningPage() {
  const [dados, setDados] = useState<CleaningLogData[]>([]);
  const [loading, setLoading] = useState(true);
  const { getUsername } = useUsers();

  const [busca, setBusca] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [filtroArea, setFiltroArea] = useState<string>("Todas");

  const [viewMode, setViewMode] = useState<"tabela" | "graficos">("tabela");
  const [metricaComparacao, setMetricaComparacao] =
    useState<keyof CleaningLogData>("temperaturaCelsius");

  const [isExporting, setIsExporting] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const carregarDados = async () => {
    try {
      setLoading(true);
      const res = await api.get("/cleaning");
      setDados(res.data);
    } catch (err) {
      console.error("Erro ao buscar CIP/Limpeza:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const areasUnicas = useMemo(
    () => ["Todas", ...Array.from(new Set(dados.map((item) => item.area)))],
    [dados],
  );

  const filtrados = useMemo(() => {
    return dados.filter((item) => {
      if (filtroArea !== "Todas" && item.area !== filtroArea) return false;

      const operador = item.operador || "";
      const analista = item.responsavelAnalista || "";
      const obs = item.observacao || "";
      const user = getUsername(item.usuarioId) || "";

      const matchTexto =
        operador.toLowerCase().includes(busca.toLowerCase()) ||
        analista.toLowerCase().includes(busca.toLowerCase()) ||
        obs.toLowerCase().includes(busca.toLowerCase()) ||
        user.toLowerCase().includes(busca.toLowerCase());

      let matchData = true;
      if (item.dtReferencia) {
        const dataApenasStr = item.dtReferencia.split("T")[0];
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
  }, [busca, dataInicio, dataFim, filtroArea, dados, getUsername]);

  const formatTime = (isoString: string) => {
    if (!isoString) return "--:--";
    return new Date(isoString).toLocaleTimeString("pt-BR", {
      timeZone: "UTC",
      hour: "2-digit",
      minute: "2-digit",
    });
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
        "Data / Área",
        "Ciclo de Lavagem\n(Início - Fim)",
        "Agentes Químicos\n(Soluções)",
        "Parâmetros CIP\n(Temp / Conc / pH)",
        "Enxágue Final\n(Tempo / pH)",
        "Responsável",
      ];

      const linhas = filtrados.map((item) => {
        const dataFmt = new Date(item.dtReferencia).toLocaleDateString(
          "pt-BR",
          {
            timeZone: "UTC",
          },
        );

        const quimicos =
          item.solucoes?.length > 0
            ? item.solucoes
                .map((s: any) => s.tipo.replace("_", " ").toUpperCase())
                .join(", ")
            : "ÁGUA QUENTE";

        const lavagemTempo = `${formatTime(item.horaInicioLimpeza)} - ${formatTime(item.horaFimLimpeza)}`;
        const enxagueTempo = `${formatTime(item.horaInicioEnxague)} - ${formatTime(item.horaFimEnxague)}`;

        return [
          `${dataFmt}\n${item.area}`,

          `${lavagemTempo}\nOp: ${item.operador}`,

          quimicos,

          `T: ${item.temperaturaCelsius}°C\nC: ${item.concentracaoPercentual}%\npH: ${item.phAguaInicial}`,

          `${enxagueTempo}\npH Fim: ${item.phAguaEnxague}`,

          item.responsavelAnalista || "N/A",
        ];
      });

      const pdfBlob = await gerarRelatorioPDF({
        titulo: "Laudo de Higienização e Sanitização (CIP)",
        subtitulo: `Relatório de conformidade de limpeza química - Unidade Indústria (${linhas.length} ciclos)`,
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
        modulo: "CLEANING_LOG",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: usuarioLogado.id,
        extensao: "pdf",
      });

      alert("✅ Laudo CIP assinado e salvo no histórico!");
    } catch (error) {
      console.error("Erro PDF CIP:", error);
      alert("Falha ao gerar laudo de higienização.");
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
        Area: item.area,
        Operador: item.operador,
        Inicio_Lavagem: formatTime(item.horaInicioLimpeza),
        Fim_Lavagem: formatTime(item.horaFimLimpeza),
        Quimicos:
          item.solucoes?.map((s) => s.tipo.replace("_", " ")).join(", ") ||
          "Água Quente",
        Temp_Celsius: item.temperaturaCelsius,
        Concentracao_Percent: item.concentracaoPercentual,
        pH_Inicial: item.phAguaInicial,
        Inicio_Enxague: formatTime(item.horaInicioEnxague),
        Fim_Enxague: formatTime(item.horaFimEnxague),
        pH_Final_Enxague: item.phAguaEnxague,
        Analista: item.responsavelAnalista || "N/A",
      }));

      const ws = utils.json_to_sheet(dadosExcel);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "Log_CIP");

      const excelBuffer = write(wb, { bookType: "xlsx", type: "array" });
      const base64data = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${Buffer.from(excelBuffer).toString("base64")}`;

      await api.post("/reports", {
        modulo: "CLEANING_LOG",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: 2,
        extensao: "xlsx",
      });

      alert("✅ Planilha CIP (Excel) salva no histórico!");
    } catch (error) {
      console.error("Erro Excel:", error);
      alert("Erro ao gerar Excel.");
    } finally {
      setIsExporting(false);
    }
  };

  const getBadgeQuimico = (tipo: string) => {
    switch (tipo) {
      case "SODA_CAUSTICA":
        return "bg-purple-100 text-purple-700 border-purple-200";
      case "ACIDO_NITRICO":
        return "bg-orange-100 text-orange-700 border-orange-200";
      case "ACIDO_PERACETICO":
        return "bg-rose-100 text-rose-700 border-rose-200";
      case "HIPOCLORITO":
        return "bg-teal-100 text-teal-700 border-teal-200";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  const mediaTemp =
    filtrados.length > 0
      ? (
          filtrados.reduce((a, i) => a + i.temperaturaCelsius, 0) /
          filtrados.length
        ).toFixed(1)
      : "0";

  const mediaConc =
    filtrados.length > 0
      ? (
          filtrados.reduce((a, i) => a + i.concentracaoPercentual, 0) /
          filtrados.length
        ).toFixed(1)
      : "0";

  const chartEvolucao = useMemo(() => {
    const ordenado = [...filtrados].sort(
      (a, b) =>
        new Date(a.dtReferencia).getTime() - new Date(b.dtReferencia).getTime(),
    );
    return ordenado.map((item) => ({
      data: new Date(item.dtReferencia).toLocaleDateString("pt-BR", {
        timeZone: "UTC",
        day: "2-digit",
        month: "2-digit",
      }),
      area: item.area,
      valor: item[metricaComparacao as keyof CleaningLogData],
    }));
  }, [filtrados, metricaComparacao]);

  const chartComparacaoPh = useMemo(() => {
    return filtrados.slice(0, 10).map((item) => ({
      label: new Date(item.dtReferencia).toLocaleDateString("pt-BR", {
        timeZone: "UTC",
        day: "2-digit",
        month: "2-digit",
      }),
      phInicial: item.phAguaInicial,
      phEnxague: item.phAguaEnxague,
    }));
  }, [filtrados]);

  const nomesMetricas: Record<string, string> = {
    temperaturaCelsius: "Temperatura (°C)",
    concentracaoPercentual: "Concentração (%)",
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10 text-slate-800">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard/gallery-three"
            className="p-2 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft size={20} className="text-slate-600" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tighter flex items-center gap-2 md:gap-3">
              <div className="p-1.5 md:p-2 bg-blue-600 rounded-lg text-white shadow-sm shrink-0">
                <Sparkles size={20} className="md:w-6 md:h-6" />
              </div>
              <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                <span>HIGIENIZAÇÃO</span>
                <span className="text-blue-600">CIP</span>
              </div>
            </h1>
            <p className="text-slate-500 text-[10px] md:text-xs font-bold uppercase tracking-widest mt-1">
              Controle de lavagem química produtiva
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
            <RefreshCw size={16} className={loading ? "animate-spin text-blue-500" : "text-blue-500"} />
            <span className="md:inline">Atualizar</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <KpiCard
          title="Processos Realizados"
          value={filtrados.length.toString()}
          icon={<span className="text-slate-600 flex"><Database /></span>}
        />
        <KpiCard
          title="Temperatura Média"
          value={`${mediaTemp} °C`}
          icon={<span className="text-rose-500 flex"><Thermometer /></span>}
        />
        <KpiCard
          title="Concentração Média"
          value={`${mediaConc}%`}
          icon={<span className="text-indigo-500 flex"><Beaker /></span>}
        />
        <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 shadow-sm flex flex-col justify-between h-full">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-black text-blue-700 uppercase tracking-widest">
              Sanitização
            </span>
            <div className="p-2 bg-white rounded-lg shadow-sm">
              <Sparkles className="text-blue-500" size={16} />
            </div>
          </div>
          <p className="text-lg font-black text-blue-900 truncate tracking-tight">Em Conformidade</p>
        </div>
      </div>

      {/* FILTROS PADRONIZADOS */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        
        {/* Chips de Área */}
        <div className="flex gap-2 overflow-x-auto pb-2 border-b border-slate-100 scrollbar-hide">
          {areasUnicas.map((area) => (
            <button
              key={area}
              onClick={() => setFiltroArea(area)}
              className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider whitespace-nowrap transition-all ${
                filtroArea === area
                  ? "bg-blue-600 text-white shadow-md border border-blue-700"
                  : "bg-slate-50 text-slate-500 border border-slate-200 hover:bg-slate-100 hover:text-slate-700"
              }`}
            >
              {area}
            </button>
          ))}
        </div>

        {/* Barra Inferior de Filtros */}
        <div className="flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center">
          
          <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100 overflow-x-auto w-full xl:w-auto shrink-0">
            <button
              onClick={() => setViewMode("tabela")}
              className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
                viewMode === "tabela" ? "bg-white text-blue-700 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <TableIcon size={14} /> Diário CIP
            </button>
            <button
              onClick={() => setViewMode("graficos")}
              className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
                viewMode === "graficos" ? "bg-white text-blue-700 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <BarChart2 size={14} /> Relatórios Térmicos
            </button>
          </div>

          <div className="flex flex-col md:flex-row gap-3 w-full xl:w-auto">
            {viewMode !== "graficos" && (
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 w-full md:w-auto justify-between">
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
                placeholder="Operador, Analista, Obs..."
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
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <RefreshCw className="animate-spin text-blue-500" size={40} />
          <p className="text-sm font-bold uppercase tracking-widest">Sincronizando Dados...</p>
        </div>
      ) : viewMode === "tabela" ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden w-full">
          
          {/* TABELA DESKTOP */}
          <div className="hidden md:block overflow-x-auto w-full">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-900 border-b border-slate-800">
                <tr className="text-[10px] uppercase font-black text-slate-400 tracking-widest whitespace-nowrap">
                  <th className="px-6 py-4">Data / Setor</th>
                  <th className="px-6 py-4">Equipe</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-indigo-400">Químicos Usados</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-rose-400">Temp / Conc.</th>
                  <th className="px-6 py-4 text-amber-400">Ciclo Lavagem</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-sky-400">pH Final Enxágue</th>
                  <th className="px-6 py-4 text-sky-400">Ciclo Enxágue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtrados.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest">
                      Nenhum registro CIP encontrado.
                    </td>
                  </tr>
                ) : (
                  filtrados.map((item) => (
                    <tr key={item.id} className="hover:bg-blue-50/50 transition-colors whitespace-nowrap">
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-black text-slate-800 text-xs uppercase">
                            {new Date(item.dtReferencia).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                          </span>
                          <span className="text-[10px] text-blue-600 font-bold uppercase mt-0.5 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 w-fit">
                            {item.area}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1">
                          <span className="font-bold text-slate-700 flex items-center gap-1.5 text-[11px] uppercase">
                            <Clock size={12} className="text-slate-400" /> {item.operador}
                          </span>
                          <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1.5 uppercase">
                            <UserCheck size={12} className="text-indigo-400" /> {item.responsavelAnalista}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 border-l border-slate-100">
                        <div className="flex flex-wrap gap-1.5 max-w-50">
                          {item.solucoes && item.solucoes.length > 0 ? (
                            item.solucoes.map((sol) => (
                              <span key={sol.id} className={`px-2 py-1 text-[9px] font-black border rounded uppercase tracking-wider ${getBadgeQuimico(sol.tipo)}`}>
                                {sol.tipo.replace("_", " ")}
                              </span>
                            ))
                          ) : (
                            <span className="text-[10px] font-bold text-slate-400 uppercase italic">
                              Água Quente
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-4 border-l border-slate-100">
                        <div className="flex flex-col gap-1.5">
                          <span className="font-black text-rose-600 flex items-center gap-1.5 text-xs">
                            <Thermometer size={14} /> {item.temperaturaCelsius} °C
                          </span>
                          <span className="font-black text-indigo-600 flex items-center gap-1.5 text-xs">
                            <Beaker size={14} /> {item.concentracaoPercentual}%
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-slate-600">
                        <div className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 font-mono text-[11px] font-bold inline-block text-slate-700">
                          {formatTime(item.horaInicioLimpeza)} - {formatTime(item.horaFimLimpeza)}
                        </div>
                      </td>

                      <td className="px-6 py-4 border-l border-slate-100">
                        <div className="flex flex-col gap-1">
                          <span className="font-black text-sky-600 flex items-center gap-1.5 text-xs">
                            Ini: {item.phAguaInicial}
                          </span>
                          <span className="font-black text-sky-600 flex items-center gap-1.5 text-xs">
                            <CheckCircle2 size={14} /> Fim: {item.phAguaEnxague}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-slate-600">
                        <div className="bg-sky-50 text-sky-800 rounded-lg px-2 py-1 font-mono text-[11px] font-bold inline-block border border-sky-100">
                          {formatTime(item.horaInicioEnxague)} - {formatTime(item.horaFimEnxague)}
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
                  Nenhum registro CIP encontrado.
               </div>
            ) : (
                filtrados.map((item) => (
                  <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
                     
                     <div className="flex justify-between items-start border-b border-slate-50 pb-3">
                        <div className="flex items-center gap-2">
                           <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                              <Sparkles size={20} />
                           </div>
                           <div>
                              <span className="font-black text-slate-800 text-base uppercase leading-none block">
                                 {item.area}
                              </span>
                              <span className="text-[9px] font-bold text-slate-400 uppercase mt-1 flex items-center gap-1">
                                 <Clock size={10} /> Ope: {item.operador}
                              </span>
                           </div>
                        </div>
                        <div className="text-right shrink-0">
                           <span className="block text-[10px] font-black bg-slate-100 text-slate-600 px-2 py-1 rounded border border-slate-200 uppercase">
                              {new Date(item.dtReferencia).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                           </span>
                           <span className="block text-[9px] font-bold text-slate-400 mt-1 items-center justify-end gap-1 uppercase">
                              <UserCheck size={10} className="text-indigo-400" /> {item.responsavelAnalista}
                           </span>
                        </div>
                     </div>

                     <div className="grid grid-cols-2 gap-2">
                        <div className="bg-rose-50/50 p-2.5 rounded-lg border border-rose-100 flex justify-between items-center">
                           <span className="text-[9px] font-black text-rose-700 uppercase">Temp.</span>
                           <span className="font-black text-rose-600 text-sm flex items-center gap-1"><Thermometer size={14}/> {item.temperaturaCelsius}°C</span>
                        </div>
                        <div className="bg-indigo-50/50 p-2.5 rounded-lg border border-indigo-100 flex justify-between items-center">
                           <span className="text-[9px] font-black text-indigo-700 uppercase">Conc.</span>
                           <span className="font-black text-indigo-600 text-sm flex items-center gap-1"><Beaker size={14}/> {item.concentracaoPercentual}%</span>
                        </div>
                     </div>

                     <div>
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Químicos Usados</p>
                        <div className="flex flex-wrap gap-1.5">
                           {item.solucoes && item.solucoes.length > 0 ? (
                             item.solucoes.map((sol) => (
                               <span key={sol.id} className={`px-2 py-1 text-[9px] font-black border rounded uppercase tracking-wider ${getBadgeQuimico(sol.tipo)}`}>
                                 {sol.tipo.replace("_", " ")}
                               </span>
                             ))
                           ) : (
                             <span className="text-[10px] font-bold text-slate-400 uppercase italic">
                               Água Quente
                             </span>
                           )}
                        </div>
                     </div>

                     <div className="pt-2 border-t border-slate-50 space-y-2">
                        <div className="flex items-center justify-between">
                           <div>
                              <p className="text-[8px] font-black text-slate-400 uppercase">Ciclo Lavagem</p>
                              <p className="font-bold text-slate-600 text-[11px] font-mono mt-0.5">{formatTime(item.horaInicioLimpeza)} - {formatTime(item.horaFimLimpeza)}</p>
                           </div>
                           <div className="text-right">
                              <p className="text-[8px] font-black text-slate-400 uppercase">Ciclo Enxágue</p>
                              <p className="font-bold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded text-[11px] font-mono mt-0.5">{formatTime(item.horaInicioEnxague)} - {formatTime(item.horaFimEnxague)}</p>
                           </div>
                        </div>

                        <div className="flex justify-between items-center bg-slate-50 p-2 rounded-lg border border-slate-100">
                           <span className="font-black text-sky-600 flex items-center gap-1 text-xs">pH Inicial: {item.phAguaInicial}</span>
                           <span className="font-black text-sky-600 flex items-center gap-1 text-xs">
                              <CheckCircle2 size={12} /> Fim: {item.phAguaEnxague}
                           </span>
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
            <div className="p-3 bg-blue-50 rounded-xl">
              <Thermometer className="text-blue-600" size={24} />
            </div>
            <div className="w-full md:w-auto">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                Métrica Térmica/Química
              </label>
              <select
                className="w-full md:w-64 bg-slate-50 border-none outline-none text-slate-800 font-bold rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 cursor-pointer"
                value={metricaComparacao}
                onChange={(e) => setMetricaComparacao(e.target.value as keyof CleaningLogData)}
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
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 text-center">Oscilação (Série Temporal)</p>
              <ResponsiveContainer width="100%" height="90%">
                <LineChart data={chartEvolucao}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="data" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} domain={["auto", "auto"]} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }} />
                  <Line type="monotone" name={nomesMetricas[metricaComparacao]} dataKey="valor" stroke="#2563eb" strokeWidth={4} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100 flex flex-col">
               <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 text-center">Neutralização (pH Inicial x Enxágue)</p>
                  <p className="text-[9px] font-bold text-slate-400 mb-4 text-center">Últimas 10 análises. O enxágue deve neutralizar o pH.</p>
               </div>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartComparacaoPh}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }} />
                  <Bar name="pH Pré-Limpeza" dataKey="phInicial" fill="#94a3b8" radius={[6, 6, 0, 0]} maxBarSize={40} />
                  <Bar name="pH Pós-Enxágue" dataKey="phEnxague" fill="#38bdf8" radius={[6, 6, 0, 0]} maxBarSize={40} />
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
                Histórico de Laudos (CIP)
              </h2>
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto bg-slate-50/50">
              <HistoricoRelatorios modulo="CLEANING_LOG" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
