"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  RefreshCw,
  BarChart2,
  Table as TableIcon,
  Droplet,
  Factory,
  FileText,
  History,
  X,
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

interface LabExtractionData {
  id: number;
  dtReferencia: string;
  naoh: number;
  brix: number;
  acidezPercent: number;
  ph: number;
  ratio: number;
  densidade: number;
  temperatura: number;
  aroma: string;
  cor420nm: number;
  cor520nm: number;
  cor620nm: number;
  qtdeBag: number;
  volumeTotal: number;
  variedade: { nmVariedade: string };
  fornecedor: { nmFornecedor: string };
  sequencias: Array<{
    id: number;
    numeroInicial: number;
    numeroFinal: number;
  }>;
}

export default function LabExtractionPage() {
  const [dados, setDados] = useState<LabExtractionData[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState("");

  const [viewMode, setViewMode] = useState<"tabela" | "graficos">("tabela");
  const [metricaComparacao, setMetricaComparacao] =
    useState<keyof LabExtractionData>("volumeTotal");
  const { getUsername } = useUsers();

  const [isExporting, setIsExporting] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const carregarDados = async () => {
    try {
      setLoading(true);
      const res = await api.get("/lab-extractions");
      setDados(res.data);
    } catch (err) {
      console.error("Erro ao buscar LabExtraction:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const filtrados = useMemo(() => {
    return dados.filter((item) => {
      const fornecedor = item.fornecedor?.nmFornecedor || "";
      const variedade = item.variedade?.nmVariedade || "";

      return (
        fornecedor.toLowerCase().includes(busca.toLowerCase()) ||
        variedade.toLowerCase().includes(busca.toLowerCase())
      );
    });
  }, [busca, dados]);

  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      // 1. Trava de Segurança e Auditoria
      const userStr = localStorage.getItem("@Industria:User");
      if (!userStr) {
        alert("Sessão expirada. Faça login novamente.");
        setIsExporting(false);
        return;
      }
      const usuarioLogado = JSON.parse(userStr);

      // 2. Definição das Colunas (Com quebras de linha estratégicas)
      const colunas = [
        "Data / Fornecedor",
        "Variedade",
        "Produção\n(Volume / un Bags)",
        "Rastreabilidade\n(Sequências de Bags)",
        "Análise Química\n(Bx / pH / Temp)",
        "Sensorial / Cor\n(Aroma / C420)",
      ];

      // 3. Mapeamento das Linhas (Organização Visual Premium)
      const linhas = filtrados.map((item) => {
        const dataFmt = new Date(item.dtReferencia).toLocaleDateString(
          "pt-BR",
          { timeZone: "UTC" },
        );

        const seqs =
          item.sequencias && item.sequencias.length > 0
            ? item.sequencias
                .map((s: any) => `${s.numeroInicial}-${s.numeroFinal}`)
                .join(", ")
            : "N/A";

        return [
          // Identificação
          `${dataFmt}\n${item.fornecedor?.nmFornecedor || "N/A"}`,

          // Variedade
          item.variedade?.nmVariedade || "N/A",

          // Volume e Quantidade
          `${item.volumeTotal?.toLocaleString("pt-BR")} L\n${item.qtdeBag} bags`,

          // Sequências (Aproveitando o espaço horizontal do modo Paisagem)
          seqs,

          // Química
          `Bx: ${item.brix}\npH: ${item.ph}\nT: ${item.temperatura}°C`,

          // Sensorial
          `${item.aroma || "-"}\nC420: ${item.cor420nm}`,
        ];
      });

      // 4. Geração do Documento (Usando o novo motor com Orientação Landscape)
      const pdfBlob = await gerarRelatorioPDF({
        titulo: "Relatório Técnico de Extração e Rendimento",
        subtitulo: `Acompanhamento de envase de bags e extração de suco (${linhas.length} registros)`,
        colunas,
        linhas,
        assinatura: "NILSON",
        orientacao: "landscape", // 🚀 Essencial para caber as sequências de bags
      });

      // 5. Conversão para Base64
      const base64data = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(pdfBlob as Blob);
        reader.onloadend = () => resolve(reader.result as string);
      });

      // 6. Envio para o Banco de Dados (Histórico)
      await api.post("/reports", {
        modulo: "LAB_EXTRACTION",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: usuarioLogado.id,
        extensao: "pdf",
      });

      alert("✅ Relatório de Extração salvo com sucesso no histórico!");
    } catch (error) {
      console.error("Erro ao exportar Extração:", error);
      alert("Falha ao gerar relatório técnico.");
    } finally {
      setIsExporting(false);
      // setIsModalOpen(false); // Descomente se houver modal nesta tela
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
        Fornecedor: item.fornecedor?.nmFornecedor || "N/A",
        Variedade: item.variedade?.nmVariedade || "N/A",
        Volume_Total_L: item.volumeTotal,
        Qtde_Bags: item.qtdeBag,
        Sequencias:
          item.sequencias
            ?.map((s) => `${s.numeroInicial}-${s.numeroFinal}`)
            .join(", ") || "-",
        Brix: item.brix,
        pH: item.ph,
        Temperatura_C: item.temperatura,
        Aroma: item.aroma || "-",
        Cor_420nm: item.cor420nm,
        Cor_520nm: item.cor520nm,
        Cor_620nm: item.cor620nm,
      }));

      const ws = utils.json_to_sheet(dadosExcel);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "Extracao");

      const excelBuffer = write(wb, { bookType: "xlsx", type: "array" });

      // Converte o buffer array para Base64 com o prefixo oficial
      const base64data = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${Buffer.from(excelBuffer).toString("base64")}`;

      await api.post("/reports", {
        modulo: "LAB_EXTRACTION",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: 2,
        extensao: "xlsx", // 🚀 Identificador para o histórico
      });

      alert("✅ Planilha de Extração (Excel) salva no histórico!");
    } catch (error) {
      console.error("Erro Excel:", error);
      alert("Erro ao gerar Excel.");
    } finally {
      setIsExporting(false);
    }
  };

  const volumeTotalAbsoluto = filtrados.reduce(
    (acc, i) => acc + (i.volumeTotal || 0),
    0,
  );
  const bagsTotais = filtrados.reduce((acc, i) => acc + (i.qtdeBag || 0), 0);
  const mediaVolumeBag =
    bagsTotais > 0 ? (volumeTotalAbsoluto / bagsTotais).toFixed(2) : "0";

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
      fornecedor: item.fornecedor?.nmFornecedor,
      valor: item[metricaComparacao as keyof LabExtractionData],
    }));
  }, [filtrados, metricaComparacao]);

  const chartComparacaoFornecedor = useMemo(() => {
    const agrupado: Record<string, any> = {};
    filtrados.forEach((item) => {
      const fornecedor = item.fornecedor?.nmFornecedor || "Desconhecido";
      if (!agrupado[fornecedor])
        agrupado[fornecedor] = { fornecedor, count: 0, soma: 0 };
      const valor = item[
        metricaComparacao as keyof LabExtractionData
      ] as number;
      agrupado[fornecedor].soma += valor || 0;
      agrupado[fornecedor].count += 1;
    });
    return Object.values(agrupado).map((grupo) => ({
      fornecedor: grupo.fornecedor,
      media: Number((grupo.soma / grupo.count).toFixed(2)),
    }));
  }, [filtrados, metricaComparacao]);

  const nomesMetricas: Record<string, string> = {
    volumeTotal: "Volume Total (L)",
    qtdeBag: "Qtde de Bags",
    brix: "Brix (Açúcar)",
    ph: "pH",
    temperatura: "Temperatura (°C)",
    ratio: "Ratio",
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
              <div className="p-1.5 md:p-2 bg-blue-600 rounded-lg text-white shadow-sm shrink-0">
                <Droplet size={20} className="md:w-6 md:h-6" />
              </div>
              <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                <span>EXTRAÇÃO</span>
                <span className="text-blue-600">LAB</span>
              </div>
            </h1>
            <p className="text-slate-500 text-[10px] md:text-xs font-bold uppercase tracking-widest mt-1">
              Controle de rendimento e fornecedores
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
            <RefreshCw
              size={16}
              className={
                loading ? "animate-spin text-blue-500" : "text-blue-500"
              }
            />
            <span className="md:inline">Atualizar</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          title="Volume Total Filtro"
          value={`${volumeTotalAbsoluto.toLocaleString("pt-BR")} L`}
          icon={
            <span className="text-blue-500 flex">
              <Droplet />
            </span>
          }
        />
        <KpiCard
          title="Total Bags Processados"
          value={`${bagsTotais} un.`}
          icon={
            <span className="text-slate-600 flex">
              <Factory />
            </span>
          }
        />
        <KpiCard
          title="Rendimento Médio/Bag"
          value={`${mediaVolumeBag} L`}
          icon={
            <span className="text-emerald-500 flex">
              <BarChart2 />
            </span>
          }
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
            placeholder="Fornecedor ou variedade..."
            className="w-full pl-12 pr-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-700 font-bold text-sm transition-all"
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
                ? "bg-white text-blue-700 shadow-sm border border-slate-200"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <TableIcon size={14} /> Registros
          </button>
          <button
            onClick={() => setViewMode("graficos")}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs uppercase font-black tracking-wider transition-all ${
              viewMode === "graficos"
                ? "bg-white text-blue-700 shadow-sm border border-slate-200"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <BarChart2 size={14} /> Análises
          </button>
        </div>

        {/* Exportações */}
        <div className="lg:col-span-4 flex gap-2 w-full">
          <button
            onClick={handleExportPDF}
            disabled={isExporting}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white text-xs uppercase font-black tracking-wider rounded-xl hover:bg-blue-700 transition-all shadow-sm active:scale-95 disabled:opacity-70"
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
          <RefreshCw className="animate-spin text-blue-500" size={40} />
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
                  <th className="px-6 py-4">Fornecedor / Variedade</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-center">
                    Bags / Sequência
                  </th>
                  <th className="px-6 py-4 border-l border-slate-800 text-amber-500">
                    Volume Total
                  </th>
                  <th className="px-6 py-4 text-emerald-400">Brix</th>
                  <th className="px-6 py-4 text-emerald-400">pH</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-purple-400">
                    Temp (°C)
                  </th>
                  <th className="px-6 py-4 text-purple-400">Aroma</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtrados.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest"
                    >
                      Nenhum dado encontrado.
                    </td>
                  </tr>
                ) : (
                  filtrados.map((item, idx) => (
                    <tr
                      key={item.id || idx}
                      className="hover:bg-blue-50/50 transition-colors whitespace-nowrap"
                    >
                      <td className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase">
                        {new Date(item.dtReferencia).toLocaleDateString(
                          "pt-BR",
                          { timeZone: "UTC" },
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-800 text-xs uppercase">
                            {item.fornecedor?.nmFornecedor || "N/A"}
                          </span>
                          <span className="text-slate-400 text-[10px] font-bold uppercase mt-0.5">
                            Var: {item.variedade?.nmVariedade || "N/A"}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 border-l border-slate-100">
                        <div className="flex flex-col gap-1 items-center">
                          <span className="font-black text-slate-700 text-xs">
                            {item.qtdeBag} Bags
                          </span>
                          <div className="flex flex-wrap gap-1 justify-center max-w-37.5">
                            {item.sequencias?.map((seq) => (
                              <span
                                key={seq.id}
                                className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[9px] font-black border border-slate-200"
                              >
                                {seq.numeroInicial}-{seq.numeroFinal}
                              </span>
                            ))}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 border-l border-slate-100 text-right font-black text-blue-600 text-sm">
                        {item.volumeTotal?.toLocaleString("pt-BR")} L
                      </td>
                      <td className="px-6 py-4 text-right font-black text-slate-700">
                        {item.brix}
                      </td>
                      <td className="px-6 py-4 text-right font-black text-slate-600">
                        {item.ph}
                      </td>
                      <td className="px-6 py-4 border-l border-slate-100 text-right font-black text-slate-700">
                        {item.temperatura}
                      </td>
                      <td className="px-6 py-4 text-[10px] font-bold text-slate-500 italic max-w-37.5 truncate">
                        {item.aroma || "-"}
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
                      <p className="font-black text-slate-800 text-sm uppercase leading-tight">
                        {item.fornecedor?.nmFornecedor || "N/A"}
                      </p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">
                        Var: {item.variedade?.nmVariedade || "N/A"}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-[9px] font-black bg-slate-100 text-slate-600 px-2 py-1 rounded border border-slate-200 uppercase">
                        {new Date(item.dtReferencia).toLocaleDateString(
                          "pt-BR",
                          { timeZone: "UTC" },
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center bg-blue-50/50 p-2 rounded-lg border border-blue-100">
                    <div>
                      <p className="text-[9px] font-black text-slate-500 uppercase">
                        Volume Total
                      </p>
                      <p className="font-black text-blue-600 text-sm">
                        {item.volumeTotal?.toLocaleString("pt-BR")} L
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[9px] font-black text-slate-500 uppercase">
                        Bags Processados
                      </p>
                      <p className="font-black text-slate-800 text-sm">
                        {item.qtdeBag} un.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 pt-1">
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">
                        Brix
                      </p>
                      <p className="font-black text-emerald-600 text-xs">
                        {item.brix}
                      </p>
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">
                        pH
                      </p>
                      <p className="font-black text-emerald-600 text-xs">
                        {item.ph}
                      </p>
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">
                        Temp
                      </p>
                      <p className="font-black text-purple-600 text-xs">
                        {item.temperatura}°C
                      </p>
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">
                        Aroma
                      </p>
                      <p className="font-bold text-slate-600 text-[10px] truncate">
                        {item.aroma || "-"}
                      </p>
                    </div>
                  </div>

                  {item.sequencias && item.sequencias.length > 0 && (
                    <div className="pt-2 border-t border-slate-50">
                      <p className="text-[8px] font-black text-slate-400 uppercase mb-1">
                        Sequência de Bags
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {item.sequencias.map((seq) => (
                          <span
                            key={seq.id}
                            className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[9px] font-black border border-slate-200"
                          >
                            {seq.numeroInicial}-{seq.numeroFinal}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center gap-4">
            <div className="p-3 bg-blue-50 rounded-xl">
              <Droplet className="text-blue-600" size={24} />
            </div>
            <div className="w-full md:w-auto">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                Métrica de Análise
              </label>
              <select
                className="w-full md:w-64 bg-slate-50 border-none outline-none text-slate-800 font-bold rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 cursor-pointer"
                value={metricaComparacao}
                onChange={(e) =>
                  setMetricaComparacao(
                    e.target.value as keyof LabExtractionData,
                  )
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
                    stroke="#2563eb"
                    strokeWidth={4}
                    dot={{ r: 4, strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">
                Comparação por Fornecedor
              </p>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={chartComparacaoFornecedor}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#f1f5f9"
                  />
                  <XAxis
                    dataKey="fornecedor"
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
                    fill="#3b82f6"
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
                <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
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
              <HistoricoRelatorios modulo="LAB_EXTRACTION" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
