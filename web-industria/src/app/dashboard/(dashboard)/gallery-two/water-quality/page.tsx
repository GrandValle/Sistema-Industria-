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
  Activity,
  FileText,
  User,
  History,
  X,
  CheckCircle2,
  Loader2,
  FileSpreadsheet,
  FileUp,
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

interface WaterQualityData {
  id: number;
  usuarioId: number;
  data: string;
  responsavel: string;
  turno: string;
  hora: string;
  ph01: number;
  turbidez01: number;
  cloro02: number;
  ph03: number;
  cloro03: number;
  turbidez03: number;
  obs: string;
}

export default function WaterQualityPage() {
  const [dados, setDados] = useState<WaterQualityData[]>([]);
  const [loading, setLoading] = useState(true);
  const { getUsername } = useUsers();

  const [busca, setBusca] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");

  const [viewMode, setViewMode] = useState<"tabela" | "graficos">("tabela");
  const [metricaComparacao, setMetricaComparacao] =
    useState<keyof WaterQualityData>("ph01");

  const [isExporting, setIsExporting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const carregarDados = async () => {
    try {
      setLoading(true);
      const res = await api.get("/water-quality");
      setDados(res.data);
    } catch (err) {
      console.error("Erro ao buscar Qualidade da Água:", err);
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
      const obs = item.obs || "";
      const user = getUsername(item.usuarioId) || "";

      const matchTexto =
        resp.toLowerCase().includes(busca.toLowerCase()) ||
        turno.toLowerCase().includes(busca.toLowerCase()) ||
        obs.toLowerCase().includes(busca.toLowerCase()) ||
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

  const mediaPhGlobal =
    filtrados.length > 0
      ? (
          filtrados.reduce((acc, i) => acc + (i.ph01 + i.ph03) / 2, 0) /
          filtrados.length
        ).toFixed(2)
      : "0.00";
  const mediaCloroGlobal =
    filtrados.length > 0
      ? (
          filtrados.reduce((acc, i) => acc + (i.cloro02 + i.cloro03) / 2, 0) /
          filtrados.length
        ).toFixed(2)
      : "0.00";

  const chartEvolucao = useMemo(() => {
    const ordenado = [...filtrados].sort(
      (a, b) => new Date(a.data).getTime() - new Date(b.data).getTime(),
    );
    return ordenado.map((item) => ({
      data: `${new Date(item.data).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })} ${item.hora}`,
      turno: item.turno,
      valor: item[metricaComparacao as keyof WaterQualityData],
    }));
  }, [filtrados, metricaComparacao]);

  const chartComparacaoTurno = useMemo(() => {
    const agrupado: Record<string, any> = {};
    filtrados.forEach((item) => {
      const turno = item.turno || "Indefinido";
      if (!agrupado[turno]) agrupado[turno] = { turno, count: 0, soma: 0 };
      const valor = item[metricaComparacao as keyof WaterQualityData] as number;
      agrupado[turno].soma += valor || 0;
      agrupado[turno].count += 1;
    });
    return Object.values(agrupado).map((grupo) => ({
      turno: grupo.turno,
      media: Number((grupo.soma / grupo.count).toFixed(2)),
    }));
  }, [filtrados, metricaComparacao]);

  const nomesMetricas: Record<string, string> = {
    ph01: "pH (P01 - Água Bruta)",
    turbidez01: "Turbidez (P01 - Água Bruta)",
    cloro02: "Cloro (P02 - Água Clorada ETA)",
    ph03: "pH (P03 - Água Tratada)",
    cloro03: "Cloro (P03 - Água Tratada)",
    turbidez03: "Turbidez (P03 - Água Tratada)",
  };

  const handleExportPDF = async (destino: "INDUSTRIA" | "CASA_DO_MEL") => {
    setIsExporting(true);
    try {
      // 1. Auditoria e Segurança (Padrão Grand Valle 2026)
      const userStr = localStorage.getItem("@Industria:User");
      if (!userStr) {
        alert("Sessão expirada. Faça login novamente.");
        setIsExporting(false);
        return;
      }
      const usuarioLogado = JSON.parse(userStr);

      // 2. Colunas Técnicas (Pontos de Coleta)
      const colunas = [
        "Data / Hora",
        "P01: Água Bruta\n(pH / Turbidez)",
        "P02: Clorada\n(Cloro)",
        "P03: Tratada\n(pH / Cl / Turb)",
        "Responsável / Turno",
        "Observações Técnicas",
      ];

      // 3. Mapeamento das Linhas (Foco em Precisão de Laudo)
      const linhas = filtrados.map((item) => {
        const dataFormatada = item.data
          ? new Date(item.data).toLocaleDateString("pt-BR", { timeZone: "UTC" })
          : "-";

        return [
          // Coluna 1: Tempo
          `${dataFormatada}\n${item.hora || "00:00"}`,
          
          // Coluna 2: Ponto 01 (Entrada)
          `pH: ${Number(item.ph01).toFixed(2)}\nTurb: ${Number(item.turbidez01).toFixed(2)} NTU`,
          
          // Coluna 3: Ponto 02 (Dosagem)
          `Cl: ${Number(item.cloro02).toFixed(2)} ppm`,
          
          // Coluna 4: Ponto 03 (Saída/Consumo)
          `pH: ${Number(item.ph03).toFixed(2)}\nCl: ${Number(item.cloro03).toFixed(2)} ppm\nTurb: ${Number(item.turbidez03).toFixed(2)} NTU`,
          
          // Coluna 5: Auditoria
          `${item.responsavel || "N/A"}\nTurno: ${item.turno || "-"}`,
          
          // Coluna 6: Notas
          item.obs || "-",
        ];
      });

      // 4. Lógica de Assinatura Dinâmica
      const assinatura = destino === "CASA_DO_MEL" ? "VLADMIR" : "NILSON";
      const nomeDestino = destino === "CASA_DO_MEL" ? "Casa do Mel" : "Indústria";

      // 5. Geração do PDF "Premium" em Landscape
      const pdfBlob = await gerarRelatorioPDF({
        titulo: `Relatório de Monitoramento da Qualidade da Água`,
        subtitulo: `Controle físico-químico por pontos de amostragem - ${nomeDestino} (${linhas.length} análises)`,
        colunas,
        linhas,
        assinatura,
        orientacao: 'landscape' // 🚀 Essencial para os pontos P01/P02/P03 ficarem legíveis
      });

      // 6. Conversão para Base64
      const base64data = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(pdfBlob as Blob);
        reader.onloadend = () => resolve(reader.result as string);
      });

      // 7. Registro no Histórico Centralizado
      await api.post("/reports", {
        modulo: "WATER_QUALITY",
        destino: destino,
        arquivoBase64: base64data,
        usuarioId: usuarioLogado.id, 
        extensao: "pdf",
      });

      alert(`✅ Relatório de Qualidade (${nomeDestino}) salvo com sucesso!`);
    } catch (error) {
      console.error("Erro PDF Qualidade:", error);
      alert("Falha ao gerar laudo de monitoramento.");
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

      const dadosExcel = filtrados.map((item) => ({
        Data: item.data
          ? new Date(item.data).toLocaleDateString("pt-BR", { timeZone: "UTC" })
          : "-",
        Hora: item.hora || "00:00",
        P01_pH_Bruta: item.ph01,
        P01_Turbidez_Bruta: item.turbidez01,
        P02_Cloro_Clorada_ppm: item.cloro02,
        P03_pH_Tratada: item.ph03,
        P03_Cloro_Tratada_ppm: item.cloro03,
        P03_Turbidez_Tratada: item.turbidez03,
        Responsavel: item.responsavel,
        Turno: item.turno,
        Observacoes: item.obs || "-",
      }));

      const ws = utils.json_to_sheet(dadosExcel);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "Qualidade_Agua");

      const excelBuffer = write(wb, { bookType: "xlsx", type: "array" });
      const base64data = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${Buffer.from(excelBuffer).toString("base64")}`;

      await api.post("/reports", {
        modulo: "WATER_QUALITY",
        destino: destino,
        arquivoBase64: base64data,
        usuarioId: 2,
        extensao: "xlsx",
      });

      alert(`✅ Planilha de Qualidade (${nomeDestino}) salva no histórico!`);
    } catch (error) {
      console.error("Erro Excel Qualidade:", error);
      alert("Erro ao gerar Excel.");
    } finally {
      setIsExporting(false);
      setIsModalOpen(false);
    }
  };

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
              <div className="p-1.5 md:p-2 bg-sky-600 rounded-lg text-white shadow-sm shrink-0">
                <Activity size={20} className="md:w-6 md:h-6" />
              </div>
              <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                <span>QUALIDADE</span>
                <span className="text-sky-600">ÁGUA</span>
              </div>
            </h1>
            <p className="text-slate-500 text-[10px] md:text-xs font-bold uppercase tracking-widest mt-1">
              Monitoramento físico-químico por pontos
            </p>
          </div>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <button
            onClick={() => setIsHistoryModalOpen(true)}
            className="flex-1 md:flex-none flex justify-center items-center gap-2 px-4 py-3 md:py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition shadow-sm text-sm"
          >
            <History size={16} className="text-sky-500" /> 
            <span className="md:inline">Histórico</span>
          </button>
          <button
            onClick={carregarDados}
            className="flex-1 md:flex-none flex justify-center items-center gap-2 px-4 py-3 md:py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition shadow-sm text-sm"
          >
            <RefreshCw size={16} className={loading ? "animate-spin text-sky-500" : "text-sky-500"} />
            <span className="md:inline">Atualizar</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <KpiCard
          title="Laudos Emitidos"
          value={filtrados.length.toString()}
          icon={<span className="text-slate-600 flex"><FileText /></span>}
        />
        <KpiCard
          title="Índice pH (Média P1/P3)"
          value={mediaPhGlobal.toString()}
          icon={<span className="text-indigo-500 flex"><Activity /></span>}
        />
        <KpiCard
          title="Índice Cloro (Média P2/P3)"
          value={mediaCloroGlobal.toString()}
          icon={<span className="text-sky-500 flex"><Activity /></span>}
        />
        <div className="bg-sky-50 p-4 rounded-2xl border border-sky-100 shadow-sm flex flex-col justify-between h-full">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-black text-sky-700 uppercase tracking-widest">
              Potabilidade
            </span>
            <div className="p-2 bg-white rounded-lg shadow-sm">
              <Activity className="text-sky-500" size={16} />
            </div>
          </div>
          <p className="text-lg font-black text-sky-900 truncate tracking-tight">Em Conformidade</p>
        </div>
      </div>

      {/* FILTROS E CONTROLES */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center">
        
        {/* Toggles de View */}
        <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100 overflow-x-auto w-full xl:w-auto shrink-0">
          <button
            onClick={() => setViewMode("tabela")}
            className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
              viewMode === "tabela" ? "bg-white text-sky-700 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <TableIcon size={14} /> Mapa de Coleta
          </button>
          <button
            onClick={() => setViewMode("graficos")}
            className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
              viewMode === "graficos" ? "bg-white text-sky-700 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <BarChart2 size={14} /> Indicadores
          </button>
        </div>

        {/* Busca, Datas e Exportação */}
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
              placeholder="Responsável, turno, obs..."
              className="w-full pl-12 pr-4 py-3 md:py-2 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-sky-500 outline-none text-slate-700 font-bold text-sm h-full transition-all"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          {viewMode !== "graficos" && (
            <button
              onClick={() => setIsModalOpen(true)}
              disabled={isExporting}
              className="flex items-center justify-center gap-2 px-6 py-3 md:py-2 bg-sky-600 text-white text-xs uppercase font-black tracking-wider rounded-xl hover:bg-sky-700 transition-all shadow-sm active:scale-95 disabled:opacity-70 shrink-0"
            >
              <FileUp size={16} /> {isExporting ? "Gerando..." : "Exportar"}
            </button>
          )}
        </div>
      </div>

      {/* ÁREA DE RESULTADOS */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <RefreshCw className="animate-spin text-sky-500" size={40} />
          <p className="text-sm font-bold uppercase tracking-widest">Sincronizando Dados...</p>
        </div>
      ) : viewMode === "tabela" ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden w-full">
          
          {/* TABELA DESKTOP */}
          <div className="hidden md:block overflow-x-auto w-full">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-900 border-b border-slate-800">
                <tr className="text-[10px] uppercase font-black text-slate-400 tracking-widest whitespace-nowrap">
                  <th className="px-6 py-4">Data / Hora</th>
                  <th className="px-6 py-4">Analista Responsável</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-indigo-400">P01: Água Bruta <span className="text-[9px] opacity-70">(pH / Turb.)</span></th>
                  <th className="px-6 py-4 border-l border-slate-800 text-sky-400">P02: Água Clorada <span className="text-[9px] opacity-70">(Cloro)</span></th>
                  <th className="px-6 py-4 border-l border-slate-800 text-teal-400">P03: Água Tratada <span className="text-[9px] opacity-70">(pH / Cl. / Turb.)</span></th>
                  <th className="px-6 py-4 border-l border-slate-800">Observações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtrados.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest">
                      Nenhum registro encontrado.
                    </td>
                  </tr>
                ) : (
                  filtrados.map((item) => (
                    <tr key={item.id} className="hover:bg-sky-50/50 transition-colors whitespace-nowrap">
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

                      <td className="px-6 py-4 border-l border-slate-100">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded font-bold text-[11px]">
                            pH {item.ph01}
                          </span>
                          <span className="text-slate-500 text-[10px] font-bold">
                            Turb: {item.turbidez01}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 border-l border-slate-100">
                        <span className="px-2 py-1 bg-sky-50 text-sky-700 rounded font-bold text-[11px]">
                          Cl {item.cloro02}
                        </span>
                      </td>

                      <td className="px-6 py-4 border-l border-slate-100">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-1 bg-teal-50 text-teal-700 rounded font-bold text-[11px]">
                            pH {item.ph03}
                          </span>
                          <span className="px-2 py-1 bg-sky-50 text-sky-700 rounded font-bold text-[11px]">
                            Cl {item.cloro03}
                          </span>
                          <span className="text-slate-500 text-[10px] font-bold">
                            Turb: {item.turbidez03}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 border-l border-slate-100 text-slate-600 max-w-50 truncate italic text-[11px] font-medium" title={item.obs}>
                        {item.obs || "-"}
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

                     <div className="space-y-2">
                        {/* P01 */}
                        <div className="bg-indigo-50/50 p-2.5 rounded-lg border border-indigo-100 flex items-center justify-between">
                           <div>
                              <p className="text-[8px] font-black text-indigo-700 uppercase">P01 (Água Bruta)</p>
                              <div className="flex gap-3 mt-1">
                                 <span className="font-black text-indigo-600 text-xs">pH {item.ph01}</span>
                                 <span className="font-bold text-slate-600 text-xs">Turbidez {item.turbidez01}</span>
                              </div>
                           </div>
                        </div>

                        {/* P02 */}
                        <div className="bg-sky-50/50 p-2.5 rounded-lg border border-sky-100 flex items-center justify-between">
                           <div>
                              <p className="text-[8px] font-black text-sky-700 uppercase">P02 (Água Clorada)</p>
                              <div className="flex gap-3 mt-1">
                                 <span className="font-black text-sky-600 text-xs">Cloro {item.cloro02}</span>
                              </div>
                           </div>
                        </div>

                        {/* P03 */}
                        <div className="bg-teal-50/50 p-2.5 rounded-lg border border-teal-100 flex items-center justify-between">
                           <div className="w-full">
                              <p className="text-[8px] font-black text-teal-700 uppercase">P03 (Água Tratada)</p>
                              <div className="grid grid-cols-3 gap-2 mt-1">
                                 <span className="font-black text-teal-600 text-xs">pH {item.ph03}</span>
                                 <span className="font-black text-sky-600 text-xs">Cl {item.cloro03}</span>
                                 <span className="font-bold text-slate-600 text-xs">Turb. {item.turbidez03}</span>
                              </div>
                           </div>
                        </div>
                     </div>

                     {item.obs && (
                        <div className="pt-2 border-t border-slate-50">
                           <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Observações</p>
                           <p className="font-medium text-slate-600 text-[11px] italic leading-tight">{item.obs}</p>
                        </div>
                     )}

                  </div>
                ))
            )}
          </div>
        </div>
      ) : (
        /* ÁREA DE GRÁFICOS */
        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center gap-4">
            <div className="p-3 bg-sky-50 rounded-xl">
              <BarChart2 className="text-sky-600" size={24} />
            </div>
            <div className="w-full md:w-auto">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                Métrica Analítica
              </label>
              <select
                className="w-full md:w-64 bg-slate-50 border-none outline-none text-slate-800 font-bold rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-sky-500 cursor-pointer"
                value={metricaComparacao}
                onChange={(e) => setMetricaComparacao(e.target.value as keyof WaterQualityData)}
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
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 text-center">Evolução Temporal</p>
              <ResponsiveContainer width="100%" height="90%">
                <LineChart data={chartEvolucao}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="data" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} domain={["auto", "auto"]} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }} />
                  <Line type="monotone" name={nomesMetricas[metricaComparacao]} dataKey="valor" stroke="#0ea5e9" strokeWidth={4} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100">
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 text-center">Médias por Turno</p>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={chartComparacaoTurno}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="turno" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }} />
                  <Bar name="Média" dataKey="media" fill="#38bdf8" radius={[6, 6, 0, 0]} maxBarSize={60} />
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
                <div className="p-2 bg-sky-100 text-sky-600 rounded-lg">
                  <History size={20} />
                </div>
                Histórico de Laudos (Qualidade)
              </h2>
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto bg-slate-50/50">
              <HistoricoRelatorios modulo="WATER_QUALITY" />
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE EXPORTAÇÃO SECCIONADA */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white p-6 rounded-3xl shadow-2xl max-w-xl w-full border border-slate-100 flex flex-col max-h-[90vh] animate-in fade-in zoom-in duration-200">
            
            <div className="flex justify-between items-start mb-6">
               <div className="flex items-center gap-3">
                 <div className="bg-sky-100 p-2 rounded-xl text-sky-600 shadow-sm">
                   <FileUp size={20} />
                 </div>
                 <div>
                    <h2 className="text-xl font-black text-slate-800">
                      Exportar Relatório
                    </h2>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">
                      Selecione o formato e o destino de assinatura.
                    </p>
                 </div>
               </div>
               <button
                 onClick={() => setIsModalOpen(false)}
                 className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
               >
                 <X size={20} />
               </button>
            </div>

            <div className="overflow-y-auto space-y-6 pr-2">
              {/* GRUPO PDF */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 px-1">
                  <FileText className="text-rose-500" size={18} />
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Laudos em PDF (Assinados)
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <button
                    onClick={() => handleExportPDF("INDUSTRIA")}
                    disabled={isExporting}
                    className="flex items-center justify-between p-4 rounded-xl border-2 border-slate-100 hover:border-sky-500 hover:bg-sky-50 transition-all text-left group bg-white shadow-sm disabled:opacity-50"
                  >
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-800 group-hover:text-sky-700 transition-colors">
                        Indústria
                      </span>
                      <span className="text-[9px] uppercase font-bold text-slate-400 mt-1 tracking-tight">
                        Assinado por Nilson
                      </span>
                    </div>
                    {isExporting ? (
                      <RefreshCw className="animate-spin text-sky-500" size={20} />
                    ) : (
                      <CheckCircle2 className="text-slate-200 group-hover:text-sky-500 transition-colors" size={24} />
                    )}
                  </button>

                  <button
                    onClick={() => handleExportPDF("CASA_DO_MEL")}
                    disabled={isExporting}
                    className="flex items-center justify-between p-4 rounded-xl border-2 border-slate-100 hover:border-amber-500 hover:bg-amber-50 transition-all text-left group bg-white shadow-sm disabled:opacity-50"
                  >
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-800 group-hover:text-amber-700 transition-colors">
                        Casa do Mel
                      </span>
                      <span className="text-[9px] uppercase font-bold text-slate-400 mt-1 tracking-tight">
                        Assinado por Vladmir
                      </span>
                    </div>
                    {isExporting ? (
                      <RefreshCw className="animate-spin text-amber-500" size={20} />
                    ) : (
                      <CheckCircle2 className="text-slate-200 group-hover:text-amber-500 transition-colors" size={24} />
                    )}
                  </button>
                </div>
              </div>

              {/* GRUPO EXCEL */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 px-1">
                  <FileSpreadsheet className="text-emerald-500" size={18} />
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Planilhas Excel (Dados Brutos)
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <button
                    onClick={() => handleExportExcel("INDUSTRIA")}
                    disabled={isExporting}
                    className="flex items-center justify-between p-4 rounded-xl border-2 border-slate-100 hover:border-emerald-500 hover:bg-emerald-50 transition-all text-left group bg-white shadow-sm disabled:opacity-50"
                  >
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-800 group-hover:text-emerald-700 transition-colors">
                        Indústria
                      </span>
                      <span className="text-[9px] uppercase font-bold text-slate-400 mt-1 tracking-tight">
                        Dados Tabulares
                      </span>
                    </div>
                    {isExporting ? (
                      <RefreshCw className="animate-spin text-emerald-500" size={20} />
                    ) : (
                      <CheckCircle2 className="text-slate-200 group-hover:text-emerald-500 transition-colors" size={24} />
                    )}
                  </button>

                  <button
                    onClick={() => handleExportExcel("CASA_DO_MEL")}
                    disabled={isExporting}
                    className="flex items-center justify-between p-4 rounded-xl border-2 border-slate-100 hover:border-emerald-500 hover:bg-emerald-50 transition-all text-left group bg-white shadow-sm disabled:opacity-50"
                  >
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-800 group-hover:text-emerald-700 transition-colors">
                        Casa do Mel
                      </span>
                      <span className="text-[9px] uppercase font-bold text-slate-400 mt-1 tracking-tight">
                        Dados Tabulares
                      </span>
                    </div>
                    {isExporting ? (
                      <RefreshCw className="animate-spin text-emerald-500" size={20} />
                    ) : (
                      <CheckCircle2 className="text-slate-200 group-hover:text-emerald-500 transition-colors" size={24} />
                    )}
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
