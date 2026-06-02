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
  Droplet,
  Package,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Beaker,
  FileText,
  CheckCircle2,
  User,
  Scale,
  Clock,
  Trash2,
  ShieldAlert,
  History,
  X,
  Flame,
  PackageOpen,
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

interface RecepcaoSweets {
  turno: string;
  produtor: string;
  fruta: string;
  variedade: string;
  horaIni: string;
  horaFim: string;
  pesoTotalKg: number | null;
  volPolpaKg: number | null;
  volDoceKg: number | null;
  totalPotes: number | null;
  totalCaixas: number | null;
}

interface IngredienteItem {
  variedadeMarca: string;
  fornecedor: string;
  pesoKg: number;
}

interface IngredientesSweets {
  fruta: IngredienteItem;
  agua: IngredienteItem;
  acucar: IngredienteItem;
  pectina: IngredienteItem;
  suco: IngredienteItem;
}

interface AnaliseItem {
  brix: number;
  acidez: number;
  relacao: number;
  ph: number;
}

interface AnalisesSweets {
  analiseFruta: AnaliseItem;
  analiseDoce: AnaliseItem;
}

interface PerdasProducaoSweets {
  perdaPontoPreto: number;
  perdaCorpoEstranho: number;
  perdaPoteQuebrado: number;
  perdaPoteContaminado: number;
  perdaTampaAmassada: number;
  perdaFaltaLote: string;
  perdaExtras: string;
}

interface EmbalagemItem {
  fornecedor: string;
  naoConforme: number;
  quebraEstoque: number;
}

interface PerdasEmbalagemSweets {
  potes: EmbalagemItem;
  tampas: EmbalagemItem;
  rotulos: EmbalagemItem;
}

interface SweetsData {
  id: number;
  usuarioId: number;
  data: string;
  loteProduto: string;
  observacoes: string;
  assinaturaResponsavel: string;
  horaIniEnvase: string;
  horaFimEnvase: string;
  horaIniPasteurizacao: string;
  horaFimPasteurizacao: string;
  recepcoes: RecepcaoSweets[];
  ingredientes: IngredientesSweets[];
  analises: AnalisesSweets[];
  perdasProducao: PerdasProducaoSweets[];
  perdasEmbalagem: PerdasEmbalagemSweets[];
}

