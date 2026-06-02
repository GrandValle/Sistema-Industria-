"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Apple,
  Search,
  RefreshCw,
  TableIcon,
  BarChart2,
  MapPin,
  FileText,
  History,
  X,
} from "lucide-react";
import { api } from "@/services/api";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { gerarRelatorioPDF } from "@/utils/pdfGenerator";
import HistoricoRelatorios from "@/components/HistoricoRelatorios";

interface LabFrutaData {
  id: number;
  dtReferencia: string;
  maturacao: string;
  cor: string;
  brix: number;
  ph: number;
  acidezPercent: number;
  ratio: number;
  naoh: number;
  variedade: { nmVariedade: string };
  area: { cdArea: string };
  linha: { cdLinha: string };
}

export default function LabFrutasPage() {
  const [dados, setDados] = useState<LabFrutaData[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState("");

  const [viewMode, setViewMode] = useState<"tabela" | "graficos">("tabela");
  const [metricaComparacao, setMetricaComparacao] =
    useState<keyof LabFrutaData>("brix");

  
  const [isExporting, setIsExporting] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const carregarDados = async () => {
    try {
      setLoading(true);
      const res = await api.get("/lab-frutas");
      setDados(res.data);
    } catch (err) {
      console.error("Erro ao buscar LabFrutas:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const filtrados = useMemo(() => {
    return dados.filter((item) => {
      const variedade = item.variedade?.nmVariedade || "";
      const area = item.area?.cdArea || "";
      const linha = item.linha?.cdLinha || "";

      return (
        variedade.toLowerCase().includes(busca.toLowerCase()) ||
        area.toLowerCase().includes(busca.toLowerCase()) ||
        linha.toLowerCase().includes(busca.toLowerCase())
      );
    });
  }, [busca, dados]);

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
        "Data / Variedade",
        "Origem\n(Área / Linha)",
        "Qualidade\n(Brix / pH / Ratio)",
        "Química\n(Acidez / NaOH)",
        "Maturação / Cor",
      ];

      
      const linhas = filtrados.map((item) => {
        const dataFmt = new Date(item.dtReferencia).toLocaleDateString(
          "pt-BR",
          { timeZone: "UTC" },
        );

        return [
          
          `${dataFmt}\n${item.variedade?.nmVariedade || "N/A"}`,
          
          
          `Área: ${item.area?.cdArea || "-"}\nLinha: ${item.linha?.cdLinha || "-"}`,
          
          
          `Bx: ${Number(item.brix).toFixed(1)}\npH: ${Number(item.ph).toFixed(2)}\nRt: ${item.ratio}`,
          
          
          `Ac: ${item.acidezPercent}%\nNaOH: ${item.naoh}`,
          
          
          `${item.maturacao || "N/A"}\n${item.cor || "N/A"}`,
        ];
      });

      
      const pdfBlob = await gerarRelatorioPDF({
        titulo: "Laudo de Qualidade de Matéria-Prima (LabFrutas)",
        subtitulo: `Análise técnica de campo e recepção (${linhas.length} amostras)`,
        colunas,
        linhas,
        assinatura: "NILSON",
        orientacao: 'landscape', 
      });

      
      const base64data = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(pdfBlob as Blob);
        reader.onloadend = () => resolve(reader.result as string);
      });

      
      await api.post("/reports", {
        modulo: "LAB_FRUTAS",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: usuarioLogado.id, 
        extensao: "pdf",
      });

      alert("✅ Laudo LabFrutas salvo com sucesso!");
    } catch (error) {
      console.error("Erro PDF LabFrutas:", error);
      alert("Falha ao gerar o laudo de qualidade.");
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
        Variedade: item.variedade?.nmVariedade || "N/A",
        Area: item.area?.cdArea || "N/A",
        Linha: item.linha?.cdLinha || "N/A",
        Brix: item.brix,
        pH: item.ph,
        Ratio: item.ratio,
        Acidez_Percent: item.acidezPercent,
        NaOH: item.naoh,
        Maturacao: item.maturacao,
        Cor: item.cor,
      }));

      const ws = utils.json_to_sheet(dadosExcel);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "QualidadeFrutas");

      const excelBuffer = write(wb, { bookType: "xlsx", type: "array" });

      
      const base64data = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${Buffer.from(excelBuffer).toString("base64")}`;

      await api.post("/reports", {
        modulo: "LAB_FRUTAS",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: 2,
        extensao: "xlsx", 
      });

      alert("✅ Planilha LabFrutas (Excel) salva no histórico!");
    } catch (error) {
      console.error("Erro Excel:", error);
      alert("Erro ao gerar Excel.");
    } finally {
      setIsExporting(false);
    }
  };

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
      variedade: item.variedade?.nmVariedade,
      valor: item[metricaComparacao as keyof LabFrutaData],
    }));
  }, [filtrados, metricaComparacao]);

  const chartComparacaoVariedade = useMemo(() => {
    const agrupado: Record<string, any> = {};

    filtrados.forEach((item) => {
      const variedade = item.variedade?.nmVariedade || "Desconhecida";
      if (!agrupado[variedade])
        agrupado[variedade] = { variedade, count: 0, soma: 0 };

      const valor = item[metricaComparacao as keyof LabFrutaData] as number;
      agrupado[variedade].soma += valor || 0;
      agrupado[variedade].count += 1;
    });

    return Object.values(agrupado).map((grupo) => ({
      variedade: grupo.variedade,
      media: Number((grupo.soma / grupo.count).toFixed(2)),
    }));
  }, [filtrados, metricaComparacao]);

  const nomesMetricas: Record<string, string> = {
    brix: "Brix (Açúcar)",
    ph: "pH",
    acidezPercent: "Acidez (%)",
    ratio: "Ratio (Brix/Acidez)",
    naoh: "NaOH",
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
              <div className="p-1.5 md:p-2 bg-emerald-600 rounded-lg text-white shadow-sm shrink-0">
                <Apple size={20} className="md:w-6 md:h-6" />
              </div>
              <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                <span>LAB</span>
                <span className="text-emerald-600">FRUTAS</span>
              </div>
            </h1>
            <p className="text-slate-500 text-[10px] md:text-xs font-bold uppercase tracking-widest mt-1">
              Controle de qualidade e maturação na recepção
            </p>
          </div>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <button
            onClick={() => setIsHistoryModalOpen(true)}
            className="flex-1 md:flex-none flex justify-center items-center gap-2 px-4 py-3 md:py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition shadow-sm text-sm"
          >
            <History size={16} className="text-emerald-500" /> 
            <span className="md:inline">Histórico</span>
          </button>
          <button
            onClick={carregarDados}
            className="flex-1 md:flex-none flex justify-center items-center gap-2 px-4 py-3 md:py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition shadow-sm text-sm"
          >
            <RefreshCw size={16} className={loading ? "animate-spin text-emerald-500" : "text-emerald-500"} />
            <span className="md:inline">Atualizar</span>
          </button>
        </div>
      </div>

      {/* FILTROS E CONTROLES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm items-center">
        {/* Busca */}
        <div className="lg:col-span-5 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Variedade, área ou linha..."
            className="w-full pl-12 pr-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-700 font-bold text-sm transition-all"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>

        {/* Toggles de View */}
        <div className="lg:col-span-3 flex bg-slate-50 p-1 rounded-xl border border-slate-100 h-full">
          <button
            onClick={() => setViewMode("tabela")}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs uppercase font-black tracking-wider transition-all ${
              viewMode === "tabela" ? "bg-white text-emerald-700 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <TableIcon size={14} /> Registros
          </button>
          <button
            onClick={() => setViewMode("graficos")}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs uppercase font-black tracking-wider transition-all ${
              viewMode === "graficos" ? "bg-white text-emerald-700 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <BarChart2 size={14} /> Inteligência
          </button>
        </div>

        {/* Exportações */}
        <div className="lg:col-span-4 flex gap-2 w-full">
          <button
            onClick={handleExportPDF}
            disabled={isExporting}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 text-white text-xs uppercase font-black tracking-wider rounded-xl hover:bg-emerald-700 transition-all shadow-sm active:scale-95 disabled:opacity-70"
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
          <RefreshCw className="animate-spin text-emerald-500" size={40} />
          <p className="text-sm font-bold uppercase tracking-widest">Sincronizando Dados...</p>
        </div>
      ) : viewMode === "tabela" ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          
          {/* TABELA DESKTOP */}
          <div className="hidden md:block overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-900 border-b border-slate-800">
                <tr className="text-[10px] uppercase font-black text-slate-400 tracking-widest whitespace-nowrap">
                  <th className="px-6 py-4">Data</th>
                  <th className="px-6 py-4">Variedade</th>
                  <th className="px-6 py-4 border-l border-slate-800">Origem (Área / Linha)</th>
                  <th className="px-6 py-4 border-l border-slate-800">Maturação</th>
                  <th className="px-6 py-4">Cor</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-amber-500">Brix</th>
                  <th className="px-6 py-4 text-cyan-500">pH</th>
                  <th className="px-6 py-4 text-orange-500">Acidez (%)</th>
                  <th className="px-6 py-4 text-purple-500">Ratio</th>
                  <th className="px-6 py-4">NaOH</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtrados.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest">
                      Nenhum dado encontrado.
                    </td>
                  </tr>
                ) : (
                  filtrados.map((item, idx) => (
                    <tr key={item.id || idx} className="hover:bg-emerald-50/50 transition-colors whitespace-nowrap">
                      <td className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase">
                        {new Date(item.dtReferencia).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Apple size={14} className="text-emerald-500" />
                          <span className="font-bold text-slate-800 text-xs uppercase">
                            {item.variedade?.nmVariedade || "N/A"}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 border-l border-slate-100">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-600 uppercase">
                          <MapPin size={12} className="text-slate-400" />
                          <span>Área: {item.area?.cdArea || "-"}</span>
                          <span className="text-slate-300">|</span>
                          <span>Linha: {item.linha?.cdLinha || "-"}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 border-l border-slate-100 text-xs font-bold text-slate-700 uppercase">
                        {item.maturacao || "-"}
                      </td>
                      <td className="px-6 py-4 text-xs font-medium text-slate-600">
                        {item.cor || "-"}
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
                      <td className="px-6 py-4 text-right font-black text-purple-600 bg-purple-50/30">
                        {item.ratio}
                      </td>
                      <td className="px-6 py-4 text-right text-[11px] font-bold text-slate-600 font-mono">
                        {item.naoh}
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
                <div key={item.id || idx} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                  <div className="flex justify-between items-start border-b border-slate-50 pb-3">
                    <div className="flex-1 pr-2">
                      <div className="flex items-center gap-1.5">
                        <Apple size={14} className="text-emerald-500" />
                        <p className="font-black text-slate-800 text-sm uppercase leading-tight">
                          {item.variedade?.nmVariedade || "N/A"}
                        </p>
                      </div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase mt-1 flex items-center gap-1">
                        <MapPin size={10} /> Área {item.area?.cdArea || "-"} • Linha {item.linha?.cdLinha || "-"}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-[9px] font-black bg-slate-100 text-slate-600 px-2 py-1 rounded border border-slate-200 uppercase">
                        {new Date(item.dtReferencia).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 pt-1">
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">Brix</p>
                      <p className="font-black text-amber-600 text-xs">{item.brix}</p>
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">pH</p>
                      <p className="font-black text-cyan-600 text-xs">{item.ph}</p>
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">Acidez</p>
                      <p className="font-black text-orange-600 text-xs">{item.acidezPercent}%</p>
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">Ratio</p>
                      <p className="font-black text-purple-600 text-xs">{item.ratio}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-50">
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">Maturação</p>
                      <p className="font-bold text-slate-700 text-[10px] uppercase">{item.maturacao || "-"}</p>
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">Cor</p>
                      <p className="font-bold text-slate-600 text-[10px] capitalize">{item.cor || "-"}</p>
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">NaOH</p>
                      <p className="font-bold text-slate-600 text-[10px] font-mono">{item.naoh || "-"}</p>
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
            <div className="p-3 bg-emerald-50 rounded-xl">
              <Apple className="text-emerald-600" size={24} />
            </div>
            <div className="w-full md:w-auto">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                Analisar Indicador
              </label>
              <select
                className="w-full md:w-64 bg-slate-50 border-none outline-none text-slate-800 font-bold rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                value={metricaComparacao}
                onChange={(e) => setMetricaComparacao(e.target.value as keyof LabFrutaData)}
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
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Evolução Temporal</p>
              <ResponsiveContainer width="100%" height="90%">
                <LineChart data={chartEvolucao}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="data" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} domain={["auto", "auto"]} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }} />
                  <Line type="monotone" name={nomesMetricas[metricaComparacao]} dataKey="valor" stroke="#10b981" strokeWidth={4} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100">
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Comparação por Variedade</p>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={chartComparacaoVariedade}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="variedade" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Bar name="Média" dataKey="media" fill="#059669" radius={[6, 6, 0, 0]} />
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
                <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
                  <History size={20} />
                </div>
                Histórico de Laudos (Frutas)
              </h2>
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto bg-slate-50/50">
              <HistoricoRelatorios modulo="LAB_FRUTAS" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
