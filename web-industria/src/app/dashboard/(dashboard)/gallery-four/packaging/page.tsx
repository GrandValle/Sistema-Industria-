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
  Clock,
  Activity,
  ChevronDown,
  ChevronUp,
  Settings2,
  FileText,
  User,
  Gauge,
  History,
  X,
  AlertTriangle,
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

interface RegistroMonitoramento {
  id: number;
  monitoramentoId: number;
  horario: string;
  observacao: string;
  pastPressao: number;
  pastTempAgua: number;
  pastTempSuco: number;
  lavTemp: number;
  envaseBombaHz: number;
  envaseTempAtual: number;
  envaseTempGarrafa: number;
  tampVazao: number;
  tampPerda: number;
}

interface PackagingData {
  id: number;
  usuarioId: number;
  data: string;
  lote: string;
  modeloGarrafa: string;
  jornadaInicio: string;
  jornadaFim: string;
  jornadaAlmocoInicio: string;
  jornadaAlmocoFim: string;
  assinaturaOperador: string;
  registros: RegistroMonitoramento[];
}

export default function PackagingPage() {
  const [dados, setDados] = useState<PackagingData[]>([]);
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
      const res = await api.get("/packaging");
      setDados(res.data);
    } catch (err) {
      console.error("Erro ao buscar Monitoramento de Embalagem:", err);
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
      const lote = item.lote || "";
      const modelo = item.modeloGarrafa || "";
      const operador = item.assinaturaOperador || "";
      const user = getUsername(item.usuarioId) || "";

      const temObs = item.registros?.some((r) =>
        r.observacao?.toLowerCase().includes(busca.toLowerCase()),
      );

      const matchTexto =
        lote.toLowerCase().includes(busca.toLowerCase()) ||
        modelo.toLowerCase().includes(busca.toLowerCase()) ||
        operador.toLowerCase().includes(busca.toLowerCase()) ||
        user.toLowerCase().includes(busca.toLowerCase()) ||
        temObs;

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

  const totalLotes = filtrados.length;

  const tempMediaEnvase = useMemo(() => {
    let soma = 0,
      count = 0;
    filtrados.forEach((item) => {
      item.registros?.forEach((r) => {
        if (r.envaseTempAtual > 0) {
          soma += r.envaseTempAtual;
          count++;
        }
      });
    });
    return count > 0 ? (soma / count).toFixed(1) : "0";
  }, [filtrados]);

  const perdasTampadora = filtrados.reduce((acc, item) => {
    return (
      acc +
      (item.registros?.reduce((sum, r) => sum + (r.tampPerda || 0), 0) || 0)
    );
  }, 0);

  const chartMaquina = useMemo(() => {
    const flatList: any[] = [];
    filtrados.slice(0, 10).forEach((item) => {
      item.registros?.forEach((reg) => {
        flatList.push({
          label: `${item.lote} (${reg.horario})`,
          "Velocidade Bomba (Hz)": reg.envaseBombaHz,
          "Temp. Envase (°C)": reg.envaseTempAtual,
        });
      });
    });
    return flatList;
  }, [filtrados]);

  const chartPerdas = useMemo(() => {
    return filtrados.slice(0, 15).map((item) => {
      const perdasLote =
        item.registros?.reduce((sum, r) => sum + (r.tampPerda || 0), 0) || 0;
      return {
        lote: item.lote,
        "Perdas Tampadora": perdasLote,
      };
    });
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
        "Lote / Identificação",
        "Jornada Operacional\n(Início - Fim / Pausa)",
        "Telemetria: Pasteurizador\n(Hora | P | TA | TS)",
        "Telemetria: Envase\n(Hz | T.Env | T.Gf)",
        "Perdas na Tampadora",
        "Responsável",
      ];

      const linhas = filtrados.map((item) => {
        const dataFmt = new Date(item.data).toLocaleDateString("pt-BR", {
          timeZone: "UTC",
        });

        const pastTxt =
          item.registros?.length > 0
            ? item.registros
                .map(
                  (r: any) =>
                    `• [${r.horario}] P:${r.pastPressao}b | TA:${r.pastTempAgua}°C | TS:${r.pastTempSuco}°C`,
                )
                .join("\n")
            : "Sem registros.";

        const envaseTxt =
          item.registros?.length > 0
            ? item.registros
                .map(
                  (r: any) =>
                    `• [${r.horario}] ${r.envaseBombaHz}Hz | E:${r.envaseTempAtual}°C | G:${r.envaseTempGarrafa}°C`,
                )
                .join("\n")
            : "Sem registros.";

        const perdasTotal =
          item.registros?.reduce(
            (sum: number, r: any) => sum + (r.tampPerda || 0),
            0,
          ) || 0;

        return [
          `Lote: ${item.lote}\nData: ${dataFmt}\nMod: ${item.modeloGarrafa}`,

          `Início: ${item.jornadaInicio}\nFim: ${item.jornadaFim}\nPausa: ${item.jornadaAlmocoInicio}-${item.jornadaAlmocoFim}`,

          pastTxt,

          envaseTxt,

          `${perdasTotal} unidades`,

          item.assinaturaOperador || "Não assinado",
        ];
      });

      const pdfBlob = await gerarRelatorioPDF({
        titulo: "Laudo de Monitoramento Contínuo (Packaging)",
        subtitulo: `Relatório Técnico de Telemetria e Eficiência de Máquinas - Unidade Indústria (${linhas.length} lotes)`,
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
        modulo: "PACKAGING_CONTROL",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: usuarioLogado.id,
        extensao: "pdf",
      });

      alert("✅ Relatório de Monitoramento salvo no histórico!");
    } catch (error) {
      console.error("Erro PDF Packaging:", error);
      alert("Falha ao gerar laudo de telemetria.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const { utils, write } = await import("xlsx");

      const dadosExcel = filtrados.map((item) => {
        const qtdLeituras = item.registros?.length || 0;
        const totalPerdas =
          item.registros?.reduce(
            (sum: number, r: any) => sum + (r.tampPerda || 0),
            0,
          ) || 0;

        const avgPressao =
          qtdLeituras > 0
            ? (
                item.registros.reduce(
                  (sum: number, r: any) => sum + r.pastPressao,
                  0,
                ) / qtdLeituras
              ).toFixed(2)
            : 0;
        const avgTempSuco =
          qtdLeituras > 0
            ? (
                item.registros.reduce(
                  (sum: number, r: any) => sum + r.pastTempSuco,
                  0,
                ) / qtdLeituras
              ).toFixed(2)
            : 0;
        const avgEnvaseTemp =
          qtdLeituras > 0
            ? (
                item.registros.reduce(
                  (sum: number, r: any) => sum + r.envaseTempAtual,
                  0,
                ) / qtdLeituras
              ).toFixed(2)
            : 0;

        return {
          Data: new Date(item.data).toLocaleDateString("pt-BR", {
            timeZone: "UTC",
          }),
          Lote: item.lote,
          Modelo_Garrafa: item.modeloGarrafa,
          Jornada_Inicio: item.jornadaInicio,
          Jornada_Fim: item.jornadaFim,
          Pausa_Almoco: `${item.jornadaAlmocoInicio} - ${item.jornadaAlmocoFim}`,
          Qtd_Leituras_Telemetria: qtdLeituras,
          Media_Pressao_Past_bar: avgPressao,
          Media_Temp_Suco_Past_C: avgTempSuco,
          Media_Temp_Envase_C: avgEnvaseTemp,
          Total_Perdas_Tampadora: totalPerdas,
          Operador: item.assinaturaOperador || "N/A",
          Data_Sincronizacao: new Date(item.data).toLocaleString("pt-BR"),
        };
      });

      const ws = utils.json_to_sheet(dadosExcel);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "Telemetria_Packaging");

      const excelBuffer = write(wb, { bookType: "xlsx", type: "array" });
      const base64data = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${Buffer.from(excelBuffer).toString("base64")}`;

      await api.post("/reports", {
        modulo: "PACKAGING_CONTROL",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: 2,
        extensao: "xlsx",
      });

      alert("✅ Planilha de Telemetria (Excel) salva no histórico!");
    } catch (error) {
      console.error("Erro Excel Packaging:", error);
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
                <Settings2 size={20} className="md:w-6 md:h-6" />
              </div>
              <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                <span>MONITORAMENTO</span>
                <span className="text-orange-600">PACKAGING</span>
              </div>
            </h1>
            <p className="text-slate-500 text-[10px] md:text-xs font-bold uppercase tracking-widest mt-1">
              Controle de pasteurização e parâmetros de máquina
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
          title="Jornadas/Lotes"
          value={totalLotes.toString()}
          icon={<span className="text-slate-600 flex"><Factory /></span>}
        />
        <KpiCard
          title="Temp. Média Envase"
          value={`${tempMediaEnvase} °C`}
          icon={<span className="text-orange-500 flex"><Thermometer /></span>}
        />
        <KpiCard
          title="Perdas na Tampadora"
          value={`${perdasTampadora} un.`}
          icon={<span className="text-rose-500 flex"><AlertTriangle /></span>}
        />
        <div className="bg-orange-50 p-4 rounded-2xl border border-orange-100 shadow-sm flex flex-col justify-between h-full">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-black text-orange-700 uppercase tracking-widest">
              Status Linha
            </span>
            <div className="p-2 bg-white rounded-lg shadow-sm">
              <Activity className="text-orange-500" size={16} />
            </div>
          </div>
          <p className="text-lg font-black text-orange-900 truncate tracking-tight">Operando</p>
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
            <TableIcon size={14} /> Diário de Operação
          </button>
          <button
            onClick={() => setViewMode("graficos")}
            className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
              viewMode === "graficos" ? "bg-white text-orange-700 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <BarChart2 size={14} /> Telemetria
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
              placeholder="Lote, Modelo, Operador..."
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
                  <th className="px-4 py-4 w-10"></th>
                  <th className="px-6 py-4">Data / Lote</th>
                  <th className="px-6 py-4 border-l border-slate-800">Modelo da Embalagem</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-orange-400">Turno Operacional (HH:MM)</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-blue-400">Apontamentos Realizados</th>
                  <th className="px-6 py-4 border-l border-slate-800">Assinatura Digital</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtrados.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest">
                      Nenhum monitoramento encontrado.
                    </td>
                  </tr>
                ) : (
                  filtrados.map((item) => {
                    const isExpanded = linhasExpandidas.includes(item.id);
                    const totalApontamentos = item.registros?.length || 0;

                    return (
                      <React.Fragment key={item.id}>
                        {/* --- LINHA PRINCIPAL --- */}
                        <tr
                          className={`hover:bg-orange-50/50 whitespace-nowrap transition-colors cursor-pointer ${isExpanded ? "bg-orange-50/30" : ""}`}
                          onClick={() => toggleRow(item.id)}
                        >
                          <td className="px-4 py-4">
                            <button className="text-slate-400 hover:text-orange-600 transition-colors focus:outline-none ml-2">
                              {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                            </button>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-black text-orange-600 text-sm uppercase">
                                Lote {item.lote}
                              </span>
                              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">
                                {new Date(item.data).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 border-l border-slate-100">
                            <div className="flex items-center gap-2">
                              <Factory size={16} className="text-slate-400" />
                              <span className="font-bold text-slate-700 text-xs uppercase">
                                {item.modeloGarrafa}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 border-l border-slate-100">
                            <div className="flex flex-col gap-1.5">
                              <span className="font-black text-slate-800 bg-slate-100 px-2 py-1 rounded w-fit flex items-center gap-1.5 text-xs">
                                <Clock size={14} className="text-orange-500" /> {item.jornadaInicio} às {item.jornadaFim}
                              </span>
                              <span className="text-[10px] text-slate-500 font-bold tracking-widest uppercase">
                                Pausa: {item.jornadaAlmocoInicio} - {item.jornadaAlmocoFim}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 border-l border-slate-100">
                            <div className="flex items-center gap-2">
                              <Activity size={16} className="text-blue-500" />
                              <span className="font-black text-blue-600 text-sm uppercase tracking-wider">
                                {totalApontamentos} <span className="font-bold text-[10px] text-slate-400">Leituras</span>
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 border-l border-slate-100">
                            <div className="flex flex-col gap-1">
                              <span className="font-bold text-slate-700 text-xs uppercase">
                                {item.assinaturaOperador}
                              </span>
                              <span className="text-[10px] text-slate-400 flex items-center gap-1 uppercase font-bold tracking-widest">
                                <User size={10} /> {getUsername(item.usuarioId)}
                              </span>
                            </div>
                          </td>
                        </tr>

                        {/* --- PAINEL EXPANDIDO (Sub-tabela de Horários) --- */}
                        {isExpanded && (
                          <tr className="bg-slate-50 border-b border-slate-200">
                            <td colSpan={6} className="p-4 shadow-inner">
                              <h4 className="text-[12px] font-black text-orange-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                                <Settings2 size={16} /> Telemetria de Produção (Hora em Hora)
                              </h4>
                              <div className="overflow-x-auto bg-white rounded-xl border border-slate-200 shadow-sm">
                                <table className="min-w-full divide-y divide-slate-200">
                                  <thead className="bg-orange-50/50">
                                    <tr className="text-left text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                      <th className="px-4 py-3 text-orange-700">Horário</th>
                                      <th className="px-4 py-3 border-l border-slate-200">Pasteurizador <span className="opacity-70">(Bar/Água/Suco)</span></th>
                                      <th className="px-4 py-3 border-l border-slate-200">Lavadora <span className="opacity-70">(Temp)</span></th>
                                      <th className="px-4 py-3 border-l border-slate-200">Envase <span className="opacity-70">(Hz/T.Atual/T.Gf)</span></th>
                                      <th className="px-4 py-3 border-l border-slate-200">Tampadora <span className="opacity-70">(Vazão/Perda)</span></th>
                                      <th className="px-4 py-3 border-l border-slate-200">Observação</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 text-[11px]">
                                    {item.registros && item.registros.length > 0 ? (
                                      item.registros.map((reg, idx) => (
                                        <tr key={idx} className="hover:bg-slate-50 transition-colors">
                                          <td className="px-4 py-3 font-black text-orange-600 bg-orange-50/20">
                                            {reg.horario}
                                          </td>
                                          <td className="px-4 py-3 border-l border-slate-100">
                                            <div className="flex gap-2">
                                              <span className="bg-slate-100 px-2 py-1 rounded-lg border border-slate-200" title="Pressão">
                                                P: <strong className="text-slate-800">{reg.pastPressao}</strong> bar
                                              </span>
                                              <span className="bg-blue-50 px-2 py-1 rounded-lg border border-blue-100 text-blue-700" title="Temp Água">
                                                A: <strong>{reg.pastTempAgua}</strong>°C
                                              </span>
                                              <span className="bg-amber-50 px-2 py-1 rounded-lg border border-amber-100 text-amber-700" title="Temp Suco">
                                                S: <strong>{reg.pastTempSuco}</strong>°C
                                              </span>
                                            </div>
                                          </td>
                                          <td className="px-4 py-3 border-l border-slate-100">
                                            <span className="bg-sky-50 px-2 py-1 rounded-lg border border-sky-100 text-sky-700 font-bold">
                                              {reg.lavTemp}°C
                                            </span>
                                          </td>
                                          <td className="px-4 py-3 border-l border-slate-100">
                                            <div className="flex gap-2">
                                              <span className="bg-slate-100 px-2 py-1 rounded-lg border border-slate-200 flex items-center gap-1" title="Bomba Hz">
                                                <Gauge size={12} className="text-slate-500" /> <strong>{reg.envaseBombaHz}</strong> Hz
                                              </span>
                                              <span className="bg-rose-50 px-2 py-1 rounded-lg border border-rose-100 text-rose-700" title="Temp Atual">
                                                T: <strong>{reg.envaseTempAtual}</strong>°C
                                              </span>
                                              <span className="bg-purple-50 px-2 py-1 rounded-lg border border-purple-100 text-purple-700" title="Temp Garrafa">
                                                Gf: <strong>{reg.envaseTempGarrafa}</strong>°C
                                              </span>
                                            </div>
                                          </td>
                                          <td className="px-4 py-3 border-l border-slate-100">
                                            <div className="flex gap-2 items-center">
                                              <span className="text-emerald-600 font-bold bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-100">
                                                V: {reg.tampVazao}
                                              </span>
                                              <span className={`font-bold px-2 py-1 rounded-lg border ${reg.tampPerda > 0 ? "bg-rose-50 text-rose-600 border-rose-100" : "bg-slate-50 text-slate-400 border-slate-100"}`}>
                                                Perdas: {reg.tampPerda}
                                              </span>
                                            </div>
                                          </td>
                                          <td className="px-4 py-3 border-l border-slate-100 max-w-37.5 truncate" title={reg.observacao}>
                                            {reg.observacao ? (
                                              <span className="italic text-slate-500">{reg.observacao}</span>
                                            ) : (
                                              <span className="text-slate-300">-</span>
                                            )}
                                          </td>
                                        </tr>
                                      ))
                                    ) : (
                                      <tr>
                                        <td colSpan={6} className="px-4 py-6 text-center text-slate-400 italic font-bold">
                                          Sem registros preenchidos para esta jornada.
                                        </td>
                                      </tr>
                                    )}
                                  </tbody>
                                </table>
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
                  Nenhum monitoramento encontrado.
               </div>
            ) : (
                filtrados.map((item) => {
                   const totalApontamentos = item.registros?.length || 0;

                   return (
                     <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
                        
                        {/* Header do Card Mobile */}
                        <div className="flex justify-between items-start border-b border-slate-50 pb-3">
                           <div className="flex items-center gap-2">
                              <div className="p-2 bg-orange-100 text-orange-600 rounded-lg">
                                 <Factory size={20} />
                              </div>
                              <div>
                                 <span className="font-black text-slate-800 text-base uppercase leading-none block">
                                    Lote {item.lote}
                                 </span>
                                 <span className="text-[9px] font-bold text-slate-400 uppercase mt-1 flex items-center gap-1 tracking-wider">
                                    {item.modeloGarrafa}
                                 </span>
                              </div>
                           </div>
                           <div className="text-right shrink-0">
                              <span className="block text-[10px] font-black bg-slate-100 text-slate-600 px-2 py-1 rounded border border-slate-200 uppercase">
                                 {new Date(item.data).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                              </span>
                           </div>
                        </div>

                        {/* Jornada e Apontamentos */}
                        <div className="grid grid-cols-2 gap-2">
                           <div className="bg-slate-50/50 p-2.5 rounded-lg border border-slate-100 flex flex-col justify-center">
                              <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1"><Clock size={10}/> Jornada</span>
                              <span className="font-black text-slate-700 text-[11px]">{item.jornadaInicio} - {item.jornadaFim}</span>
                              <span className="text-[9px] font-bold text-slate-400 mt-1 uppercase">Pausa: {item.jornadaAlmocoInicio}-{item.jornadaAlmocoFim}</span>
                           </div>
                           <div className="bg-blue-50/50 p-2.5 rounded-lg border border-blue-100 flex flex-col justify-center items-end">
                              <span className="text-[8px] font-black text-blue-700 uppercase tracking-widest mb-1.5 flex items-center gap-1">Telemetria <Activity size={10}/></span>
                              <span className="font-black text-blue-600 text-sm">{totalApontamentos} <span className="text-[9px]">Leituras</span></span>
                           </div>
                        </div>

                        {/* Timeline de Registros (Mobile) */}
                        {totalApontamentos > 0 && (
                           <div className="pt-2 border-t border-slate-50">
                              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-3">Registros Horários</p>
                              <div className="space-y-3 relative before:absolute before:inset-0 before:ml-3.5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-linear-to-b before:from-transparent before:via-slate-200 before:to-transparent">
                                 {item.registros?.map((reg, idx) => (
                                    <div key={idx} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                                       <div className="flex items-center justify-center w-7 h-7 rounded-full border-2 border-white bg-orange-100 text-orange-600 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                                          <span className="text-[8px] font-black">{reg.horario.split(':')[0]}h</span>
                                       </div>
                                       
                                       <div className="w-[calc(100%-2.5rem)] md:w-[calc(50%-1.5rem)] bg-white p-3 rounded-xl border border-slate-100 shadow-sm flex flex-col gap-2">
                                          {/* Pasteurizador */}
                                          <div className="flex justify-between items-center bg-slate-50 p-1.5 rounded text-[9px] font-bold text-slate-600">
                                             <span>Past: {reg.pastPressao}b</span>
                                             <span className="text-blue-600">A:{reg.pastTempAgua}°</span>
                                             <span className="text-amber-600">S:{reg.pastTempSuco}°</span>
                                          </div>
                                          {/* Envase */}
                                          <div className="flex justify-between items-center bg-slate-50 p-1.5 rounded text-[9px] font-bold text-slate-600">
                                             <span>Env: {reg.envaseBombaHz}Hz</span>
                                             <span className="text-rose-600">T:{reg.envaseTempAtual}°</span>
                                             <span className="text-purple-600">G:{reg.envaseTempGarrafa}°</span>
                                          </div>
                                          {/* Lavadora e Tampadora */}
                                          <div className="flex justify-between items-center text-[9px] font-bold pt-1">
                                             <span className="text-sky-600 bg-sky-50 px-1.5 py-0.5 rounded">Lav: {reg.lavTemp}°C</span>
                                             <div className="flex gap-1.5">
                                                <span className="text-emerald-600">Vz: {reg.tampVazao}</span>
                                                <span className={reg.tampPerda > 0 ? "text-rose-600" : "text-slate-400"}>Pd: {reg.tampPerda}</span>
                                             </div>
                                          </div>
                                       </div>
                                    </div>
                                 ))}
                              </div>
                           </div>
                        )}

                        {/* Assinaturas */}
                        <div className="pt-3 border-t border-slate-50 flex justify-between items-center">
                           <div>
                              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Operador</p>
                              <span className="text-[10px] font-bold text-slate-700 uppercase flex items-center gap-1">
                                <CheckSquare size={12} className="text-emerald-500 shrink-0" /> {item.assinaturaOperador || "Pendente"}
                              </span>
                           </div>
                           <div className="text-right">
                              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Responsável</p>
                              <span className="text-[9px] font-bold text-slate-500 uppercase flex items-center justify-end gap-1 tracking-wider">
                                <User size={10} /> {getUsername(item.usuarioId)}
                              </span>
                           </div>
                        </div>

                     </div>
                   );
                })
            )}
          </div>
        </div>

      ) : (
        /* ÁREA DE GRÁFICOS */
        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Gráfico 1: Máquina */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100 flex flex-col">
              <h3 className="font-black text-slate-800 mb-1 text-center text-sm uppercase tracking-wider">
                Oscilação de Temperatura e Bomba
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 text-center">Amostragem da telemetria da máquina</p>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartMaquina}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="left" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b' }} />
                  <Line yAxisId="left" type="monotone" name="Velocidade Bomba (Hz)" dataKey="Velocidade Bomba (Hz)" stroke="#64748b" strokeWidth={3} dot={false} activeDot={{ r: 6 }} />
                  <Line yAxisId="right" type="monotone" name="Temp. Envase (°C)" dataKey="Temp. Envase (°C)" stroke="#f97316" strokeWidth={4} dot={false} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Gráfico 2: Perdas */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100 flex flex-col">
              <h3 className="font-black text-slate-800 mb-1 text-center text-sm uppercase tracking-wider">
                Perdas Físicas na Tampadora
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 text-center">Comparativo de quebras por Lote</p>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartPerdas}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="lote" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: '#fff7ed' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b' }} />
                  <Bar name="Perdas Registradas (Un.)" dataKey="Perdas Tampadora" fill="#ef4444" radius={[6, 6, 0, 0]} maxBarSize={60} />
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
                Histórico de Laudos (Packaging)
              </h2>
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto bg-slate-50/50">
              <HistoricoRelatorios modulo="PACKAGING_CONTROL" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