export default function SweetsPage() {
  const [dados, setDados] = useState<SweetsData[]>([]);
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
      const res = await api.get("/sweets");
      setDados(res.data);
    } catch (err) {
      console.error("Erro ao buscar Produção de Doces:", err);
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
      const lote = item.loteProduto || "";
      const obs = item.observacoes || "";
      const user = getUsername(item.usuarioId) || "";

      const recepcaoStr = item.recepcoes?.[0]
        ? `${item.recepcoes[0].fruta} ${item.recepcoes[0].produtor}`
        : "";

      const matchTexto =
        lote.toLowerCase().includes(busca.toLowerCase()) ||
        obs.toLowerCase().includes(busca.toLowerCase()) ||
        user.toLowerCase().includes(busca.toLowerCase()) ||
        recepcaoStr.toLowerCase().includes(busca.toLowerCase());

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

  const calcularPerdasLote = (item: SweetsData) => {
    let perdasProd = 0;
    let perdasEmb = 0;
    item.perdasProducao?.forEach((p) => {
      perdasProd +=
        (p.perdaPontoPreto || 0) +
        (p.perdaCorpoEstranho || 0) +
        (p.perdaPoteQuebrado || 0) +
        (p.perdaPoteContaminado || 0) +
        (p.perdaTampaAmassada || 0);
    });
    item.perdasEmbalagem?.forEach((e) => {
      perdasEmb +=
        (e.potes?.naoConforme || 0) +
        (e.potes?.quebraEstoque || 0) +
        (e.tampas?.naoConforme || 0) +
        (e.tampas?.quebraEstoque || 0) +
        (e.rotulos?.naoConforme || 0) +
        (e.rotulos?.quebraEstoque || 0);
    });
    return {
      producao: perdasProd,
      embalagem: perdasEmb,
      total: perdasProd + perdasEmb,
    };
  };

  const totalPotesProduzidos = filtrados.reduce(
    (acc, i) => acc + (i.recepcoes?.[0]?.totalPotes || 0),
    0,
  );
  const pesoTotalProcessado = filtrados.reduce(
    (acc, i) => acc + (i.recepcoes?.[0]?.pesoTotalKg || 0),
    0,
  );
  const totalPerdasGerais = filtrados.reduce(
    (acc, i) => acc + calcularPerdasLote(i).total,
    0,
  );

  const chartRendimento = useMemo(() => {
    const ordenado = [...filtrados].sort(
      (a, b) => new Date(a.data).getTime() - new Date(b.data).getTime(),
    );
    return ordenado.map((item) => ({
      data: new Date(item.data).toLocaleDateString("pt-BR", {
        timeZone: "UTC",
        day: "2-digit",
        month: "2-digit",
      }),
      lote: item.loteProduto,
      "Peso Entrada (Kg)": item.recepcoes?.[0]?.pesoTotalKg || 0,
      "Potes Produzidos (Un.)": item.recepcoes?.[0]?.totalPotes || 0,
    }));
  }, [filtrados]);

  const chartQualidade = useMemo(() => {
    return filtrados.slice(0, 15).map((item) => {
      const uva = item.analises?.[0]?.analiseFruta;
      const doce = item.analises?.[0]?.analiseDoce;
      return {
        lote: item.loteProduto,
        "Brix Fruta": uva?.brix || 0,
        "Brix Doce": doce?.brix || 0,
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
        "Identificação\n(Lote / Data / Fruta)",
        "Formulação Técnica\n(Ingredientes / Pesos)",
        "Análise Físico-Química\n(Matéria-Prima vs. Doce)",
        "Produção e Envase\n(Volume / Envase)",
        "Controle de Avarias\n(Produção / Emb.)",
        "Responsável Técnico",
      ];

      const linhas = filtrados.map((item) => {
        const dtFmt = new Date(item.data).toLocaleDateString("pt-BR", {
          timeZone: "UTC",
        });

        const recepcao = item.recepcoes?.[0];
        const ing = item.ingredientes?.[0];
        const an = item.analises?.[0];
        const perdas = calcularPerdasLote(item);

        const ingredientesTxt = ing
          ? `• Fruta: ${ing.fruta.pesoKg}kg (${ing.fruta.fornecedor})\n• Açúcar: ${ing.acucar.pesoKg}kg\n• Pectina: ${ing.pectina.pesoKg}kg\n• Suco: ${ing.suco.pesoKg}kg`
          : "Sem registro de receita.";

        const analiseTxt = an
          ? `[FRUTA]\nBx: ${an.analiseFruta.brix.toFixed(1)} | pH: ${an.analiseFruta.ph.toFixed(2)}\n\n[DOCE]\nBx: ${an.analiseDoce.brix.toFixed(1)} | pH: ${an.analiseDoce.ph.toFixed(2)}`
          : "Sem análises registradas.";

        return [
          `Lote: ${item.loteProduto}\nData: ${dtFmt}\nFruta: ${recepcao?.fruta || "-"}`,

          ingredientesTxt,

          analiseTxt,

          `Polpa: ${recepcao?.volPolpaKg || 0}kg\nDoce: ${recepcao?.volDoceKg || 0}kg\nTotal: ${recepcao?.totalPotes || 0} potes`,

          `Prod: ${perdas.producao} un.\nEmb: ${perdas.embalagem} un.`,

          item.assinaturaResponsavel || getUsername(item.usuarioId),
        ];
      });

      const pdfBlob = await gerarRelatorioPDF({
        titulo: "Laudo de Produção de Doces e Geleias",
        subtitulo: `Relatório Consolidado de Cozinha, Envase e Rastreabilidade (${linhas.length} lotes)`,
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
        modulo: "SWEETS_CONTROL",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: usuarioLogado.id,
        extensao: "pdf",
      });

      alert("✅ Laudo de Doces e Geleias assinado e salvo no histórico!");
    } catch (error) {
      console.error("Erro PDF Doces:", error);
      alert("Falha ao gerar o laudo técnico de produção.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const { utils, write } = await import("xlsx");

      const dadosExcel = filtrados.map((item) => {
        const recepcao = item.recepcoes?.[0];
        const ing = item.ingredientes?.[0];
        const an = item.analises?.[0];
        const perdas = calcularPerdasLote(item);

        return {
          Data: new Date(item.data).toLocaleDateString("pt-BR", {
            timeZone: "UTC",
          }),
          Lote: item.loteProduto,
          Fruta_Tipo: recepcao?.fruta || "N/A",
          Forn_Fruta: ing?.fruta.fornecedor || "N/A",
          Peso_Fruta_Kg: ing?.fruta.pesoKg || 0,
          Peso_Acucar_Kg: ing?.acucar.pesoKg || 0,
          Peso_Pectina_Kg: ing?.pectina.pesoKg || 0,
          Peso_Suco_Kg: ing?.suco.pesoKg || 0,
          Brix_Fruta: an?.analiseFruta.brix || "-",
          pH_Fruta: an?.analiseFruta.ph || "-",
          Brix_Doce_Final: an?.analiseDoce.brix || "-",
          pH_Doce_Final: an?.analiseDoce.ph || "-",
          Vol_Polpa_Kg: recepcao?.volPolpaKg || 0,
          Vol_Doce_Pronto_Kg: recepcao?.volDoceKg || 0,
          Total_Potes_Envase: recepcao?.totalPotes || 0,
          Avarias_Producao: perdas.producao,
          Avarias_Embalagem: perdas.embalagem,
          Responsavel:
            item.assinaturaResponsavel || getUsername(item.usuarioId),
          Data_Sincronizacao: new Date(item.data).toLocaleString("pt-BR"),
        };
      });

      const ws = utils.json_to_sheet(dadosExcel);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "ProducaoDoces");

      const excelBuffer = write(wb, { bookType: "xlsx", type: "array" });
      const base64data = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${Buffer.from(excelBuffer).toString("base64")}`;

      await api.post("/reports", {
        modulo: "SWEETS_CONTROL",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: 2,
        extensao: "xlsx",
      });

      alert("✅ Planilha de Doces (Excel) salva no histórico!");
    } catch (error) {
      console.error("Erro Excel Doces:", error);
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
                <Flame size={20} className="md:w-6 md:h-6" />
              </div>
              <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                <span>COZINHA &</span>
                <span className="text-rose-600">ENVASE</span>
              </div>
            </h1>
            <p className="text-slate-500 text-[10px] md:text-xs font-bold uppercase tracking-widest mt-1">
              Controle de receitas, físico-química e perdas (Doces)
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
            <RefreshCw size={16} className={loading ? "animate-spin text-rose-500" : "text-rose-500"} />
            <span className="md:inline">Atualizar</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <KpiCard
          title="Lotes Fabricados"
          value={filtrados.length.toString()}
          icon={<span className="text-slate-600 flex"><Factory /></span>}
        />
        <KpiCard
          title="Fruta Processada"
          value={`${pesoTotalProcessado.toLocaleString("pt-BR")} Kg`}
          icon={<span className="text-emerald-500 flex"><Package /></span>}
        />
        <KpiCard
          title="Potes Produzidos"
          value={`${totalPotesProduzidos.toLocaleString("pt-BR")} un.`}
          icon={<span className="text-rose-500 flex"><PackageOpen /></span>}
        />
        <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100 shadow-sm flex flex-col justify-between h-full">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-black text-amber-700 uppercase tracking-widest">
              Perdas Acumuladas
            </span>
            <div className="p-2 bg-white rounded-lg shadow-sm">
              <AlertTriangle className="text-amber-500" size={16} />
            </div>
          </div>
          <p className="text-lg md:text-xl font-black text-amber-900 truncate tracking-tight">{totalPerdasGerais} avarias</p>
        </div>
      </div>

      {/* FILTROS E CONTROLES */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center">
        
        {/* Toggles de View */}
        <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100 overflow-x-auto w-full xl:w-auto shrink-0">
          <button
            onClick={() => setViewMode("tabela")}
            className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
              viewMode === "tabela" ? "bg-white text-rose-700 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <TableIcon size={14} /> Diário de Receitas
          </button>
          <button
            onClick={() => setViewMode("graficos")}
            className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
              viewMode === "graficos" ? "bg-white text-rose-700 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <BarChart2 size={14} /> Volume & Brix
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
              placeholder="Buscar lote, produto..."
              className="w-full pl-12 pr-4 py-3 md:py-2 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-rose-500 outline-none text-slate-700 font-bold text-sm h-full transition-all"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          {viewMode !== "graficos" && (
            <div className="flex gap-2 w-full md:w-auto mt-2 md:mt-0">
              <button
                onClick={handleExportPDF}
                disabled={isExporting}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-3 md:py-2 bg-rose-600 text-white text-xs uppercase font-black tracking-wider rounded-xl hover:bg-rose-700 transition-all shadow-sm active:scale-95 disabled:opacity-70"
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
          <RefreshCw className="animate-spin text-rose-500" size={40} />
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
                  <th className="px-6 py-4">Lote / Data</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-rose-400">Recebimento (Fruta)</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-emerald-400">Desempenho (Rend. Potes)</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-amber-400">Resumo de Perdas</th>
                  <th className="px-6 py-4 border-l border-slate-800">Responsável</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtrados.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest">
                      Nenhum lote encontrado.
                    </td>
                  </tr>
                ) : (
                  filtrados.map((item) => {
                    const isExpanded = linhasExpandidas.includes(item.id);
                    const perdas = calcularPerdasLote(item);

                    return (
                      <React.Fragment key={item.id}>
                        {/* --- LINHA PRINCIPAL --- */}
                        <tr
                          className={`hover:bg-rose-50/50 whitespace-nowrap transition-colors cursor-pointer ${isExpanded ? "bg-rose-50/30" : ""}`}
                          onClick={() => toggleRow(item.id)}
                        >
                          <td className="px-4 py-4">
                            <button className="text-slate-400 hover:text-rose-600 transition-colors focus:outline-none ml-2">
                              {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                            </button>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-black text-rose-600 text-sm uppercase">
                                Lote {item.loteProduto}
                              </span>
                              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">
                                {new Date(item.data).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 border-l border-slate-100">
                            <div className="flex flex-col gap-1">
                              <span className="font-bold text-slate-800 text-xs uppercase">
                                {item.recepcoes?.[0]?.fruta} <span className="text-[10px] font-bold text-slate-400">({item.recepcoes?.[0]?.variedade})</span>
                              </span>
                              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                                Forn: {item.recepcoes?.[0]?.produtor} | <strong className="text-rose-600">{item.recepcoes?.[0]?.pesoTotalKg} Kg</strong>
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 border-l border-slate-100">
                            <div className="flex items-center gap-2">
                              <PackageOpen size={16} className="text-emerald-500" />
                              <span className="font-black text-emerald-600 text-sm uppercase">
                                {item.recepcoes?.[0]?.totalPotes || 0} Potes
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 border-l border-slate-100">
                            <div className="flex items-center gap-2">
                              <AlertTriangle size={14} className={perdas.total > 0 ? "text-amber-500" : "text-slate-300"} />
                              <span className={`font-black text-xs uppercase tracking-wider ${perdas.total > 0 ? "text-amber-600" : "text-slate-400"}`}>
                                {perdas.total} avarias
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 border-l border-slate-100">
                            <div className="flex flex-col gap-1">
                              <span className="font-bold text-slate-700 text-xs uppercase">
                                {item.assinaturaResponsavel}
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
                                
                                {/* Coluna 1: Formulação */}
                                <div className="space-y-4">
                                  <div>
                                    <h4 className="text-[11px] font-black text-slate-600 uppercase tracking-widest mb-3 flex items-center gap-1.5 border-b border-slate-200 pb-2">
                                      <Scale size={14} /> Ficha de Formulação
                                    </h4>
                                    <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 space-y-3 text-[11px]">
                                      <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                                        <span className="font-bold text-slate-500 uppercase tracking-wider">Fruta</span>
                                        <span className="font-black text-slate-800 text-xs">{item.ingredientes?.[0]?.fruta?.pesoKg} Kg</span>
                                      </div>
                                      <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                                        <span className="font-bold text-slate-500 uppercase tracking-wider">Açúcar</span>
                                        <span className="font-black text-slate-800 text-xs">{item.ingredientes?.[0]?.acucar?.pesoKg} Kg</span>
                                      </div>
                                      <div className="flex justify-between items-center">
                                        <span className="font-bold text-slate-500 uppercase tracking-wider">Pectina</span>
                                        <span className="font-black text-slate-800 text-xs">{item.ingredientes?.[0]?.pectina?.pesoKg} Kg</span>
                                      </div>
                                    </div>
                                  </div>

                                  <div>
                                    <h4 className="text-[11px] font-black text-slate-600 uppercase tracking-widest mb-3 flex items-center gap-1.5 border-b border-slate-200 pb-2 mt-4">
                                      <Clock size={14} /> Cronograma (Pasteurização)
                                    </h4>
                                    <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm text-[11px] font-bold text-slate-600 flex items-center justify-between">
                                      <span className="uppercase tracking-wider">Tempo de Processo</span>
                                      <span className="font-black text-rose-600 bg-rose-50 px-2 py-1 rounded-lg">⏱ {item.horaIniPasteurizacao} às {item.horaFimPasteurizacao}</span>
                                    </div>
                                  </div>
                                </div>

                                {/* Coluna 2: Controle de Qualidade */}
                                <div>
                                  <h4 className="text-[11px] font-black text-rose-600 uppercase tracking-widest mb-3 flex items-center gap-1.5 border-b border-rose-100 pb-2">
                                    <Beaker size={14} /> Controle de Qualidade
                                  </h4>
                                  <div className="space-y-3">
                                    <div className="bg-slate-500 p-4 rounded-xl border border-slate-800 text-white shadow-sm">
                                      <p className="font-black text-[10px] border-b border-slate-600 pb-2 mb-2 uppercase tracking-widest text-slate-300 flex items-center justify-between">
                                        <span>Fruta Bruta</span> <Flame size={14} className="text-amber-500"/>
                                      </p>
                                      <div className="flex justify-between text-xs font-bold">
                                        <span>Brix: <span className="text-white">{item.analises?.[0]?.analiseFruta?.brix}</span></span>
                                        <span>pH: <span className="text-white">{item.analises?.[0]?.analiseFruta?.ph}</span></span>
                                      </div>
                                    </div>
                                    <div className="bg-rose-50 p-4 rounded-xl border border-rose-100 text-rose-900 shadow-sm">
                                      <p className="font-black text-[10px] border-b border-rose-200 pb-2 mb-2 uppercase tracking-widest text-rose-600 flex items-center justify-between">
                                        <span>Produto Acabado</span> <Package size={14} className="text-rose-500"/>
                                      </p>
                                      <div className="flex justify-between text-xs font-bold">
                                        <span>Brix: <span className="text-rose-900">{item.analises?.[0]?.analiseDoce?.brix}</span></span>
                                        <span>pH: <span className="text-rose-900">{item.analises?.[0]?.analiseDoce?.ph}</span></span>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Coluna 3: Perdas */}
                                <div>
                                  <h4 className="text-[11px] font-black text-amber-600 uppercase tracking-widest mb-3 flex items-center gap-1.5 border-b border-amber-100 pb-2">
                                    <Trash2 size={14} /> Perdas de Produção
                                  </h4>
                                  <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm space-y-3 text-[11px]">
                                    <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                                      <span className="font-bold text-slate-500 uppercase tracking-wider">Ponto Preto</span>
                                      <span className={`font-black text-xs ${item.perdasProducao?.[0]?.perdaPontoPreto > 0 ? "text-amber-600" : "text-slate-800"}`}>
                                        {item.perdasProducao?.[0]?.perdaPontoPreto || 0} un.
                                      </span>
                                    </div>
                                    <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                                      <span className="font-bold text-slate-500 uppercase tracking-wider">Corpo Estranho</span>
                                      <span className={`font-black text-xs ${item.perdasProducao?.[0]?.perdaCorpoEstranho > 0 ? "text-amber-600" : "text-slate-800"}`}>
                                        {item.perdasProducao?.[0]?.perdaCorpoEstranho || 0} un.
                                      </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                      <span className="font-bold text-slate-500 uppercase tracking-wider">Pote Quebrado</span>
                                      <span className={`font-black text-xs ${item.perdasProducao?.[0]?.perdaPoteQuebrado > 0 ? "text-rose-600" : "text-slate-800"}`}>
                                        {item.perdasProducao?.[0]?.perdaPoteQuebrado || 0} un.
                                      </span>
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
                  Nenhum lote encontrado.
               </div>
            ) : (
                filtrados.map((item) => {
                   const perdas = calcularPerdasLote(item);
                   const isExpanded = linhasExpandidas.includes(item.id);

                   return (
                     <div key={item.id} className={`bg-white p-4 rounded-xl border shadow-sm transition-all ${isExpanded ? "border-rose-300 ring-2 ring-rose-50" : "border-slate-200"}`}>
                        
                        {/* Header do Card Mobile (Sempre Visível) */}
                        <div className="flex justify-between items-start border-b border-slate-50 pb-3 cursor-pointer" onClick={() => toggleRow(item.id)}>
                           <div className="flex items-center gap-3">
                              <div className="p-2 bg-rose-100 text-rose-600 rounded-lg shrink-0">
                                 <Factory size={20} />
                              </div>
                              <div>
                                 <span className="font-black text-slate-800 text-sm uppercase leading-none block">
                                    Lote {item.loteProduto}
                                 </span>
                                 <span className="text-[9px] font-bold text-slate-400 uppercase mt-1 tracking-wider block">
                                    {new Date(item.data).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                                 </span>
                              </div>
                           </div>
                           <div className="flex flex-col items-end gap-2 shrink-0">
                              <button className="text-slate-400 hover:text-rose-600 focus:outline-none bg-slate-50 p-1 rounded-full">
                                 {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                              </button>
                           </div>
                        </div>

                        {/* Resumo Principal (Sempre Visível) */}
                        <div className="grid grid-cols-2 gap-2 pt-3" onClick={() => !isExpanded && toggleRow(item.id)}>
                           <div className="bg-slate-50/50 p-2.5 rounded-lg border border-slate-100 flex flex-col justify-center">
                              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1 truncate">{item.recepcoes?.[0]?.fruta}</span>
                              <span className="font-bold text-slate-700 text-xs uppercase">{item.recepcoes?.[0]?.pesoTotalKg} Kg</span>
                           </div>
                           <div className="bg-emerald-50/50 p-2.5 rounded-lg border border-emerald-100 flex flex-col justify-center items-end">
                              <span className="text-[9px] font-black text-emerald-700 uppercase tracking-widest mb-1">Rendimento</span>
                              <span className="font-black text-emerald-600 text-sm flex items-center gap-1"><PackageOpen size={12}/> {item.recepcoes?.[0]?.totalPotes || 0} un.</span>
                           </div>
                        </div>

                        {/* Área Expandida (Detalhes) */}
                        {isExpanded && (
                           <div className="mt-4 pt-4 border-t border-slate-100 space-y-4 animate-in fade-in duration-200">
                              
                              {/* Formulação */}
                              <div>
                                 <p className="text-[8px] font-black text-rose-600 uppercase tracking-widest mb-2 flex items-center gap-1"><Scale size={10}/> Formulação</p>
                                 <div className="grid grid-cols-3 gap-2 text-[10px] text-center">
                                    <div className="bg-slate-50 border border-slate-100 rounded-lg p-1.5">
                                       <span className="block font-bold text-slate-400 uppercase text-[8px]">Fruta</span>
                                       <span className="font-black text-slate-700">{item.ingredientes?.[0]?.fruta?.pesoKg} Kg</span>
                                    </div>
                                    <div className="bg-slate-50 border border-slate-100 rounded-lg p-1.5">
                                       <span className="block font-bold text-slate-400 uppercase text-[8px]">Açúcar</span>
                                       <span className="font-black text-slate-700">{item.ingredientes?.[0]?.acucar?.pesoKg} Kg</span>
                                    </div>
                                    <div className="bg-slate-50 border border-slate-100 rounded-lg p-1.5">
                                       <span className="block font-bold text-slate-400 uppercase text-[8px]">Pectina</span>
                                       <span className="font-black text-slate-700">{item.ingredientes?.[0]?.pectina?.pesoKg} Kg</span>
                                    </div>
                                 </div>
                              </div>

                              {/* Controle de Qualidade */}
                              <div className="grid grid-cols-2 gap-2">
                                 <div className="bg-slate-700 p-2.5 rounded-lg border border-slate-800 text-white">
                                    <p className="font-black text-[8px] border-b border-white/20 pb-1.5 mb-1.5 uppercase tracking-widest text-slate-300">Fruta Bruta</p>
                                    <div className="flex justify-between text-[10px] font-bold">
                                       <span>Bx: {item.analises?.[0]?.analiseFruta?.brix}</span>
                                       <span>pH: {item.analises?.[0]?.analiseFruta?.ph}</span>
                                    </div>
                                 </div>
                                 <div className="bg-rose-50 p-2.5 rounded-lg border border-rose-100 text-rose-900">
                                    <p className="font-black text-[8px] border-b border-rose-200 pb-1.5 mb-1.5 uppercase tracking-widest text-rose-600">Produto Acabado</p>
                                    <div className="flex justify-between text-[10px] font-bold">
                                       <span>Bx: {item.analises?.[0]?.analiseDoce?.brix}</span>
                                       <span>pH: {item.analises?.[0]?.analiseDoce?.ph}</span>
                                    </div>
                                 </div>
                              </div>

                              {/* Perdas */}
                              <div>
                                 <p className="text-[8px] font-black text-amber-600 uppercase tracking-widest mb-2 flex items-center gap-1"><Trash2 size={10}/> Perdas Produção</p>
                                 <div className="grid grid-cols-3 gap-2 text-[9px] text-center font-bold text-slate-600">
                                    <div className="bg-amber-50/50 border border-amber-100 rounded-lg p-1.5">
                                       <span className="block text-slate-500 mb-0.5">Ponto Preto</span>
                                       <span className="text-amber-700">{item.perdasProducao?.[0]?.perdaPontoPreto || 0}</span>
                                    </div>
                                    <div className="bg-amber-50/50 border border-amber-100 rounded-lg p-1.5">
                                       <span className="block text-slate-500 mb-0.5">Corpo Estr.</span>
                                       <span className="text-amber-700">{item.perdasProducao?.[0]?.perdaCorpoEstranho || 0}</span>
                                    </div>
                                    <div className="bg-rose-50/50 border border-rose-100 rounded-lg p-1.5">
                                       <span className="block text-rose-500 mb-0.5">Pote Queb.</span>
                                       <span className="text-rose-700">{item.perdasProducao?.[0]?.perdaPoteQuebrado || 0}</span>
                                    </div>
                                 </div>
                              </div>

                              {/* Pasteurização e Assinatura */}
                              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 flex flex-col gap-2">
                                 <div className="flex justify-between items-center text-[10px]">
                                    <span className="font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1"><Clock size={12}/> Pasteurização</span>
                                    <span className="font-black text-slate-700 font-mono bg-white px-2 py-0.5 rounded border border-slate-200">
                                       {item.horaIniPasteurizacao} - {item.horaFimPasteurizacao}
                                    </span>
                                 </div>
                                 <div className="flex justify-between items-center text-[10px] pt-2 border-t border-slate-200/50">
                                    <span className="font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1"><CheckSquare size={12}/> Responsável</span>
                                    <span className="font-black text-slate-700 uppercase">
                                       {item.assinaturaResponsavel}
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
            
            {/* Gráfico 1: Volume */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100 flex flex-col">
              <h3 className="font-black text-slate-800 mb-1 text-center text-sm uppercase tracking-wider">
                Evolução do Volume (Massa vs Potes)
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 text-center">Conversão de matéria-prima em produto final</p>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartRendimento}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="data" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="left" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b' }} />
                  <Line yAxisId="left" type="monotone" name="Massa Entrada (Kg)" dataKey="Peso Entrada (Kg)" stroke="#94a3b8" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                  <Line yAxisId="right" type="monotone" name="Potes (Un.)" dataKey="Potes Produzidos (Un.)" stroke="#e11d48" strokeWidth={4} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            
            {/* Gráfico 2: Brix */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100 flex flex-col">
              <h3 className="font-black text-slate-800 mb-1 text-center text-sm uppercase tracking-wider">
                Concentração de Açúcar (Brix) por Lote
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 text-center">Controle Físico-Químico da Receita</p>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartQualidade}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="lote" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: '#fff1f2' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b' }} />
                  <Bar name="Brix Fruta" dataKey="Brix Fruta" fill="#94a3b8" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  <Bar name="Brix Doce" dataKey="Brix Doce" fill="#e11d48" radius={[4, 4, 0, 0]} maxBarSize={40} />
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
                <div className="p-2 bg-rose-100 text-rose-600 rounded-lg">
                  <History size={20} />
                </div>
                Histórico de Laudos (Doces)
              </h2>
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto bg-slate-50/50">
              <HistoricoRelatorios modulo="SWEETS_CONTROL" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
