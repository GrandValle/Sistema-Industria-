"use client";

import { useState, useEffect, useMemo, Activity } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  RefreshCw,
  BarChart2,
  Table as TableIcon,
  Container,
  CheckCircle,
  FileText,
  User,
  History,
  X,
  CheckCircle2,
  ActivityIcon,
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
import UsuariosPage from "@/app/dashboard/usuarios/page";
import { KpiCard } from "@/components/widgets/kpi";

interface LabBottlingData {
  id: number;
  usuarioId: number;
  usuario?: {
    nmUsuario: string;
    role?: string;
  };
  dtReferencia: string;
  lote: string;
  modeloGarrafa: string;
  naoh: number;
  brix: number;
  acidezPercent: number;
  ratio: number;
  ph: number;
  densidade: number;
  cor420nm: number;
  cor520nm: number;
  cor620nm: number;
  sensorial: string;
  observacao: string;
  lotes: Array<{
    id: number;
    cdLote: string;
  }>;
}

export default function LabBottlingPage() {
  const [dados, setDados] = useState<LabBottlingData[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState("");

  const [viewMode, setViewMode] = useState<"tabela" | "graficos">("tabela");
  const [metricaComparacao, setMetricaComparacao] =
    useState<keyof LabBottlingData>("brix");

  const [isExporting, setIsExporting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const carregarDados = async () => {
    try {
      setLoading(true);
      const res = await api.get("/lab-bottling");
      setDados(res.data);
    } catch (err) {
      console.error("Erro ao buscar LabBottling:", err);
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
      const modelo = item.modeloGarrafa || "";
      const usuario = item.usuario?.nmUsuario || "";

      return (
        lote.toLowerCase().includes(busca.toLowerCase()) ||
        modelo.toLowerCase().includes(busca.toLowerCase()) ||
        usuario.toLowerCase().includes(busca.toLowerCase())
      );
    });
  }, [busca, dados]);

  const handleExportPDF = async (destino: "INDUSTRIA") => {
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
        "Embalagem",
        "Análise Química\n(Bx / pH / Ac / Rt)",
        "Físico-Química\n(Dens / NaOH)",
        "Cromática\n(420 / 520 / 620)",
        "Sensorial / Analista",
      ];

      const linhas = filtrados.map((item) => {
        const dataFmt = new Date(item.dtReferencia).toLocaleDateString(
          "pt-BR",
          { timeZone: "UTC" },
        );

        return [
          `${dataFmt}\nLote: ${item.lote}`,

          item.modeloGarrafa || "N/A",

          `Bx: ${item.brix.toFixed(1)}\npH: ${item.ph.toFixed(2)}\nAc: ${item.acidezPercent}%\nRt: ${item.ratio}`,

          `D: ${item.densidade}\nNaOH: ${item.naoh}`,

          `420nm: ${item.cor420nm}\n520nm: ${item.cor520nm}\n620nm: ${item.cor620nm}`,

          `${item.sensorial || "Sem Obs."}\nResp: ${item.usuario?.nmUsuario || "Lab"}`,
        ];
      });

      const pdfBlob = await gerarRelatorioPDF({
        titulo: `Laudo de Liberação de Pré-Envase`,
        subtitulo: `Lotes inspecionados no laboratório (${linhas.length} registros)`,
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
        modulo: "LAB_BOTTLING",
        destino: destino,
        arquivoBase64: base64data,
        usuarioId: usuarioLogado.id,
        extensao: "pdf",
      });

      alert("✅ Laudo técnico assinado e salvo no histórico!");
    } catch (error) {
      console.error("Erro no fluxo do PDF:", error);
      alert("Falha ao processar laudo.");
    } finally {
      setIsExporting(false);
      setIsModalOpen(false);
    }
  };

  const handleExportExcel = async (destino: "INDUSTRIA") => {
    setIsExporting(true);
    try {
      const { utils, write } = await import("xlsx");

      const dadosExcel = filtrados.map((item) => ({
        Data: new Date(item.dtReferencia).toLocaleDateString("pt-BR", {
          timeZone: "UTC",
        }),
        Lote: item.lote,
        Modelo_Garrafa: item.modeloGarrafa || "N/A",
        Brix: item.brix,
        pH: item.ph,
        Acidez_Percent: item.acidezPercent,
        Ratio: item.ratio,
        Densidade: item.densidade,
        NaOH: item.naoh,
        Cor_420nm: item.cor420nm,
        Cor_520nm: item.cor520nm,
        Cor_620nm: item.cor620nm,
        Sensorial: item.sensorial || "-",
        Analista: item.usuario?.nmUsuario || item.usuarioId,
      }));

      const ws = utils.json_to_sheet(dadosExcel);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "LabBottling");

      const excelBuffer = write(wb, { bookType: "xlsx", type: "array" });

      const base64data = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${Buffer.from(excelBuffer).toString("base64")}`;

      await api.post("/reports", {
        modulo: "LAB_BOTTLING",
        destino: destino,
        arquivoBase64: base64data,
        usuarioId: 2,
        extensao: "xlsx",
      });

      alert("✅ Planilha Excel salva no histórico!");
    } catch (error) {
      console.error("Erro Excel:", error);
      alert("Erro ao gerar Excel.");
    } finally {
      setIsExporting(false);
    }
  };

  const mediaBrix =
    filtrados.length > 0
      ? (
          filtrados.reduce((acc, i) => acc + (i.brix || 0), 0) /
          filtrados.length
        ).toFixed(1)
      : "0";
  const mediaPh =
    filtrados.length > 0
      ? (
          filtrados.reduce((acc, i) => acc + (i.ph || 0), 0) / filtrados.length
        ).toFixed(2)
      : "0";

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
      lote: item.lote,
      valor: item[metricaComparacao as keyof LabBottlingData],
    }));
  }, [filtrados, metricaComparacao]);

  const chartComparacaoGarrafa = useMemo(() => {
    const agrupado: Record<string, any> = {};
    filtrados.forEach((item) => {
      const modelo = item.modeloGarrafa || "Indefinido";
      if (!agrupado[modelo]) agrupado[modelo] = { modelo, count: 0, soma: 0 };
      const valor = item[metricaComparacao as keyof LabBottlingData] as number;
      agrupado[modelo].soma += valor || 0;
      agrupado[modelo].count += 1;
    });
    return Object.values(agrupado).map((grupo) => ({
      modelo: grupo.modelo,
      media: Number((grupo.soma / grupo.count).toFixed(2)),
    }));
  }, [filtrados, metricaComparacao]);

  const nomesMetricas: Record<string, string> = {
    brix: "Brix",
    ph: "pH",
    acidezPercent: "Acidez (%)",
    ratio: "Ratio",
    naoh: "NaOH",
    densidade: "Densidade",
    cor420nm: "Cor 420nm",
    cor520nm: "Cor 520nm",
    cor620nm: "Cor 620nm",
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
              <div className="p-1.5 md:p-2 bg-amber-600 rounded-lg text-white shadow-sm shrink-0">
                <Container size={20} className="md:w-6 md:h-6" />
              </div>
              <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                <span>PRÉ-ENVASE</span>
                <span className="text-amber-600">LAB</span>
              </div>
            </h1>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-1">
              Liberação de lotes e adequação
            </p>
          </div>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <button
            onClick={() => setIsHistoryModalOpen(true)}
            className="flex-1 md:flex-none flex justify-center items-center gap-2 px-4 py-3 md:py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition shadow-sm text-sm"
          >
            <History size={16} className="text-amber-500" />
            <span className="md:inline">Histórico</span>
          </button>
          <button
            onClick={carregarDados}
            className="flex-1 md:flex-none flex justify-center items-center gap-2 px-4 py-3 md:py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition shadow-sm text-sm"
          >
            <RefreshCw
              size={16}
              className={
                loading ? "animate-spin text-amber-500" : "text-amber-500"
              }
            />
            <span className="md:inline">Atualizar</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard
          title="Lotes Analisados"
          value={filtrados.length.toString()}
          icon={<Container className="text-slate-600" />}
        />
        <KpiCard
          title="Média Brix"
          value={mediaBrix.toString()}
          icon={
            <span className="text-amber-500 flex">
              <ActivityIcon />
            </span>
          }
        />
        <KpiCard
          title="Média pH"
          value={mediaPh.toString()}
          icon={
            <span className="text-cyan-500 flex">
              <ActivityIcon />
            </span>
          }
        />
        <KpiCard
          title="Status Atual"
          value="Liberando"
          icon={<CheckCircle className="text-emerald-500" />}
        />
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
            placeholder="Filtrar lote, garrafa ou usuário..."
            className="w-full pl-12 pr-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-amber-500 outline-none text-slate-700 font-bold text-sm transition-all"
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
                ? "bg-white text-amber-700 shadow-sm border border-slate-200"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <TableIcon size={14} /> Dados
          </button>
          <button
            onClick={() => setViewMode("graficos")}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs uppercase font-black tracking-wider transition-all ${
              viewMode === "graficos"
                ? "bg-white text-amber-700 shadow-sm border border-slate-200"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <BarChart2 size={14} /> Gráficos
          </button>
        </div>

        {/* Exportações */}
        <div className="lg:col-span-4 flex gap-2 w-full">
          <button
            onClick={() => setIsModalOpen(true)}
            disabled={isExporting}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-amber-600 text-white text-xs uppercase font-black tracking-wider rounded-xl hover:bg-amber-700 transition-all shadow-sm active:scale-95 disabled:opacity-70"
          >
            <FileText size={16} /> PDF
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            disabled={isExporting}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-slate-800 text-white text-xs uppercase font-black tracking-wider rounded-xl hover:bg-slate-900 transition-all shadow-sm active:scale-95 disabled:opacity-70"
          >
            <FileText size={16} /> Excel
          </button>
        </div>
      </div>

      {/* ÁREA DE RESULTADOS */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <RefreshCw className="animate-spin text-amber-500" size={40} />
          <p className="text-sm font-bold uppercase tracking-widest">
            Sincronizando Dados...
          </p>
        </div>
      ) : viewMode === "tabela" ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {/* TABELA DESKTOP */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-900 border-b border-slate-800">
                <tr className="text-[10px] uppercase font-black text-slate-400 tracking-widest whitespace-nowrap">
                  <th className="px-6 py-4">Data</th>
                  <th className="px-6 py-4">Lote</th>
                  <th className="px-6 py-4">Analista</th>
                  <th className="px-6 py-4 border-l border-slate-800">
                    Garrafa
                  </th>
                  <th className="px-6 py-4 border-l border-slate-800 text-amber-500">
                    Brix
                  </th>
                  <th className="px-6 py-4 text-cyan-500">pH</th>
                  <th className="px-6 py-4 text-orange-500">Acidez (%)</th>
                  <th className="px-6 py-4 text-purple-500">Ratio</th>
                  <th className="px-6 py-4 border-l border-slate-800">NaOH</th>
                  <th className="px-6 py-4">Densidade</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-rose-400">
                    C. 420nm
                  </th>
                  <th className="px-6 py-4 text-rose-400">C. 520nm</th>
                  <th className="px-6 py-4 text-rose-400">C. 620nm</th>
                  <th className="px-6 py-4 border-l border-slate-800">
                    Sensorial / Obs
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtrados.length === 0 ? (
                  <tr>
                    <td
                      colSpan={14}
                      className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest"
                    >
                      Nenhum dado encontrado.
                    </td>
                  </tr>
                ) : (
                  filtrados.map((item, idx) => (
                    <tr
                      key={item.id || idx}
                      className="hover:bg-amber-50/50 transition-colors whitespace-nowrap"
                    >
                      <td className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase">
                        {new Date(item.dtReferencia).toLocaleDateString(
                          "pt-BR",
                          { timeZone: "UTC" },
                        )}
                      </td>
                      <td className="px-6 py-4 font-bold text-slate-800 text-xs uppercase">
                        {item.lote || "N/A"}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-500 uppercase">
                          <User size={12} className="text-slate-400" />
                          {item.usuario?.nmUsuario || `ID: ${item.usuarioId}`}
                        </div>
                      </td>
                      <td className="px-6 py-4 border-l border-slate-100">
                        <span className="bg-slate-100 text-slate-600 text-[9px] font-black px-2 py-1 rounded border border-slate-200 uppercase">
                          {item.modeloGarrafa || "N/A"}
                        </span>
                      </td>
                      <td className="px-6 py-4 border-l border-slate-100 text-right font-black text-amber-600">
                        {item.brix}
                      </td>
                      <td className="px-6 py-4 text-right font-black text-cyan-600">
                        {item.ph}
                      </td>
                      <td className="px-6 py-4 text-right font-black text-orange-600">
                        {item.acidezPercent}%
                      </td>
                      <td className="px-6 py-4 text-right font-black text-purple-600">
                        {item.ratio}
                      </td>
                      <td className="px-6 py-4 border-l border-slate-100 text-right text-[11px] font-bold text-slate-600 font-mono">
                        {item.naoh}
                      </td>
                      <td className="px-6 py-4 text-right text-[11px] font-bold text-slate-600 font-mono">
                        {item.densidade}
                      </td>
                      <td className="px-6 py-4 border-l border-slate-100 text-right font-black text-rose-500">
                        {item.cor420nm}
                      </td>
                      <td className="px-6 py-4 text-right font-black text-rose-500">
                        {item.cor520nm}
                      </td>
                      <td className="px-6 py-4 text-right font-black text-rose-500">
                        {item.cor620nm}
                      </td>
                      <td
                        className="px-6 py-4 border-l border-slate-100 text-[10px] font-bold text-slate-500 max-w-37.5 truncate"
                        title={`${item.sensorial} | ${item.observacao}`}
                      >
                        {item.sensorial || item.observacao || "-"}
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
                    <div>
                      <p className="font-black text-slate-800 text-sm uppercase">
                        {item.lote || "N/A"}
                      </p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">
                        {new Date(item.dtReferencia).toLocaleDateString(
                          "pt-BR",
                          { timeZone: "UTC" },
                        )}{" "}
                        • {item.usuario?.nmUsuario || `ID: ${item.usuarioId}`}
                      </p>
                    </div>
                    <span className="text-[9px] font-black bg-slate-100 text-slate-600 px-2 py-1 rounded border border-slate-200 uppercase">
                      {item.modeloGarrafa || "N/A"}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 pt-1">
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">
                        Brix
                      </p>
                      <p className="font-black text-amber-600 text-xs">
                        {item.brix}
                      </p>
                    </div>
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
                        Acidez
                      </p>
                      <p className="font-black text-orange-600 text-xs">
                        {item.acidezPercent}%
                      </p>
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">
                        Ratio
                      </p>
                      <p className="font-black text-purple-600 text-xs">
                        {item.ratio}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-50">
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">
                        C. 420nm
                      </p>
                      <p className="font-black text-rose-500 text-[11px]">
                        {item.cor420nm}
                      </p>
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">
                        C. 520nm
                      </p>
                      <p className="font-black text-rose-500 text-[11px]">
                        {item.cor520nm}
                      </p>
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">
                        C. 620nm
                      </p>
                      <p className="font-black text-rose-500 text-[11px]">
                        {item.cor620nm}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
       
        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center gap-4">
            <div className="p-3 bg-amber-50 rounded-xl">
              <BarChart2 className="text-amber-600" size={24} />
            </div>
            <div className="w-full md:w-auto">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                Indicador Completo
              </label>
              <select
                className="w-full md:w-64 bg-slate-50 border-none outline-none text-slate-800 font-bold rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-amber-500 cursor-pointer"
                value={metricaComparacao}
                onChange={(e) =>
                  setMetricaComparacao(e.target.value as keyof LabBottlingData)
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
                    stroke="#d97706"
                    strokeWidth={4}
                    dot={{ r: 4, strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">
                Comparação por Garrafa
              </p>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={chartComparacaoGarrafa}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#f1f5f9"
                  />
                  <XAxis
                    dataKey="modelo"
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
                    fill="#f59e0b"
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
                <div className="p-2 bg-amber-100 text-amber-600 rounded-lg">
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
              <HistoricoRelatorios modulo="LAB_BOTTLING" />
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE EXPORTAÇÃO */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white p-6 rounded-3xl shadow-2xl max-w-md w-full animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-3">
              <div className="p-2 bg-amber-100 text-amber-600 rounded-lg">
                <FileText size={20} />
              </div>
              Exportar Laudo Pré-Envase
            </h2>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => handleExportPDF("INDUSTRIA")}
                disabled={isExporting}
                className="flex items-center justify-between p-4 rounded-xl border-2 border-slate-100 hover:border-amber-500 hover:bg-amber-50 transition-all text-left group"
              >
                <div>
                  <span className="block font-bold text-slate-800 group-hover:text-amber-700">
                    Indústria PDF
                  </span>
                  <span className="block text-xs font-bold text-slate-400 mt-1 uppercase tracking-wider">
                    Assinado por Nilson
                  </span>
                </div>
                <CheckCircle2
                  className="text-slate-200 group-hover:text-amber-500"
                  size={24}
                />
              </button>

              <button
                onClick={() => handleExportExcel("INDUSTRIA")}
                disabled={isExporting}
                className="flex items-center justify-between p-4 rounded-xl border-2 border-slate-100 hover:border-slate-800 hover:bg-slate-50 transition-all text-left group"
              >
                <div>
                  <span className="block font-bold text-slate-800 group-hover:text-slate-900">
                    Indústria Excel
                  </span>
                  <span className="block text-xs font-bold text-slate-400 mt-1 uppercase tracking-wider">
                    Assinado por Nilson
                  </span>
                </div>
                <CheckCircle2
                  className="text-slate-200 group-hover:text-slate-800"
                  size={24}
                />
              </button>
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
