"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  RefreshCw,
  BarChart2,
  Table as TableIcon,
  Thermometer,
  Droplet,
  ChevronDown,
  ChevronUp,
  Beaker,
  FileText,
  CheckCircle2,
  User,
  Grape,
  Wine,
  Activity,
  ShieldCheck,
  History,
  X,
  TrendingUp,
  Database,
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

interface RecepcaoVinho {
  id: number;
  dataRecepcao: string;
  produtor: string;
  area: string;
  variedade: string;
  qtdCaixas: number;
  pesoUvaKg: number;
  volumeL: number;
  rendimentoPct: number;
}

interface Vinificacao {
  id: number;
  dataHora: string;
  tempC: number;
  densidade: number;
  aroma: string;
  remontagem: string;
  trasfega: string;
  turbidez: string;
  acucarCorrecao: string;
  leveduraClarificante: string;
  conservanteAntiox: string;
  tanqueVol: string;
}

interface AnaliseMosto {
  id: number;
  variedade: string;
  brix: number;
  att: number;
  ratio: number;
  ph: number;
  densidade: number;
  observacao: string;
}

interface AnaliseVinho {
  id: number;
  densidade: number;
  alcool: number;
  acidez: number;
  acidezVolatil: number;
  so2Total: number;
  so2Livre: number;
  acucar: number;
  cor620: number;
  turbidez: number;
}

interface WineData {
  id: number;
  usuarioId: number;
  assinaturaAnalista: string;
  assinaturaGerencia: string;
  createdAt: string;
  updatedAt: string;
  recepcoes: RecepcaoVinho[];
  vinificacoes: Vinificacao[];
  analisesMosto: AnaliseMosto[];
  analisesVinho: AnaliseVinho[];
}

