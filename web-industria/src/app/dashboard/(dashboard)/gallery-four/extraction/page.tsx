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
  ChevronDown,
  ChevronUp,
  Beaker,
  FileText,
  CheckCircle2,
  User,
  Database,
  Settings2,
  History,
  X,
  CheckSquare,
  PackageOpen,
  TrendingUp,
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

interface TemperaturaExtracao {
  id: number;
  etapa: string;
  tempIni: number;
  tempFim: number;
  horaIni: string;
  horaFim: string;
}

interface AnaliseExtracao {
  id: number;
  tipo: string;
  brix: number;
  acidez: number;
  relacao: number;
  ph: number;
  densidade: number;
}

interface TamborExtracao {
  id: number;
  numero: string;
  volumeL: number;
}

interface ExtractionControlData {
  id: number;
  usuarioId: number;
  anoMes: string;
  dataRecepcao: string;
  produtor: string;
  area: string;
  variedade: string;
  qtdCaixas: number;
  pesoTotalKg: number;
  horaIniExtracao: string;
  horaFimExtracao: string;
  rendimentoLiqPct: number;
  enzimaTipo: string;
  enzimaFornecedor: string;
  enzimaTotalMl: number;
  bagLote: string;
  bagFornecedor: string;
  bagNaoConforme: number;
  observacao: string;
  assinaturaAnalista: string;
  assinaturaGerencia: string;
  temperaturas: TemperaturaExtracao[];
  analises: AnaliseExtracao[];
  tambores: TamborExtracao[];
}

