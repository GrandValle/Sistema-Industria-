"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  RefreshCw,
  BarChart2,
  Table as TableIcon,
  Droplets,
  CheckCircle2,
  XCircle,
  Settings2,
  User,
  History,
  X,
  FileSpreadsheet,
  Loader2,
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
import { FileText } from "lucide-react";
import { gerarRelatorioPDF } from "@/utils/pdfGenerator";
import HistoricoRelatorios from "@/components/HistoricoRelatorios";
import { KpiCard } from "@/components/widgets/kpi";

interface EtaRoutineData {
  id: number;
  usuarioId: number;
  data: string;
  responsavel: string;
  turno: string;
  hora: string;
  phAguaBruta: number;
  cloroAguaClorada: number;
  limpezaFiltros: boolean;
  aberturaValvulas: boolean;
  barrilhaAguaL: number;
  barrilhaProdutoG: number;
  barrilhaFluxoPct: number;
  sulfatoAguaL: number;
  sulfatoProdutoG: number;
  sulfatoFluxoPct: number;
  cloroAguaL: number;
  cloroProdutoG: number;
  cloroFluxoPct: number;
}

export default function EtaRoutinePage() {
  const [dados, setDados] = useState<EtaRoutineData[]>([]);
  const [loading, setLoading] = useState(true);
  const { getUsername } = useUsers();

  const [busca, setBusca] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");

  const [viewMode, setViewMode] = useState<"tabela" | "graficos">("tabela");
  const [metricaComparacao, setMetricaComparacao] =
    useState<keyof EtaRoutineData>("phAguaBruta");
  const [isExporting, setIsExporting] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const carregarDados = async () => {
    try {
      setLoading(true);
      const res = await api.get("/eta-routine");
      setDados(res.data);
    } catch (err) {
      console.error("Erro ao buscar ETA Routine:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const filtrados = useMemo(() => {
    return dados.filter((item) => {
      const resp = item.responsavel || "";
      const turno = item.turno || "";
      const user = getUsername(item.usuarioId) || "";

      const matchTexto =
        resp.toLowerCase().includes(busca.toLowerCase()) ||
        turno.toLowerCase().includes(busca.toLowerCase()) ||
        user.toLowerCase().includes(busca.toLowerCase());

      let matchData = true;
      if (item.data) {
        const dataItem = new Date(item.data).getTime();
        if (dataInicio) {
          const inicio = new Date(`${dataInicio}T00:00:00`).getTime();
          if (dataItem < inicio) matchData = false;
        }
        if (dataFim) {
          const fim = new Date(`${dataFim}T23:59:59`).getTime();
          if (dataItem > fim) matchData = false;
        }
      }

      return matchTexto && matchData;
    });
  }, [busca, dataInicio, dataFim, dados, getUsername]);

  const mediaPh =
    filtrados.length > 0
      ? (
          filtrados.reduce((acc, i) => acc + (i.phAguaBruta || 0), 0) /
          filtrados.length
        ).toFixed(2)
      : "0";
  const mediaCloro =
    filtrados.length > 0
      ? (
          filtrados.reduce((acc, i) => acc + (i.cloroAguaClorada || 0), 0) /
          filtrados.length
        ).toFixed(2)
      : "0";

  const chartEvolucao = useMemo(() => {
    const ordenado = [...filtrados].sort(
      (a, b) => new Date(a.data).getTime() - new Date(b.data).getTime(),
    );
    return ordenado.map((item) => ({
      data: `${new Date(item.data).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" })} ${item.hora}`,
      turno: item.turno,
      valor: item[metricaComparacao as keyof EtaRoutineData],
    }));
  }, [filtrados, metricaComparacao]);

  const chartComparacaoTurno = useMemo(() => {
    const agrupado: Record<string, any> = {};
    filtrados.forEach((item) => {
      const turno = item.turno || "Indefinido";
      if (!agrupado[turno]) agrupado[turno] = { turno, count: 0, soma: 0 };
      const valor = item[metricaComparacao as keyof EtaRoutineData] as number;
      agrupado[turno].soma += valor || 0;
      agrupado[turno].count += 1;
    });
    return Object.values(agrupado).map((grupo) => ({
      turno: grupo.turno,
      media: Number((grupo.soma / grupo.count).toFixed(2)),
    }));
  }, [filtrados, metricaComparacao]);

  const nomesMetricas: Record<string, string> = {
    phAguaBruta: "pH (Água Bruta)",
    cloroAguaClorada: "Cloro Livre (mg/L)",
    barrilhaProdutoG: "Barrilha (g)",
    sulfatoProdutoG: "Sulfato (g)",
    cloroProdutoG: "Cloro Químico (g)",
  };

  const handleExportPDF = async (destino: "INDUSTRIA" | "CASA_DO_MEL") => {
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
        "Data / Hora",
        "Operação / Turno",
        "Físico-Química\n(pH / Cloro)",
        "Checklist\n(Filtros / Válvulas)",
        "Barrilha\n(L / g / %)",
        "Sulfato\n(L / g / %)",
        "Cloro\n(L / g / %)",
      ];

      const linhas = filtrados.map((item: any) => {
        const dataFormatada = item.data
          ? new Date(item.data).toLocaleDateString("pt-BR", { timeZone: "UTC" })
          : "-";

        return [
          `${dataFormatada}\n${item.hora || "00:00"}`,

          `${item.turno || "N/A"}\nResp: ${item.responsavel || "-"}`,

          `pH: ${Number(item.phAguaBruta).toFixed(2)}\nCl: ${Number(item.cloroAguaClorada).toFixed(2)} ppm`,

          `Filtros: ${item.limpezaFiltros ? "LIMPOS" : "PENDENTE"}\nVálvulas: ${item.aberturaValvulas ? "OK" : "PENDENTE"}`,

          `${item.barrilhaAguaL || 0}L\n${item.barrilhaProdutoG || 0}g\n${item.barrilhaFluxoPct || 0}%`,

          `${item.sulfatoAguaL || 0}L\n${item.sulfatoProdutoG || 0}g\n${item.sulfatoFluxoPct || 0}%`,

          `${item.cloroAguaL || 0}L\n${item.cloroProdutoG || 0}g\n${item.cloroFluxoPct || 0}%`,
        ];
      });

      const assinatura = destino === "CASA_DO_MEL" ? "VLADMIR" : "NILSON";
      const nomeDestino =
        destino === "CASA_DO_MEL" ? "Casa do Mel" : "Indústria";

      const pdfBlob = await gerarRelatorioPDF({
        titulo: `Diário de Operação da ETA - ${nomeDestino}`,
        subtitulo: `Controle de tratamento de água e dosagem de insumos (${linhas.length} registros)`,
        colunas,
        linhas,
        assinatura,
        orientacao: "landscape",
      });

      const base64data = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(pdfBlob as Blob);
        reader.onloadend = () => resolve(reader.result as string);
      });

      await api.post("/reports", {
        modulo: "ETA_ROUTINE",
        destino: destino,
        arquivoBase64: base64data,
        usuarioId: usuarioLogado.id,
        extensao: "pdf",
      });

      alert(`✅ Relatório da ETA (${nomeDestino}) salvo no histórico!`);
    } catch (error) {
      console.error("Erro PDF ETA:", error);
      alert("Erro ao gerar laudo operacional.");
    } finally {
      setIsExporting(false);
      setIsModalOpen(false);
    }
  };

  const handleExportExcel = async (destino: "INDUSTRIA" | "CASA_DO_MEL") => {
    setIsExporting(true);
    try {
      const { utils, write } = await import("xlsx");
      const nomeDestino =
        destino === "CASA_DO_MEL" ? "Casa do Mel" : "Indústria";

      const dadosExcel = filtrados.map((item: any) => ({
        Data: item.data
          ? new Date(item.data).toLocaleDateString("pt-BR", { timeZone: "UTC" })
          : "-",
        Hora: item.hora || "00:00",
        Turno: item.turno || "-",
        Responsavel: item.responsavel || "-",
        pH_Agua_Bruta: item.phAguaBruta,
        Cloro_ppm: item.cloroAguaClorada,
        Limpeza_Filtros: item.limpezaFiltros ? "Sim" : "Não",
        Abertura_Valvulas: item.aberturaValvulas ? "Sim" : "Não",
        Barrilha_H2O_L: item.barrilhaAguaL,
        Barrilha_Produto_g: item.barrilhaProdutoG,
        Barrilha_Fluxo_Pct: item.barrilhaFluxoPct,
        Sulfato_H2O_L: item.sulfatoAguaL,
        Sulfato_Produto_g: item.sulfatoProdutoG,
        Sulfato_Fluxo_Pct: item.sulfatoFluxoPct,
        Cloro_H2O_L: item.cloroAguaL,
        Cloro_Produto_g: item.cloroProdutoG,
        Cloro_Fluxo_Pct: item.cloroFluxoPct,
      }));

      const ws = utils.json_to_sheet(dadosExcel);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "Rotina_ETA");

      const excelBuffer = write(wb, { bookType: "xlsx", type: "array" });
      const base64data = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${Buffer.from(excelBuffer).toString("base64")}`;

      await api.post("/reports", {
        modulo: "ETA_ROUTINE",
        destino: destino,
        arquivoBase64: base64data,
        usuarioId: 2,
        extensao: "xlsx",
      });

      alert(`✅ Planilha da ETA (${nomeDestino}) salva no histórico!`);
    } catch (error) {
      console.error("Erro Excel ETA:", error);
      alert("Erro ao gerar Excel.");
    } finally {
      setIsExporting(false);
      setIsModalOpen(false);
    }
  };

  const exportGroups = [
    {
      label: "Exportar como PDF",
      icon: <FileText className="text-rose-500" size={20} />,
      options: [
        {
          id: "INDUSTRIA",
          title: "Indústria",
          sub: "Assinado por Nilson (Gerente QA)",
          color: "hover:border-cyan-500 hover:bg-cyan-50",
          text: "group-hover:text-cyan-700",
          check: "group-hover:text-cyan-500",
          action: () => handleExportPDF("INDUSTRIA"),
        },
        {
          id: "CASA_DO_MEL",
          title: "Casa do Mel",
          sub: "Assinado por Vladmir",
          color: "hover:border-amber-500 hover:bg-amber-50",
          text: "group-hover:text-amber-700",
          check: "group-hover:text-amber-500",
          action: () => handleExportPDF("CASA_DO_MEL"),
        },
      ],
    },
    {
      label: "Exportar como Excel (Planilha)",
      icon: <FileSpreadsheet className="text-emerald-500" size={20} />,
      options: [
        {
          id: "INDUSTRIA",
          title: "Indústria",
          sub: "Dados tabulares detalhados",
          color: "hover:border-cyan-500 hover:bg-cyan-50",
          text: "group-hover:text-cyan-700",
          check: "group-hover:text-cyan-500",
          action: () => handleExportExcel("INDUSTRIA"),
        },
        {
          id: "CASA_DO_MEL",
          title: "Casa do Mel",
          sub: "Dados tabulares detalhados",
          color: "hover:border-amber-500 hover:bg-amber-50",
          text: "group-hover:text-amber-700",
          check: "group-hover:text-amber-500",
          action: () => handleExportExcel("CASA_DO_MEL"),
        },
      ],
    },
  ];

  

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10 text-slate-800">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard/gallery-two"
            className="p-2 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft size={20} className="text-slate-600" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tighter flex items-center gap-2 md:gap-3">
              <div className="p-1.5 md:p-2 bg-cyan-600 rounded-lg text-white shadow-sm shrink-0">
                <Droplets size={20} className="md:w-6 md:h-6" />
              </div>
              <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                <span>ROTINA</span>
                <span className="text-cyan-600">ETA</span>
              </div>
            </h1>
            <p className="text-slate-500 text-[10px] md:text-xs font-bold uppercase tracking-widest mt-1">
              Controle de dosagem e qualidade
            </p>
          </div>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <button
            onClick={() => setIsHistoryModalOpen(true)}
            className="flex-1 md:flex-none flex justify-center items-center gap-2 px-4 py-3 md:py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition shadow-sm text-sm"
          >
            <History size={16} className="text-cyan-500" /> 
            <span className="md:inline">Histórico PDF</span>
          </button>
          <button
            onClick={carregarDados}
            className="flex-1 md:flex-none flex justify-center items-center gap-2 px-4 py-3 md:py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition shadow-sm text-sm"
          >
            <RefreshCw size={16} className={loading ? "animate-spin text-cyan-500" : "text-cyan-500"} />
            <span className="md:inline">Atualizar</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <KpiCard
          title="Análises Realizadas"
          value={filtrados.length.toString()}
          icon={<span className="text-slate-600 flex"><Database /></span>}
        />
        <KpiCard
          title="Média pH"
          value={mediaPh.toString()}
          icon={<span className="text-cyan-500 flex"><Droplets /></span>}
        />
        <KpiCard
          title="Média Cloro (Livre)"
          value={`${mediaCloro} mg/L`}
          icon={<span className="text-teal-500 flex"><Droplets /></span>}
        />
        <div className="bg-cyan-50 p-4 rounded-2xl border border-cyan-100 shadow-sm flex flex-col justify-between h-full">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-black text-cyan-600 uppercase tracking-widest">
              Status ETA
            </span>
            <div className="p-2 bg-white rounded-lg shadow-sm">
              <Droplets className="text-cyan-500" size={16} />
            </div>
          </div>
          <p className="text-lg font-black text-cyan-900 truncate tracking-tight">Monitoramento Ativo</p>
        </div>
      </div>

      {/* FILTROS E CONTROLES */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center">
        
        {/* Toggles de View */}
        <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100 overflow-x-auto w-full xl:w-auto shrink-0">
          <button
            onClick={() => setViewMode("tabela")}
            className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
              viewMode === "tabela" ? "bg-white text-cyan-700 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <TableIcon size={14} /> Diário de Bordo
          </button>
          <button
            onClick={() => setViewMode("graficos")}
            className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
              viewMode === "graficos" ? "bg-white text-cyan-700 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <BarChart2 size={14} /> Análise Físico-Química
          </button>
        </div>

        {/* Busca, Datas e Exportação */}
        <div className="flex flex-col md:flex-row gap-3 w-full xl:w-auto">
          {viewMode !== "graficos" && (
            <div className="flex  items-center gap-2 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 w-full md:w-auto justify-between">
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
              placeholder="Responsável, turno..."
              className="w-full pl-12 pr-4 py-3 md:py-2 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-cyan-500 outline-none text-slate-700 font-bold text-sm h-full transition-all"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          {viewMode !== "graficos" && (
            <button
              onClick={() => setIsModalOpen(true)}
              disabled={isExporting}
              className="flex items-center justify-center gap-2 px-6 py-3 md:py-2 bg-cyan-600 text-white text-xs uppercase font-black tracking-wider rounded-xl hover:bg-cyan-700 transition-all shadow-sm active:scale-95 disabled:opacity-70 shrink-0"
            >
              <FileText size={16} /> {isExporting ? "Gerando..." : "Exportar PDF"}
            </button>
          )}
        </div>
      </div>

      {/* ÁREA DE RESULTADOS */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <RefreshCw className="animate-spin text-cyan-500" size={40} />
          <p className="text-sm font-bold uppercase tracking-widest">Sincronizando Dados...</p>
        </div>
      ) : viewMode === "tabela" ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          
          {/* TABELA DESKTOP */}
          <div className="hidden md:block overflow-x-auto w-full">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-900 border-b border-slate-800">
                <tr className="text-[10px] uppercase font-black text-slate-400 tracking-widest whitespace-nowrap">
                  <th className="px-6 py-4">Data / Hora</th>
                  <th className="px-6 py-4">Responsável</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-cyan-400">pH Bruta</th>
                  <th className="px-6 py-4 text-teal-400">Cloro Clorada</th>
                  <th className="px-6 py-4 border-l border-slate-800">Checklist Operacional</th>
                  <th className="px-6 py-4 border-l border-slate-800">Barrilha <span className="text-[9px] opacity-70">(H2O / Qtd / Fluxo)</span></th>
                  <th className="px-6 py-4">Sulfato <span className="text-[9px] opacity-70">(H2O / Qtd / Fluxo)</span></th>
                  <th className="px-6 py-4">Cloro <span className="text-[9px] opacity-70">(H2O / Qtd / Fluxo)</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtrados.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest">
                      Nenhum registro encontrado.
                    </td>
                  </tr>
                ) : (
                  filtrados.map((item) => (
                    <tr key={item.id} className="hover:bg-cyan-50/50 transition-colors whitespace-nowrap">
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-black text-slate-800 text-xs uppercase">
                            {new Date(item.data).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                          </span>
                          <span className="text-[10px] text-slate-500 font-bold tracking-widest uppercase mt-0.5">
                            ⏱ {item.hora} - {item.turno}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-800 text-xs uppercase">
                            {item.responsavel}
                          </span>
                          <span className="text-[9px] text-slate-400 font-black uppercase flex items-center gap-1 mt-0.5">
                            <User size={10} /> {getUsername(item.usuarioId)}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 border-l border-slate-100 font-black text-cyan-600 text-sm">
                        {item.phAguaBruta}
                      </td>
                      <td className="px-6 py-4 font-black text-teal-600 text-sm">
                        {item.cloroAguaClorada}
                      </td>

                      <td className="px-6 py-4 border-l border-slate-100">
                        <div className="flex flex-col gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                          <span className="flex items-center gap-1.5">
                            {item.limpezaFiltros ? <CheckCircle2 size={14} className="text-emerald-500" /> : <XCircle size={14} className="text-rose-500" />}
                            Limpeza Filtros
                          </span>
                          <span className="flex items-center gap-1.5">
                            {item.aberturaValvulas ? <CheckCircle2 size={14} className="text-emerald-500" /> : <XCircle size={14} className="text-rose-500" />}
                            Abertura Válvulas
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 border-l border-slate-100 text-slate-600">
                        <span className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] font-bold">
                          {item.barrilhaAguaL}L | <strong className="text-cyan-700">{item.barrilhaProdutoG}g</strong> | {item.barrilhaFluxoPct}%
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        <span className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] font-bold">
                          {item.sulfatoAguaL}L | <strong className="text-cyan-700">{item.sulfatoProdutoG}g</strong> | {item.sulfatoFluxoPct}%
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        <span className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] font-bold">
                          {item.cloroAguaL}L | <strong className="text-teal-600">{item.cloroProdutoG}g</strong> | {item.cloroFluxoPct}%
                        </span>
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
                  Nenhum registro encontrado.
               </div>
            ) : (
                filtrados.map((item) => (
                  <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
                     
                     <div className="flex justify-between items-start border-b border-slate-50 pb-3">
                        <div>
                           <p className="font-black text-slate-800 text-sm uppercase">{item.responsavel}</p>
                           <p className="text-[10px] font-bold text-slate-400 uppercase mt-1 flex items-center gap-1">
                              <User size={10} /> {getUsername(item.usuarioId)}
                           </p>
                        </div>
                        <div className="text-right shrink-0">
                           <span className="block text-[10px] font-black bg-slate-100 text-slate-600 px-2 py-1 rounded border border-slate-200 uppercase">
                              {new Date(item.data).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                           </span>
                           <span className="block text-[9px] font-bold text-slate-400 mt-1 uppercase">
                              ⏱ {item.hora} - {item.turno}
                           </span>
                        </div>
                     </div>

                     <div className="grid grid-cols-2 gap-2">
                        <div className="bg-cyan-50/50 p-2 rounded-lg border border-cyan-100 flex justify-between items-center">
                           <span className="text-[9px] font-black text-cyan-700 uppercase">pH Bruta</span>
                           <span className="font-black text-cyan-600 text-sm">{item.phAguaBruta}</span>
                        </div>
                        <div className="bg-teal-50/50 p-2 rounded-lg border border-teal-100 flex justify-between items-center">
                           <span className="text-[9px] font-black text-teal-700 uppercase">Cloro</span>
                           <span className="font-black text-teal-600 text-sm">{item.cloroAguaClorada}</span>
                        </div>
                     </div>

                     <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2">Checklist</p>
                        <div className="grid grid-cols-2 gap-2 text-[9px] font-bold uppercase tracking-wider text-slate-600">
                           <span className="flex items-center gap-1.5">
                              {item.limpezaFiltros ? <CheckCircle2 size={14} className="text-emerald-500" /> : <XCircle size={14} className="text-rose-500" />}
                              Filtros
                           </span>
                           <span className="flex items-center gap-1.5">
                              {item.aberturaValvulas ? <CheckCircle2 size={14} className="text-emerald-500" /> : <XCircle size={14} className="text-rose-500" />}
                              Válvulas
                           </span>
                        </div>
                     </div>

                     <div className="space-y-1.5 pt-1">
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Dosagens <span className="opacity-70">(H2O | Prod | Fluxo)</span></p>
                        
                        <div className="flex items-center justify-between text-[10px] font-mono border-b border-slate-50 pb-1">
                           <span className="font-bold text-slate-500 uppercase font-sans text-[9px]">Barrilha</span>
                           <span className="text-slate-600 bg-slate-50 px-2 py-0.5 rounded">
                              {item.barrilhaAguaL}L | <strong className="text-cyan-700">{item.barrilhaProdutoG}g</strong> | {item.barrilhaFluxoPct}%
                           </span>
                        </div>
                        
                        <div className="flex items-center justify-between text-[10px] font-mono border-b border-slate-50 pb-1">
                           <span className="font-bold text-slate-500 uppercase font-sans text-[9px]">Sulfato</span>
                           <span className="text-slate-600 bg-slate-50 px-2 py-0.5 rounded">
                              {item.sulfatoAguaL}L | <strong className="text-cyan-700">{item.sulfatoProdutoG}g</strong> | {item.sulfatoFluxoPct}%
                           </span>
                        </div>

                        <div className="flex items-center justify-between text-[10px] font-mono">
                           <span className="font-bold text-slate-500 uppercase font-sans text-[9px]">Cloro</span>
                           <span className="text-slate-600 bg-slate-50 px-2 py-0.5 rounded">
                              {item.cloroAguaL}L | <strong className="text-teal-600">{item.cloroProdutoG}g</strong> | {item.cloroFluxoPct}%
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
            <div className="p-3 bg-cyan-50 rounded-xl">
              <Settings2 className="text-cyan-600" size={24} />
            </div>
            <div className="w-full md:w-auto">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                Métrica Analítica
              </label>
              <select
                className="w-full md:w-64 bg-slate-50 border-none outline-none text-slate-800 font-bold rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-cyan-500 cursor-pointer"
                value={metricaComparacao}
                onChange={(e) => setMetricaComparacao(e.target.value as keyof EtaRoutineData)}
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
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 text-center">Evolução de Controle (ETA)</p>
              <ResponsiveContainer width="100%" height="90%">
                <LineChart data={chartEvolucao}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="data" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} domain={["auto", "auto"]} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }} />
                  <Line type="monotone" name={nomesMetricas[metricaComparacao]} dataKey="valor" stroke="#06b6d4" strokeWidth={4} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100">
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 text-center">Média Operacional por Turno</p>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={chartComparacaoTurno}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="turno" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }} />
                  <Bar name={`Média de ${nomesMetricas[metricaComparacao]}`} dataKey="media" fill="#0ea5e9" radius={[6, 6, 0, 0]} maxBarSize={60} />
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
                <div className="p-2 bg-cyan-100 text-cyan-600 rounded-lg">
                  <History size={20} />
                </div>
                Arquivo de Laudos
              </h2>
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto bg-slate-50/50">
              <HistoricoRelatorios modulo="ETA_ROUTINE" />
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE EXPORTAÇÃO */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white p-6 rounded-3xl shadow-2xl max-w-md w-full border border-slate-100 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center gap-3 mb-2">
              <div className="bg-cyan-100 p-2 rounded-xl text-cyan-600 shadow-sm">
                <FileText size={20} />
              </div>
              <h2 className="text-xl font-black text-slate-800">
                Exportar Laudo ETA
              </h2>
            </div>

            <p className="text-xs font-bold text-slate-500 mb-6 uppercase tracking-wider">
              Selecione o destino do relatório para emitir a assinatura correta no rodapé.
            </p>

            <div className="space-y-6">
              {exportGroups.map((group, idx) => (
                <div key={idx} className="space-y-3">
                  {/* Cabeçalho do Grupo */}
                  <div className="flex items-center gap-2 px-1">
                    <span className="text-slate-400">{group.icon}</span>
                    <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      {group.label}
                    </h3>
                  </div>

                  {/* Grid de Botões */}
                  <div className="grid grid-cols-1 gap-3">
                    {group.options.map((opt) => (
                      <button
                        key={opt.id}
                        onClick={opt.action}
                        disabled={isExporting}
                        className={`flex items-center justify-between p-4 rounded-xl border-2 border-slate-100 transition-all text-left group bg-white shadow-sm hover:border-cyan-500 hover:bg-cyan-50 disabled:opacity-50`}
                      >
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-800 group-hover:text-cyan-700 transition-colors">
                            Destino: {opt.title}
                          </span>
                          <span className="text-[10px] uppercase font-bold text-slate-400 mt-1 tracking-tight">
                            {opt.sub}
                          </span>
                        </div>

                        {isExporting ? (
                          <RefreshCw className="animate-spin text-cyan-500" size={20} />
                        ) : (
                          <CheckCircle2 className="text-slate-200 group-hover:text-cyan-500 transition-colors" size={24} />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-6 py-3 text-xs font-black uppercase tracking-widest text-slate-500 hover:bg-slate-100 rounded-xl transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