export default function WinePage() {
  const [dados, setDados] = useState<WineData[]>([]);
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
      const res = await api.get("/wine");
      setDados(res.data);
    } catch (err) {
      console.error("Erro ao buscar Monitoramento de Vinho:", err);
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

  const parseDateBr = (dateStr: string) => {
    if (!dateStr) return 0;
    if (dateStr.includes("/")) {
      const parts = dateStr.split("/");
      return new Date(
        Number(parts[2]),
        Number(parts[1]) - 1,
        Number(parts[0]),
        12,
      ).getTime();
    }
    return new Date(dateStr).getTime();
  };

  const filtrados = useMemo(() => {
    return dados.filter((item) => {
      const recepcao = item.recepcoes?.[0] || ({} as RecepcaoVinho);
      const tanque = item.vinificacoes?.[0]?.tanqueVol || "";
      const user = getUsername(item.usuarioId) || "";

      const matchTexto =
        recepcao.produtor?.toLowerCase().includes(busca.toLowerCase()) ||
        recepcao.variedade?.toLowerCase().includes(busca.toLowerCase()) ||
        tanque.toLowerCase().includes(busca.toLowerCase()) ||
        user.toLowerCase().includes(busca.toLowerCase());

      let matchData = true;
      const dataRef = recepcao.dataRecepcao
        ? parseDateBr(recepcao.dataRecepcao)
        : new Date(item.createdAt).getTime();

      if (dataInicio) {
        const inicio = new Date(`${dataInicio}T00:00:00Z`).getTime();
        if (dataRef < inicio) matchData = false;
      }
      if (dataFim) {
        const fim = new Date(`${dataFim}T23:59:59Z`).getTime();
        if (dataRef > fim) matchData = false;
      }

      return matchTexto && matchData;
    });
  }, [busca, dataInicio, dataFim, dados, getUsername]);

  const totalProcessado = filtrados.reduce(
    (acc, i) => acc + (i.recepcoes?.[0]?.pesoUvaKg || 0),
    0,
  );
  const totalVolume = filtrados.reduce(
    (acc, i) => acc + (i.recepcoes?.[0]?.volumeL || 0),
    0,
  );
  const mediaRendimento =
    filtrados.length > 0
      ? (
          filtrados.reduce(
            (acc, i) => acc + (i.recepcoes?.[0]?.rendimentoPct || 0),
            0,
          ) / filtrados.length
        ).toFixed(1)
      : "0";
  const lotesDeVinho = filtrados.length;

  const chartRendimento = useMemo(() => {
    return filtrados.map((item) => ({
      data:
        item.recepcoes?.[0]?.dataRecepcao ||
        new Date(item.createdAt).toLocaleDateString("pt-BR"),
      Tanque: item.vinificacoes?.[0]?.tanqueVol || "S/T",
      "Rendimento (%)": item.recepcoes?.[0]?.rendimentoPct || 0,
      "Volume Final (L)": item.recepcoes?.[0]?.volumeL || 0,
    }));
  }, [filtrados]);

  const chartFisicoQuimica = useMemo(() => {
    return filtrados.slice(0, 15).map((item) => {
      const brixMosto = item.analisesMosto?.[0]?.brix || 0;
      const alcoolVinho = item.analisesVinho?.[0]?.alcool || 0;
      const tanque = item.vinificacoes?.[0]?.tanqueVol || `Lote ${item.id}`;
      return {
        tanque,
        "Brix do Mosto": brixMosto,
        "Álcool (%) Final": alcoolVinho,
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
        "Lote / Origem\n(Data/Prod/Var)",
        "Análise Mosto\n(Bx/pH/ATT/Rt)",
        "Adega\n(TQ/Temp/Dens)",
        "Processos\n(Rem/Tras/Lev)",
        "Vinho Final\n(Alc/Aç/SO2/Cor)",
        "Assinaturas",
      ];

      const linhas = filtrados.map((item) => {
        const rec = item.recepcoes?.[0];
        const mosto = item.analisesMosto?.[0];
        const vin = item.vinificacoes?.[0];
        const vinho = item.analisesVinho?.[0];

        const dtRecFmt = rec?.dataRecepcao
          ? new Date(rec.dataRecepcao).toLocaleDateString("pt-BR", {
              timeZone: "UTC",
            })
          : "N/A";

        const mostoTxt = mosto
          ? `• Bx: ${Number(mosto.brix).toFixed(1)}\n• pH: ${Number(mosto.ph).toFixed(2)}\n• ATT: ${mosto.att}\n• Rt: ${mosto.ratio}`
          : "N/A";

        const vinTxt = vin
          ? `• TQ: ${vin.tanqueVol}\n• T: ${vin.tempC}°C\n• D: ${vin.densidade}`
          : "N/A";

        const procTxt = vin
          ? `• Remont: ${vin.remontagem}\n• Trasf: ${vin.trasfega}\n• Lev: ${vin.leveduraClarificante}`
          : "N/A";

        const vinhoTxt = vinho
          ? `• Alc: ${Number(vinho.alcool).toFixed(2)}%\n• Aç: ${vinho.acucar}g/L\n• SO2 L: ${vinho.so2Livre}mg/L\n• Cor: ${vinho.cor620}`
          : "N/A";

        return [
          `${dtRecFmt}\n${rec?.produtor || "N/A"}\nVar: ${rec?.variedade || "N/A"}`,

          mostoTxt,

          vinTxt,

          procTxt,

          vinhoTxt,

          `Ana: ${item.assinaturaAnalista || "-"}\nGer: ${item.assinaturaGerencia || "-"}`,
        ];
      });

      const pdfBlob = await gerarRelatorioPDF({
        titulo: "Laudo de Controle de Vinificação e Adega",
        subtitulo: `Acompanhamento Técnico de Fermentação e Estabilização Enológica (${linhas.length} lotes)`,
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
        modulo: "WINE_VINIFICATION",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: usuarioLogado.id,
        extensao: "pdf",
      });

      alert("✅ Laudo de Vinificação assinado e salvo no histórico!");
    } catch (error) {
      console.error("Erro PDF Vinificação:", error);
      alert("Falha ao gerar o laudo técnico de adega.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const { utils, write } = await import("xlsx");

      const dadosExcel = filtrados.map((item) => {
        const rec = item.recepcoes?.[0];
        const mosto = item.analisesMosto?.[0];
        const vin = item.vinificacoes?.[0];
        const vinho = item.analisesVinho?.[0];

        return {
          Data_Recepcao: rec?.dataRecepcao || "N/A",
          Produtor: rec?.produtor || "N/A",
          Variedade: rec?.variedade || "N/A",
          Brix_Mosto: mosto?.brix || "-",
          pH_Mosto: mosto?.ph || "-",
          ATT_Mosto: mosto?.att || "-",
          Ratio_Mosto: mosto?.ratio || "-",
          Tanque: vin?.tanqueVol || "-",
          Temp_Vinificacao_C: vin?.tempC || "-",
          Densidade_Vinificacao: vin?.densidade || "-",
          Remontagem: vin?.remontagem || "-",
          Trasfega: vin?.trasfega || "-",
          Levedura_Clarificante: vin?.leveduraClarificante || "-",
          Alcool_Vinho_Final_Pct: vinho?.alcool || "-",
          Acucar_Vinho_Final_GL: vinho?.acucar || "-",
          SO2_Livre_Vinho_Final: vinho?.so2Livre || "-",
          Cor_620nm: vinho?.cor620 || "-",
          Analista: item.assinaturaAnalista,
          Gerencia: item.assinaturaGerencia || "-",
          Data_Registro: new Date(item.createdAt).toLocaleString("pt-BR"),
        };
      });

      const ws = utils.json_to_sheet(dadosExcel);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "VinificacaoAdega");

      const excelBuffer = write(wb, { bookType: "xlsx", type: "array" });
      const base64data = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${Buffer.from(excelBuffer).toString("base64")}`;

      await api.post("/reports", {
        modulo: "WINE_VINIFICATION",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: 2,
        extensao: "xlsx",
      });

      alert("✅ Planilha de Vinificação (Excel) salva no histórico!");
    } catch (error) {
      console.error("Erro Excel Vinificação:", error);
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
              <div className="p-1.5 md:p-2 bg-purple-600 rounded-lg text-white shadow-sm shrink-0">
                <Wine size={20} className="md:w-6 md:h-6" />
              </div>
              <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                <span>CONTROLE DE</span>
                <span className="text-purple-600">VINIFICAÇÃO</span>
              </div>
            </h1>
            <p className="text-slate-500 text-[10px] md:text-xs font-bold uppercase tracking-widest mt-1">
              Monitoramento desde o mosto até a estabilização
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
            <RefreshCw size={16} className={loading ? "animate-spin text-purple-500" : "text-purple-500"} />
            <span className="md:inline">Atualizar</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <KpiCard
          title="Uvas Processadas"
          value={`${totalProcessado.toLocaleString("pt-BR")} Kg`}
          icon={<span className="text-purple-500 flex"><Grape /></span>}
        />
        <KpiCard
          title="Volume (Vinho Base)"
          value={`${totalVolume.toLocaleString("pt-BR")} L`}
          icon={<span className="text-fuchsia-500 flex"><Droplet /></span>}
        />
        <KpiCard
          title="Rendimento Médio"
          value={`${mediaRendimento}%`}
          icon={<span className="text-emerald-500 flex"><TrendingUp /></span>}
        />
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between h-full">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
              Lotes / Tanques Ativos
            </span>
            <div className="p-2 bg-white rounded-lg shadow-sm">
              <Database className="text-slate-600" size={16} />
            </div>
          </div>
          <p className="text-lg md:text-xl font-black text-slate-800 truncate tracking-tight">{lotesDeVinho} ativos</p>
        </div>
      </div>

      {/* FILTROS E CONTROLES */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center">
        
        {/* Toggles de View */}
        <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100 overflow-x-auto w-full xl:w-auto shrink-0">
          <button
            onClick={() => setViewMode("tabela")}
            className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
              viewMode === "tabela" ? "bg-white text-purple-700 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <TableIcon size={14} /> Diário de Adéga
          </button>
          <button
            onClick={() => setViewMode("graficos")}
            className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
              viewMode === "graficos" ? "bg-white text-purple-700 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <BarChart2 size={14} /> Análise Físico-Química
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
              placeholder="Produtor, Tanque, Variedade..."
              className="w-full pl-12 pr-4 py-3 md:py-2 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-purple-500 outline-none text-slate-700 font-bold text-sm h-full transition-all"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          {viewMode !== "graficos" && (
            <div className="flex gap-2 w-full md:w-auto mt-2 md:mt-0">
              <button
                onClick={handleExportPDF}
                disabled={isExporting}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-3 md:py-2 bg-purple-600 text-white text-xs uppercase font-black tracking-wider rounded-xl hover:bg-purple-700 transition-all shadow-sm active:scale-95 disabled:opacity-70"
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
          <RefreshCw className="animate-spin text-purple-500" size={40} />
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
                  <th className="px-6 py-4">Safra / Produtor</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-purple-400">Variedade & Volume</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-fuchsia-400">Identificação (Tanque)</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-emerald-400">Rendimento (%)</th>
                  <th className="px-6 py-4 border-l border-slate-800">Responsável / Enólogo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtrados.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest">
                      Nenhum lote de vinho encontrado.
                    </td>
                  </tr>
                ) : (
                  filtrados.map((item) => {
                    const isExpanded = linhasExpandidas.includes(item.id);
                    const rec = item.recepcoes?.[0];
                    const vin = item.vinificacoes?.[0];
                    const vinho = item.analisesVinho?.[0];

                    return (
                      <React.Fragment key={item.id}>
                        {/* --- LINHA PRINCIPAL --- */}
                        <tr
                          className={`hover:bg-purple-50/50 whitespace-nowrap transition-colors cursor-pointer ${isExpanded ? "bg-purple-50/30" : ""}`}
                          onClick={() => toggleRow(item.id)}
                        >
                          <td className="px-4 py-4">
                            <button className="text-slate-400 hover:text-purple-600 transition-colors focus:outline-none ml-2">
                              {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                            </button>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-black text-slate-800 text-sm uppercase">
                                {rec?.produtor || "-"}
                              </span>
                              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">
                                {rec?.dataRecepcao || "-"}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 border-l border-slate-100">
                            <div className="flex flex-col gap-1">
                              <span className="font-black text-purple-700 uppercase flex items-center gap-1.5 text-xs">
                                <Grape size={14} className="text-purple-500" /> {rec?.variedade || "-"}
                              </span>
                              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                                {rec?.pesoUvaKg || 0} Kg • {rec?.volumeL || 0} L
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 border-l border-slate-100">
                            <div className="flex items-center gap-2">
                              <Wine size={16} className="text-fuchsia-500" />
                              <div className="flex flex-col">
                                <span className="font-black text-fuchsia-700 text-sm uppercase">
                                  {vin?.tanqueVol || "Sem Tanque"}
                                </span>
                                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">
                                  {vin?.tempC || "-"} °C | Dens: {vin?.densidade || "-"}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 border-l border-slate-100">
                            <span className="font-black text-emerald-600 text-sm">
                              {rec?.rendimentoPct || 0}%
                            </span>
                          </td>
                          <td className="px-6 py-4 border-l border-slate-100">
                            <div className="flex flex-col gap-1">
                              <span className="font-bold text-slate-700 text-xs uppercase">
                                {item.assinaturaAnalista}
                              </span>
                              <span className="text-[10px] text-slate-400 font-bold tracking-widest uppercase flex items-center gap-1">
                                <User size={10} /> {getUsername(item.usuarioId)}
                              </span>
                            </div>
                          </td>
                        </tr>

                        {/* --- PAINEL EXPANDIDO (Detalhes) --- */}
                        {isExpanded && (
                          <tr className="bg-slate-50/80 border-b border-slate-200">
                            <td colSpan={6} className="p-0">
                              <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6 shadow-inner">
                                
                                {/* Coluna 1: Análise do Mosto */}
                                <div>
                                  <h4 className="text-[11px] font-black text-purple-700 uppercase tracking-widest mb-3 flex items-center gap-1.5 border-b border-purple-200 pb-2">
                                    <Grape size={14} /> Análise do Mosto
                                  </h4>
                                  <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 grid grid-cols-2 gap-3 text-[11px]">
                                    <div className="flex flex-col">
                                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Brix</span>
                                      <span className="font-black text-slate-800 text-sm">{item.analisesMosto?.[0]?.brix || "-"}</span>
                                    </div>
                                    <div className="flex flex-col">
                                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">pH</span>
                                      <span className="font-black text-slate-800 text-sm">{item.analisesMosto?.[0]?.ph || "-"}</span>
                                    </div>
                                    <div className="flex flex-col border-t border-slate-50 pt-2">
                                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">ATT</span>
                                      <span className="font-black text-slate-800 text-sm">{item.analisesMosto?.[0]?.att || "-"}</span>
                                    </div>
                                    <div className="flex flex-col border-t border-slate-50 pt-2">
                                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Ratio</span>
                                      <span className="font-black text-slate-800 text-sm">{item.analisesMosto?.[0]?.ratio || "-"}</span>
                                    </div>
                                  </div>
                                </div>

                                {/* Coluna 2: Processos em Tanque */}
                                <div>
                                  <h4 className="text-[11px] font-black text-fuchsia-700 uppercase tracking-widest mb-3 flex items-center gap-1.5 border-b border-fuchsia-200 pb-2">
                                    <Activity size={14} /> Processos em Tanque
                                  </h4>
                                  <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm text-[11px] space-y-3">
                                    <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                                      <span className="font-bold text-slate-500 uppercase tracking-wider">Remontagem</span>
                                      <span className="font-black text-slate-800">{vin?.remontagem || "-"}</span>
                                    </div>
                                    <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                                      <span className="font-bold text-slate-500 uppercase tracking-wider">Trasfega</span>
                                      <span className="font-black text-slate-800">{vin?.trasfega || "-"}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                      <span className="font-bold text-slate-500 uppercase tracking-wider">Tanque Atual</span>
                                      <span className="font-black text-fuchsia-700 bg-fuchsia-50 px-2 py-0.5 rounded">{vin?.tanqueVol || "-"}</span>
                                    </div>
                                  </div>
                                </div>

                                {/* Coluna 3: Vinho Final */}
                                <div>
                                  <h4 className="text-[11px] font-black text-rose-600 uppercase tracking-widest mb-3 flex items-center gap-1.5 border-b border-rose-200 pb-2">
                                    <Wine size={14} /> Análise Vinho Final
                                  </h4>
                                  <div className="bg-rose-50 p-4 rounded-xl border border-rose-100 shadow-sm text-[11px] grid grid-cols-2 gap-3 text-rose-900">
                                    <div className="flex flex-col">
                                      <span className="text-[9px] font-black text-rose-500 uppercase tracking-widest">Álcool</span>
                                      <span className="font-black text-rose-700 text-sm">{vinho?.alcool ? `${vinho.alcool}%` : "-"}</span>
                                    </div>
                                    <div className="flex flex-col">
                                      <span className="text-[9px] font-black text-rose-500 uppercase tracking-widest">Açúcar</span>
                                      <span className="font-black text-rose-700 text-sm">{vinho?.acucar || "-"}</span>
                                    </div>
                                    <div className="flex flex-col border-t border-rose-200/50 pt-2">
                                      <span className="text-[9px] font-black text-rose-500 uppercase tracking-widest">SO2 Livre</span>
                                      <span className="font-black text-rose-700 text-sm">{vinho?.so2Livre || "-"}</span>
                                    </div>
                                    <div className="flex flex-col border-t border-rose-200/50 pt-2">
                                      <span className="text-[9px] font-black text-rose-500 uppercase tracking-widest">Cor (620)</span>
                                      <span className="font-black text-rose-700 text-sm">{vinho?.cor620 || "-"}</span>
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
                  Nenhum lote de vinho encontrado.
               </div>
            ) : (
                filtrados.map((item) => {
                   const isExpanded = linhasExpandidas.includes(item.id);
                   const rec = item.recepcoes?.[0];
                   const vin = item.vinificacoes?.[0];
                   const vinho = item.analisesVinho?.[0];

                   return (
                     <div key={item.id} className={`bg-white p-4 rounded-xl border shadow-sm transition-all ${isExpanded ? "border-purple-300 ring-2 ring-purple-50" : "border-slate-200"}`}>
                        
                        {/* Header do Card Mobile (Sempre Visível) */}
                        <div className="flex justify-between items-start border-b border-slate-50 pb-3 cursor-pointer" onClick={() => toggleRow(item.id)}>
                           <div className="flex items-center gap-3">
                              <div className="p-2 bg-purple-100 text-purple-600 rounded-lg shrink-0">
                                 <Grape size={20} />
                              </div>
                              <div>
                                 <span className="font-black text-slate-800 text-sm uppercase leading-none block">
                                    {rec?.produtor || "-"}
                                 </span>
                                 <span className="text-[9px] font-bold text-slate-400 uppercase mt-1 tracking-wider block">
                                    {rec?.dataRecepcao || "-"}
                                 </span>
                              </div>
                           </div>
                           <div className="flex flex-col items-end gap-2 shrink-0">
                              <button className="text-slate-400 hover:text-purple-600 focus:outline-none bg-slate-50 p-1 rounded-full">
                                 {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                              </button>
                           </div>
                        </div>

                        {/* Resumo Principal (Sempre Visível) */}
                        <div className="grid grid-cols-2 gap-2 pt-3" onClick={() => !isExpanded && toggleRow(item.id)}>
                           <div className="bg-slate-50/50 p-2.5 rounded-lg border border-slate-100 flex flex-col justify-center">
                              <span className="text-[9px] font-black text-purple-600 uppercase tracking-widest mb-1 truncate">{rec?.variedade || "-"}</span>
                              <span className="font-bold text-slate-700 text-xs uppercase">{rec?.pesoUvaKg || 0} Kg / {rec?.volumeL || 0} L</span>
                           </div>
                           <div className="bg-fuchsia-50/50 p-2.5 rounded-lg border border-fuchsia-100 flex flex-col justify-center items-end">
                              <span className="text-[9px] font-black text-fuchsia-700 uppercase tracking-widest mb-1">Tanque</span>
                              <span className="font-black text-fuchsia-600 text-sm">{vin?.tanqueVol || "-"}</span>
                           </div>
                        </div>

                        {/* Área Expandida (Detalhes) */}
                        {isExpanded && (
                           <div className="mt-4 pt-4 border-t border-slate-100 space-y-4 animate-in fade-in duration-200">
                              
                              {/* Análise do Mosto */}
                              <div>
                                 <p className="text-[8px] font-black text-purple-600 uppercase tracking-widest mb-2 flex items-center gap-1"><Grape size={10}/> Mosto Inicial</p>
                                 <div className="grid grid-cols-4 gap-2 text-[10px] text-center">
                                    <div className="bg-slate-50 border border-slate-100 rounded-lg p-1.5">
                                       <span className="block font-bold text-slate-400 uppercase text-[7px]">Brix</span>
                                       <span className="font-black text-slate-700">{item.analisesMosto?.[0]?.brix || "-"}</span>
                                    </div>
                                    <div className="bg-slate-50 border border-slate-100 rounded-lg p-1.5">
                                       <span className="block font-bold text-slate-400 uppercase text-[7px]">pH</span>
                                       <span className="font-black text-slate-700">{item.analisesMosto?.[0]?.ph || "-"}</span>
                                    </div>
                                    <div className="bg-slate-50 border border-slate-100 rounded-lg p-1.5">
                                       <span className="block font-bold text-slate-400 uppercase text-[7px]">ATT</span>
                                       <span className="font-black text-slate-700">{item.analisesMosto?.[0]?.att || "-"}</span>
                                    </div>
                                    <div className="bg-slate-50 border border-slate-100 rounded-lg p-1.5">
                                       <span className="block font-bold text-slate-400 uppercase text-[7px]">Ratio</span>
                                       <span className="font-black text-slate-700">{item.analisesMosto?.[0]?.ratio || "-"}</span>
                                    </div>
                                 </div>
                              </div>

                              {/* Vinho Final */}
                              <div className="bg-rose-50 p-3 rounded-xl border border-rose-100">
                                 <p className="text-[8px] font-black text-rose-600 uppercase tracking-widest mb-2 flex items-center gap-1"><Wine size={10}/> Vinho Final</p>
                                 <div className="grid grid-cols-2 gap-2 text-[10px]">
                                    <div className="flex justify-between">
                                      <span className="font-bold text-rose-400 uppercase text-[9px]">Álcool</span>
                                      <span className="font-black text-rose-700">{vinho?.alcool ? `${vinho.alcool}%` : "-"}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="font-bold text-rose-400 uppercase text-[9px]">Açúcar</span>
                                      <span className="font-black text-rose-700">{vinho?.acucar || "-"}</span>
                                    </div>
                                    <div className="flex justify-between border-t border-rose-200/50 pt-1">
                                      <span className="font-bold text-rose-400 uppercase text-[9px]">SO2 Liv.</span>
                                      <span className="font-black text-rose-700">{vinho?.so2Livre || "-"}</span>
                                    </div>
                                    <div className="flex justify-between border-t border-rose-200/50 pt-1">
                                      <span className="font-bold text-rose-400 uppercase text-[9px]">Cor</span>
                                      <span className="font-black text-rose-700">{vinho?.cor620 || "-"}</span>
                                    </div>
                                 </div>
                              </div>

                              {/* Processos e Assinatura */}
                              <div className="pt-2 border-t border-slate-50 flex justify-between items-center">
                                 <div className="space-y-1">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Processos</p>
                                    <span className="text-[9px] font-bold text-slate-600 block uppercase">Remontagem: {vin?.remontagem || "-"}</span>
                                    <span className="text-[9px] font-bold text-slate-600 block uppercase">Trasfega: {vin?.trasfega || "-"}</span>
                                 </div>
                                 <div className="text-right">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Enólogo / Resp.</p>
                                    <span className="font-bold text-slate-700 text-[10px] uppercase flex items-center justify-end gap-1 mt-0.5">
                                       <CheckSquare size={10} className="text-emerald-500" /> {item.assinaturaAnalista}
                                    </span>
                                 </div>
                              </div>

                           </div>
                        )}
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
            
            {/* Gráfico 1: Rendimento e Volume */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100 flex flex-col">
              <h3 className="font-black text-slate-800 mb-1 text-center text-sm uppercase tracking-wider">
                Evolução do Rendimento (%)
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 text-center">Aproveitamento de Mosto vs Vinho Final</p>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartRendimento}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="Tanque" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="left" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b' }} />
                  <Line yAxisId="left" type="monotone" name="Rendimento (%)" dataKey="Rendimento (%)" stroke="#10b981" strokeWidth={4} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                  <Line yAxisId="right" type="monotone" name="Volume (L)" dataKey="Volume Final (L)" stroke="#a855f7" strokeWidth={4} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            
            {/* Gráfico 2: Físico Quimica */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100 flex flex-col">
              <h3 className="font-black text-slate-800 mb-1 text-center text-sm uppercase tracking-wider">
                Físico-Química: Mosto vs Vinho
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 text-center">Brix Inicial vs Álcool Final por Tanque</p>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartFisicoQuimica}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="tanque" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b' }} />
                  <Bar name="Brix Inicial" dataKey="Brix do Mosto" fill="#94a3b8" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  <Bar name="Álcool Final" dataKey="Álcool (%) Final" fill="#e11d48" radius={[4, 4, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE HISTÓRICO DE LAUDOS */}
      {isHistoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 sm:p-6 text-slate-800">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-white">
              <h2 className="text-xl font-black text-slate-800 flex items-center gap-3">
                <div className="p-2 bg-purple-100 text-purple-600 rounded-lg">
                  <History size={20} />
                </div>
                Histórico de Laudos (Vinificação)
              </h2>
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto bg-slate-50/50">
              <HistoricoRelatorios modulo="WINE_VINIFICATION" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