export default function ExtractionControlPage() {
  const [dados, setDados] = useState<ExtractionControlData[]>([]);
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
      const res = await api.get("/extraction");
      setDados(res.data);
    } catch (err) {
      console.error("Erro ao buscar Controle de Extração:", err);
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
      const produtor = item.produtor || "";
      const variedade = item.variedade || "";
      const obs = item.observacao || "";
      const user = getUsername(item.usuarioId) || "";

      const matchTexto =
        produtor.toLowerCase().includes(busca.toLowerCase()) ||
        variedade.toLowerCase().includes(busca.toLowerCase()) ||
        obs.toLowerCase().includes(busca.toLowerCase()) ||
        user.toLowerCase().includes(busca.toLowerCase());

      let matchData = true;
      if (item.dataRecepcao) {
        const dataApenasStr = item.dataRecepcao.split("T")[0];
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

  const pesoTotal = filtrados.reduce((acc, i) => acc + (i.pesoTotalKg || 0), 0);
  const caixasTotais = filtrados.reduce(
    (acc, i) => acc + (i.qtdCaixas || 0),
    0,
  );
  const rendimentoMedio =
    filtrados.length > 0
      ? (
          filtrados.reduce((acc, i) => acc + (i.rendimentoLiqPct || 0), 0) /
          filtrados.length
        ).toFixed(1)
      : "0";

  const volumeExtraidoTotal = filtrados.reduce((acc, item) => {
    return (
      acc + (item.tambores?.reduce((sum, t) => sum + (t.volumeL || 0), 0) || 0)
    );
  }, 0);

  const chartRendimentoEPeso = useMemo(() => {
    const ordenado = [...filtrados].sort(
      (a, b) =>
        new Date(a.dataRecepcao).getTime() - new Date(b.dataRecepcao).getTime(),
    );
    return ordenado.map((item) => ({
      data: new Date(item.dataRecepcao).toLocaleDateString("pt-BR", {
        timeZone: "UTC",
        day: "2-digit",
        month: "2-digit",
      }),
      produtor: item.produtor,
      "Rendimento (%)": item.rendimentoLiqPct,
      "Peso (Kg)": item.pesoTotalKg,
    }));
  }, [filtrados]);

  const chartBrix = useMemo(() => {
    return filtrados.slice(0, 15).map((item) => {
      const analiseUva = item.analises?.find((a) => a.tipo === "UVA");
      const analiseSuco = item.analises?.find((a) => a.tipo === "SUCO");
      return {
        label: `${item.produtor} (${new Date(item.dataRecepcao).toLocaleDateString("pt-BR", { timeZone: "UTC", day: "2-digit", month: "2-digit" })})`,
        "Brix Uva": analiseUva?.brix || 0,
        "Brix Suco": analiseSuco?.brix || 0,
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
        "Identificação\n(Data/Produtor/Var)",
        "Rendimento\n(Peso/Vol/Ext)",
        "Curva Térmica\n(Etapa/Temp/Horário)",
        "Análise Qualitativa\n(Uva vs. Suco)",
        "Envase Primário\n(Tambores / Bags / Enz)",
        "Assinaturas/Obs",
      ];

      const linhas = filtrados.map((item) => {
        const dataFmt = new Date(item.dataRecepcao).toLocaleDateString(
          "pt-BR",
          { timeZone: "UTC" },
        );

        const tempsTxt =
          item.temperaturas?.length > 0
            ? item.temperaturas
                .map(
                  (t: any) =>
                    `• ${t.etapa}:\n  ${t.tempIni}°C a ${t.tempFim}°C (${t.horaIni}-${t.horaFim})`,
                )
                .join("\n\n")
            : "Nenhum registro térmico.";

        const analisesTxt =
          item.analises?.length > 0
            ? item.analises
                .map(
                  (an: any) =>
                    `[${an.tipo}]\nBx:${an.brix} | pH:${an.ph} | Ac:${an.acidez}\nRt:${an.relacao} | Ds:${an.densidade}`,
                )
                .join("\n\n")
            : "Sem análises registradas.";

        const tamboresQtd = item.tambores?.length || 0;
        const tamboresVol =
          item.tambores?.reduce((sum: number, t: any) => sum + t.volumeL, 0) ||
          0;

        const enzimaBagTxt = `Bag: Lote ${item.bagLote}\nForn: ${item.bagFornecedor}\nNC: ${item.bagNaoConforme}\nEnzima: ${item.enzimaTipo} (${item.enzimaTotalMl}mL)`;

        return [
          `${dataFmt}\n${item.produtor}\nVar: ${item.variedade}\nÁrea: ${item.area}`,

          `${item.pesoTotalKg.toLocaleString("pt-BR")} Kg\n${item.qtdCaixas} cx\n${item.rendimentoLiqPct}% Rend.\nExt: ${item.horaIniExtracao}-${item.horaFimExtracao}`,

          tempsTxt,

          analisesTxt,

          `${tamboresQtd} Tambores (${tamboresVol}L)\n\n${enzimaBagTxt}`,

          `QA: ${item.assinaturaAnalista}\nGer: ${item.assinaturaGerencia || "-"}\n\nObs: ${item.observacao || "N/A"}`,
        ];
      });

      const pdfBlob = await gerarRelatorioPDF({
        titulo: "Laudo de Controle de Extração e Envase Primário",
        subtitulo: `Relatório Consolidado de Rendimento e Qualidade Industrial (${linhas.length} lotes)`,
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
        modulo: "EXTRACTION_CONTROL",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: usuarioLogado.id,
        extensao: "pdf",
      });

      alert("✅ Relatório de Extração assinado e salvo no histórico!");
    } catch (error) {
      console.error("Erro PDF Extração:", error);
      alert("Falha ao gerar o laudo consolidado de extração.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const { utils, write } = await import("xlsx");

      const dadosExcel = filtrados.map((item) => {
        const tempsStr =
          item.temperaturas
            ?.map((t: any) => `${t.etapa}(${t.tempIni}-${t.tempFim}°C)`)
            .join(" | ") || "N/A";

        const anUva = item.analises?.find((a: any) => a.tipo === "UVA");
        const anSuco = item.analises?.find((a: any) => a.tipo === "SUCO");

        return {
          Data_Recepcao: new Date(item.dataRecepcao).toLocaleDateString(
            "pt-BR",
            { timeZone: "UTC" },
          ),
          Produtor: item.produtor,
          Variedade: item.variedade,
          Area: item.area,
          Peso_Uva_Kg: item.pesoTotalKg,
          Qtd_Caixas: item.qtdCaixas,
          Rendimento_Liq_Pct: item.rendimentoLiqPct,
          Hora_Inicio_Extracao: item.horaIniExtracao,
          Hora_Fim_Extracao: item.horaFimExtracao,
          Curva_Termica: tempsStr,
          Brix_Uva: anUva?.brix || "-",
          pH_Uva: anUva?.ph || "-",
          Brix_Suco: anSuco?.brix || "-",
          pH_Suco: anSuco?.ph || "-",
          Densidade_Suco: anSuco?.densidade || "-",
          Qtd_Tambores: item.tambores?.length || 0,
          Volume_Total_L:
            item.tambores?.reduce(
              (sum: number, t: any) => sum + t.volumeL,
              0,
            ) || 0,
          Lote_Bag: item.bagLote,
          Fornecedor_Bag: item.bagFornecedor,
          Enzima_Tipo: item.enzimaTipo,
          Enzima_mL: item.enzimaTotalMl,
          Analista: item.assinaturaAnalista,
          Gerencia: item.assinaturaGerencia || "-",
          Observacao: item.observacao || "N/A",
        };
      });

      const ws = utils.json_to_sheet(dadosExcel);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "ControleExtração");

      const excelBuffer = write(wb, { bookType: "xlsx", type: "array" });
      const base64data = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${Buffer.from(excelBuffer).toString("base64")}`;

      await api.post("/reports", {
        modulo: "EXTRACTION_CONTROL",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: 2,
        extensao: "xlsx",
      });

      alert("✅ Planilha de Extração (Excel) salva no histórico!");
    } catch (error) {
      console.error("Erro Excel Extração:", error);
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
                <Factory size={20} className="md:w-6 md:h-6" />
              </div>
              <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                <span>CONTROLE DE</span>
                <span className="text-orange-600">EXTRAÇÃO</span>
              </div>
            </h1>
            <p className="text-slate-500 text-[10px] md:text-xs font-bold uppercase tracking-widest mt-1">
              Processamento, controle térmico e envase primário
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
            <RefreshCw
              size={16}
              className={
                loading ? "animate-spin text-orange-500" : "text-orange-500"
              }
            />
            <span className="md:inline">Atualizar</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <KpiCard
          title="Massa Processada"
          value={`${pesoTotal.toLocaleString("pt-BR")} Kg`}
          icon={
            <span className="text-orange-500 flex">
              <PackageOpen />
            </span>
          }
        />
        <KpiCard
          title="Rendimento Médio"
          value={`${rendimentoMedio}%`}
          icon={
            <span className="text-amber-500 flex">
              <TrendingUp />
            </span>
          }
        />
        <KpiCard
          title="Volume Extraído (Tambor)"
          value={`${volumeExtraidoTotal.toLocaleString("pt-BR")} L`}
          icon={
            <span className="text-blue-500 flex">
              <Droplet />
            </span>
          }
        />
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between h-full">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
              Lotes Extraídos
            </span>
            <div className="p-2 bg-white rounded-lg shadow-sm">
              <Database className="text-slate-600" size={16} />
            </div>
          </div>
          <p className="text-lg font-black text-slate-800 truncate tracking-tight">
            {filtrados.length} lotes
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
              viewMode === "tabela"
                ? "bg-white text-orange-700 shadow-sm border border-slate-200"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <TableIcon size={14} /> Diário de Extração
          </button>
          <button
            onClick={() => setViewMode("graficos")}
            className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
              viewMode === "graficos"
                ? "bg-white text-orange-700 shadow-sm border border-slate-200"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <BarChart2 size={14} /> Rendimento & Qualidade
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

          <div className="relative w-full md:w-64 shrink-0">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              size={18}
            />
            <input
              type="text"
              placeholder="Produtor, Variedade..."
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
          <p className="text-sm font-bold uppercase tracking-widest">
            Sincronizando Dados...
          </p>
        </div>
      ) : viewMode === "tabela" ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden w-full">
          {/* TABELA DESKTOP */}
          <div className="hidden md:block overflow-x-auto w-full">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-900 border-b border-slate-800">
                <tr className="text-[10px] uppercase font-black text-slate-400 tracking-widest whitespace-nowrap">
                  <th className="px-4 py-4 w-10"></th>
                  <th className="px-6 py-4">Data / Produtor</th>
                  <th className="px-6 py-4">
                    Massa Processada{" "}
                    <span className="text-[9px] opacity-70">(Cx / Kg)</span>
                  </th>
                  <th className="px-6 py-4 border-l border-slate-800 text-orange-400">
                    Variedade / Área
                  </th>
                  <th className="px-6 py-4 border-l border-slate-800 text-amber-400">
                    Rendimento Líq.
                  </th>
                  <th className="px-6 py-4 border-l border-slate-800 text-blue-400">
                    Tambores Gerados
                  </th>
                  <th className="px-6 py-4 border-l border-slate-800">
                    Operador
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtrados.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest"
                    >
                      Nenhum registro de extração encontrado.
                    </td>
                  </tr>
                ) : (
                  filtrados.map((item) => {
                    const isExpanded = linhasExpandidas.includes(item.id);
                    const totalVolumeTambor =
                      item.tambores?.reduce((sum, t) => sum + t.volumeL, 0) ||
                      0;

                    return (
                      <React.Fragment key={item.id}>
                        {/* --- LINHA PRINCIPAL --- */}
                        <tr
                          className={`hover:bg-orange-50/50 whitespace-nowrap transition-colors cursor-pointer ${isExpanded ? "bg-orange-50/30" : ""}`}
                          onClick={() => toggleRow(item.id)}
                        >
                          <td className="px-4 py-4">
                            <button className="text-slate-400 hover:text-orange-600 transition-colors focus:outline-none ml-2">
                              {isExpanded ? (
                                <ChevronUp size={20} />
                              ) : (
                                <ChevronDown size={20} />
                              )}
                            </button>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-black text-slate-800 text-sm uppercase">
                                {item.produtor}
                              </span>
                              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">
                                {new Date(item.dataRecepcao).toLocaleDateString(
                                  "pt-BR",
                                  { timeZone: "UTC" },
                                )}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-bold text-slate-700 text-xs">
                                {item.pesoTotalKg} Kg
                              </span>
                              <span className="text-[10px] text-slate-500 mt-0.5 font-bold uppercase tracking-widest">
                                Cx: {item.qtdCaixas} un. | ⏱{" "}
                                {item.horaIniExtracao} - {item.horaFimExtracao}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 border-l border-slate-100">
                            <div className="flex flex-col gap-1">
                              <span className="font-black text-slate-800 text-xs uppercase">
                                {item.variedade}
                              </span>
                              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                                Área: {item.area}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 border-l border-slate-100">
                            <span className="font-black text-amber-600 text-sm">
                              {item.rendimentoLiqPct}%
                            </span>
                          </td>
                          <td className="px-6 py-4 border-l border-slate-100">
                            <div className="flex items-center gap-2">
                              <Database size={16} className="text-blue-500" />
                              <span className="font-black text-blue-600 text-xs">
                                {item.tambores?.length || 0} Tmb
                                <span className="font-bold text-[10px] text-slate-400 ml-1">
                                  ({totalVolumeTambor}L)
                                </span>
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 border-l border-slate-100">
                            <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-500 uppercase">
                              <User size={12} className="text-slate-400" />{" "}
                              {getUsername(item.usuarioId)}
                            </div>
                          </td>
                        </tr>

                        {/* --- PAINEL EXPANDIDO (Detalhes) --- */}
                        {isExpanded && (
                          <tr className="bg-slate-50/80 border-b border-slate-200">
                            <td colSpan={7} className="p-0">
                              <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6 shadow-inner">
                                {/* Coluna 1: Curva Térmica */}
                                <div>
                                  <h4 className="text-[11px] font-black text-rose-600 uppercase tracking-widest mb-3 flex items-center gap-1.5 border-b border-rose-100 pb-2">
                                    <Thermometer size={14} /> Curva Térmica do
                                    Processo
                                  </h4>
                                  <div className="space-y-2">
                                    {item.temperaturas &&
                                    item.temperaturas.length > 0 ? (
                                      item.temperaturas.map((temp, idx) => (
                                        <div
                                          key={idx}
                                          className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm flex flex-col relative overflow-hidden"
                                        >
                                          <div
                                            className={`absolute left-0 top-0 bottom-0 w-1 ${temp.etapa === "ENZIMATICO" ? "bg-amber-400" : temp.etapa === "PASTEURIZACAO" ? "bg-rose-500" : "bg-blue-400"}`}
                                          ></div>
                                          <div className="flex justify-between pl-2 border-b border-slate-50 pb-1.5 mb-1.5 items-center">
                                            <span className="font-black text-slate-800 text-[10px] uppercase">
                                              {temp.etapa}
                                            </span>
                                            <span className="text-[9px] text-slate-400 font-bold tracking-widest uppercase">
                                              ⏱ {temp.horaIni} - {temp.horaFim}
                                            </span>
                                          </div>
                                          <div className="pl-2 flex gap-4 text-[11px] font-medium text-slate-600">
                                            <span>
                                              T. Ini:{" "}
                                              <strong className="text-rose-600">
                                                {temp.tempIni}°C
                                              </strong>
                                            </span>
                                            <span>
                                              T. Fim:{" "}
                                              <strong className="text-rose-600">
                                                {temp.tempFim}°C
                                              </strong>
                                            </span>
                                          </div>
                                        </div>
                                      ))
                                    ) : (
                                      <p className="text-xs font-bold text-slate-400 italic">
                                        Sem registros térmicos.
                                      </p>
                                    )}
                                  </div>
                                </div>

                                {/* Coluna 2: Análise Físico-Química */}
                                <div>
                                  <h4 className="text-[11px] font-black text-indigo-600 uppercase tracking-widest mb-3 flex items-center gap-1.5 border-b border-indigo-100 pb-2">
                                    <Beaker size={14} /> Análise Qualitativa
                                    (Uva vs Suco)
                                  </h4>
                                  <div className="space-y-3">
                                    {item.analises &&
                                    item.analises.length > 0 ? (
                                      item.analises.map((an, idx) => (
                                        <div
                                          key={idx}
                                          className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm"
                                        >
                                          <div className="font-black text-[10px] text-indigo-700 bg-indigo-50 px-2 py-1 rounded-lg mb-2 uppercase tracking-wider w-fit">
                                            {an.tipo}
                                          </div>
                                          <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100">
                                            <div className="flex flex-col">
                                              <span className="text-[8px] font-black text-slate-400 uppercase">
                                                Brix
                                              </span>
                                              <span className="font-black text-slate-800 text-xs">
                                                {an.brix}
                                              </span>
                                            </div>
                                            <div className="flex flex-col">
                                              <span className="text-[8px] font-black text-slate-400 uppercase">
                                                pH
                                              </span>
                                              <span className="font-black text-slate-800 text-xs">
                                                {an.ph}
                                              </span>
                                            </div>
                                            <div className="flex flex-col">
                                              <span className="text-[8px] font-black text-slate-400 uppercase">
                                                Acidez
                                              </span>
                                              <span className="font-black text-slate-800 text-xs">
                                                {an.acidez}
                                              </span>
                                            </div>
                                            <div className="flex flex-col">
                                              <span className="text-[8px] font-black text-slate-400 uppercase">
                                                Ratio
                                              </span>
                                              <span className="font-black text-slate-800 text-xs">
                                                {an.relacao}
                                              </span>
                                            </div>
                                            <div className="flex flex-col col-span-2 border-l border-slate-200 pl-2">
                                              <span className="text-[8px] font-black text-slate-400 uppercase">
                                                Densidade
                                              </span>
                                              <span className="font-black text-slate-800 text-xs">
                                                {an.densidade}
                                              </span>
                                            </div>
                                          </div>
                                        </div>
                                      ))
                                    ) : (
                                      <p className="text-xs font-bold text-slate-400 italic">
                                        Sem análises registradas.
                                      </p>
                                    )}
                                  </div>
                                </div>

                                {/* Coluna 3: Insumos, Tambores e Assinaturas */}
                                <div className="space-y-4">
                                  <div>
                                    <h4 className="text-[11px] font-black text-blue-600 uppercase tracking-widest mb-3 flex items-center gap-1.5 border-b border-blue-100 pb-2">
                                      <Database size={14} /> Tambores
                                      Preenchidos
                                    </h4>
                                    <div className="flex flex-wrap gap-2">
                                      {item.tambores &&
                                      item.tambores.length > 0 ? (
                                        item.tambores.map((tmb, idx) => (
                                          <span
                                            key={idx}
                                            className="bg-blue-50 text-blue-800 border border-blue-200 px-2 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider shadow-sm"
                                          >
                                            Nº {tmb.numero}{" "}
                                            <span className="opacity-70 font-bold ml-1">
                                              ({tmb.volumeL}L)
                                            </span>
                                          </span>
                                        ))
                                      ) : (
                                        <p className="text-xs font-bold text-slate-400 italic">
                                          Nenhum tambor.
                                        </p>
                                      )}
                                    </div>
                                  </div>

                                  <div>
                                    <h4 className="text-[11px] font-black text-emerald-600 uppercase tracking-widest mb-3 flex items-center gap-1.5 border-b border-emerald-100 pb-2 mt-4">
                                      <Settings2 size={14} /> Insumos & Envase
                                      Primário
                                    </h4>
                                    <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm text-[10px] text-slate-600 space-y-2">
                                      <div className="flex justify-between items-center">
                                        <span className="uppercase font-bold tracking-wider text-slate-500 text-[9px]">
                                          Enzima
                                        </span>
                                        <span className="font-black text-slate-800 text-xs">
                                          {item.enzimaTipo} (
                                          {item.enzimaTotalMl} mL)
                                        </span>
                                      </div>
                                      <div className="flex justify-between items-center">
                                        <span className="uppercase font-bold tracking-wider text-slate-500 text-[9px]">
                                          Forn. Enzima
                                        </span>
                                        <span className="font-bold text-slate-500 uppercase">
                                          {item.enzimaFornecedor}
                                        </span>
                                      </div>

                                      <div className="border-t border-slate-100 pt-2 mt-2 flex justify-between items-center">
                                        <span className="uppercase font-bold tracking-wider text-slate-500 text-[9px]">
                                          Bag (Lote)
                                        </span>
                                        <span className="font-black text-slate-800 text-xs">
                                          {item.bagLote}
                                        </span>
                                      </div>
                                      <div className="flex justify-between items-center">
                                        <span className="uppercase font-bold tracking-wider text-slate-500 text-[9px]">
                                          Forn. Bag
                                        </span>
                                        <span className="font-bold text-slate-500 uppercase">
                                          {item.bagFornecedor}
                                        </span>
                                      </div>
                                      {item.bagNaoConforme > 0 && (
                                        <div className="bg-rose-50 border border-rose-100 p-2 rounded-lg mt-2 flex justify-between items-center">
                                          <span className="uppercase font-black tracking-widest text-rose-700 text-[9px]">
                                            NC Bags
                                          </span>
                                          <span className="font-black text-rose-600 text-xs">
                                            {item.bagNaoConforme}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  <div>
                                    <h4 className="text-[11px] font-black text-slate-600 uppercase tracking-widest mb-3 flex items-center gap-1.5 border-b border-slate-200 pb-2 mt-4">
                                      <FileText size={14} /> Assinaturas
                                    </h4>
                                    <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm space-y-2 text-[10px] text-slate-600">
                                      <p className="flex items-center gap-1.5 uppercase font-bold tracking-wider">
                                        <CheckCircle2
                                          size={12}
                                          className="text-emerald-500"
                                        />{" "}
                                        Analista:
                                        <span className="font-black text-slate-800">
                                          {item.assinaturaAnalista}
                                        </span>
                                      </p>
                                      {item.assinaturaGerencia && (
                                        <p className="flex items-center gap-1.5 uppercase font-bold tracking-wider">
                                          <CheckCircle2
                                            size={12}
                                            className="text-blue-500"
                                          />{" "}
                                          Gerência:
                                          <span className="font-black text-slate-800">
                                            {item.assinaturaGerencia}
                                          </span>
                                        </p>
                                      )}
                                      {item.observacao && (
                                        <p className="mt-3 pt-3 border-t border-slate-50 italic font-medium text-slate-500">
                                          "{item.observacao}"
                                        </p>
                                      )}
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
                Nenhum registro de extração encontrado.
              </div>
            ) : (
              filtrados.map((item) => {
                const totalVolumeTambor =
                  item.tambores?.reduce((sum, t) => sum + t.volumeL, 0) || 0;

                return (
                  <div
                    key={item.id}
                    className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4"
                  >
                    {/* Header do Card Mobile */}
                    <div className="flex justify-between items-start border-b border-slate-50 pb-3">
                      <div className="flex items-center gap-2">
                        <div className="p-2 bg-orange-100 text-orange-600 rounded-lg">
                          <Factory size={20} />
                        </div>
                        <div>
                          <span className="font-black text-slate-800 text-base uppercase leading-none block">
                            {item.produtor}
                          </span>
                          <span className="text-[9px] font-bold text-slate-400 uppercase mt-1 flex items-center gap-1 tracking-wider">
                            Área: {item.area}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="block text-[10px] font-black bg-slate-100 text-slate-600 px-2 py-1 rounded border border-slate-200 uppercase">
                          {new Date(item.dataRecepcao).toLocaleDateString(
                            "pt-BR",
                            { timeZone: "UTC" },
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Produção e Rendimento */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-slate-50/50 p-2.5 rounded-lg border border-slate-100 flex flex-col justify-center">
                        <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">
                          Massa ({item.variedade})
                        </span>
                        <span className="font-bold text-slate-700 text-xs uppercase">
                          {item.pesoTotalKg} Kg
                        </span>
                        <span className="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-wider">
                          ⏱ {item.horaIniExtracao} - {item.horaFimExtracao}
                        </span>
                      </div>
                      <div className="bg-amber-50/50 p-2.5 rounded-lg border border-amber-100 flex flex-col justify-center items-end">
                        <span className="text-[9px] font-black text-amber-700 uppercase tracking-widest mb-1">
                          Rendimento
                        </span>
                        <span className="font-black text-amber-600 text-sm flex items-center gap-1">
                          <Droplet size={12} /> {item.rendimentoLiqPct}%
                        </span>
                        <span className="text-[9px] font-bold text-amber-600/70 mt-1 uppercase tracking-wider">
                          {item.qtdCaixas} Cxs
                        </span>
                      </div>
                    </div>

                    {/* Tambores */}
                    <div className="bg-blue-50/50 p-3 rounded-lg border border-blue-100 flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <Database size={16} className="text-blue-500" />
                        <span className="text-[9px] font-black text-blue-700 uppercase tracking-widest">
                          Tambores
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-black text-blue-600 text-sm block leading-none">
                          {item.tambores?.length || 0} un.
                        </span>
                        <span className="text-[9px] font-bold text-blue-500 uppercase tracking-widest mt-1 block">
                          Vol: {totalVolumeTambor}L
                        </span>
                      </div>
                    </div>

                    {/* Curva Térmica Simplificada */}
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2">
                        Curva Térmica
                      </p>
                      <div className="space-y-1.5">
                        {item.temperaturas && item.temperaturas.length > 0 ? (
                          item.temperaturas.map((temp, idx) => (
                            <div
                              key={idx}
                              className="bg-slate-50/50 p-2 rounded-lg border border-slate-100 relative overflow-hidden pl-3"
                            >
                              <div
                                className={`absolute left-0 top-0 bottom-0 w-1 ${temp.etapa === "ENZIMATICO" ? "bg-amber-400" : temp.etapa === "PASTEURIZACAO" ? "bg-rose-500" : "bg-blue-400"}`}
                              ></div>
                              <div className="flex justify-between items-center mb-1">
                                <span className="font-black text-slate-800 text-[10px] uppercase">
                                  {temp.etapa}
                                </span>
                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                                  ⏱ {temp.horaIni}-{temp.horaFim}
                                </span>
                              </div>
                              <div className="flex justify-between items-center text-[10px] font-medium text-slate-600">
                                <span>
                                  T. Ini:{" "}
                                  <strong className="text-rose-600">
                                    {temp.tempIni}°C
                                  </strong>
                                </span>
                                <span>
                                  T. Fim:{" "}
                                  <strong className="text-rose-600">
                                    {temp.tempFim}°C
                                  </strong>
                                </span>
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="text-[10px] font-bold text-slate-400 italic">
                            Sem registros térmicos.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Análise Qualitativa Simplificada */}
                    <div className="pt-2 border-t border-slate-50">
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2">
                        Análise Qualitativa
                      </p>
                      <div className="grid grid-cols-1 gap-2">
                        {item.analises && item.analises.length > 0 ? (
                          item.analises.map((an, idx) => (
                            <div
                              key={idx}
                              className="bg-indigo-50/30 p-2 rounded-lg border border-indigo-100"
                            >
                              <span className="font-black text-[9px] text-indigo-700 uppercase tracking-wider block mb-1.5">
                                {an.tipo}
                              </span>
                              <div className="grid grid-cols-4 gap-1 text-center">
                                <div>
                                  <p className="text-[7px] font-black text-slate-400 uppercase">
                                    Brix
                                  </p>
                                  <p className="font-black text-slate-800 text-[10px]">
                                    {an.brix}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-[7px] font-black text-slate-400 uppercase">
                                    pH
                                  </p>
                                  <p className="font-black text-slate-800 text-[10px]">
                                    {an.ph}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-[7px] font-black text-slate-400 uppercase">
                                    Acidez
                                  </p>
                                  <p className="font-black text-slate-800 text-[10px]">
                                    {an.acidez}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-[7px] font-black text-slate-400 uppercase">
                                    Ratio
                                  </p>
                                  <p className="font-black text-slate-800 text-[10px]">
                                    {an.relacao}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="text-[10px] font-bold text-slate-400 italic">
                            Sem análises.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Assinaturas */}
                    <div className="pt-2 border-t border-slate-50">
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] font-bold text-slate-600 flex items-center gap-1 uppercase">
                          <CheckSquare
                            size={10}
                            className="text-emerald-500 shrink-0"
                          />{" "}
                          Anl: {item.assinaturaAnalista || "Pendente"}
                        </span>
                        {item.assinaturaGerencia && (
                          <span className="text-[9px] font-bold text-slate-600 flex items-center gap-1 uppercase">
                            <CheckSquare
                              size={10}
                              className="text-blue-500 shrink-0"
                            />{" "}
                            Ger: {item.assinaturaGerencia}
                          </span>
                        )}
                      </div>
                      {item.observacao && (
                        <p className="text-[10px] text-slate-500 italic flex items-start gap-1.5 mt-2 bg-slate-50 p-2 rounded-lg">
                          <FileText size={12} className="shrink-0 mt-0.5" />{" "}
                          {item.observacao}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Gráfico 1: Rendimento */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100 flex flex-col">
              <h3 className="font-black text-slate-800 mb-1 text-center text-sm uppercase tracking-wider">
                Evolução do Rendimento (%)
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 text-center">
                Monitoramento de Eficiência de Extração
              </p>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartRendimentoEPeso}>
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
                    yAxisId="left"
                    domain={["auto", "auto"]}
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
                      fontSize: "12px",
                      fontWeight: "bold",
                      color: "#64748b",
                    }}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    name="Rendimento (%)"
                    dataKey="Rendimento (%)"
                    stroke="#f59e0b"
                    strokeWidth={4}
                    dot={{ r: 4, strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Gráfico 2: Brix */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100 flex flex-col">
              <h3 className="font-black text-slate-800 mb-1 text-center text-sm uppercase tracking-wider">
                Desempenho Brix (Uva vs Suco)
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 text-center">
                Comparativo de concentração de açúcar
              </p>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartBrix}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#f1f5f9"
                  />
                  <XAxis
                    dataKey="label"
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
                    cursor={{ fill: "#f0fdf4" }}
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
                  <Bar
                    name="Brix da Uva Bruta"
                    dataKey="Brix Uva"
                    fill="#94a3b8"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={40}
                  />
                  <Bar
                    name="Brix do Suco Extraído"
                    dataKey="Brix Suco"
                    fill="#10b981"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={40}
                  />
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
                Histórico de Laudos (Extração)
              </h2>
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto bg-slate-50/50">
              <HistoricoRelatorios modulo="EXTRACTION_CONTROL" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
