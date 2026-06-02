"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  RefreshCw,
  Database,
  Archive,
  CheckCircle,
  PieChart as PieChartIcon,
  User,
  FileText,
  History,
  X,
  Calendar,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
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

interface TamborData {
  id: number;
  usuarioId: number;
  numeroTambor: string;
  dataEnvaseBag: string;
  variedadeUva: string;
  fornecedor: string;
  acidez: number;
  relacao: number;
  cor420nm: number;
  cor520nm: number;
  cor620nm: number;
  status: string;
  motivoBaixa: string | null;
  observacaoBaixa: string | null;
  dataBaixa: string | null;
  usuarioBaixaId: number | null;
  envaseId: number | null;
}

export default function TamborEstoquePage() {
  const [disponiveis, setDisponiveis] = useState<TamborData[]>([]);
  const [baixados, setBaixados] = useState<TamborData[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Estados dos Filtros
  const [busca, setBusca] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");

  const { getUsername } = useUsers();

  const [viewMode, setViewMode] = useState<
    "disponiveis" | "baixados" | "graficos"
  >("disponiveis");

  const [isExporting, setIsExporting] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const carregarDados = async () => {
    try {
      setLoading(true);
      const [resDisp, resBaix] = await Promise.all([
        api.get("/tambores/disponiveis"),
        api.get("/tambores/baixados"),
      ]);
      setDisponiveis(resDisp.data);
      setBaixados(resBaix.data);
    } catch (err) {
      console.error("Erro ao buscar Tambores:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  // Lógica de Filtro por Texto e Data
  const aplicarFiltros = (array: TamborData[], isHistory: boolean) => {
    return array.filter((item) => {
      // 1. Filtro de Texto
      const num = item.numeroTambor || "";
      const varUva = item.variedadeUva || "";
      const forn = item.fornecedor || "";
      const user = getUsername(item.usuarioId) || "";

      const passaTexto =
        num.toLowerCase().includes(busca.toLowerCase()) ||
        varUva.toLowerCase().includes(busca.toLowerCase()) ||
        forn.toLowerCase().includes(busca.toLowerCase()) ||
        user.toLowerCase().includes(busca.toLowerCase());

      // 2. Filtro de Data
      let passaData = true;
      if (dataInicio || dataFim) {
        // Pega a data certa dependendo da aba
        const dataReferencia = isHistory ? item.dataBaixa : item.dataEnvaseBag;
        
        if (!dataReferencia) {
          passaData = false;
        } else {
          // Extrai apenas a parte da data (YYYY-MM-DD) para comparar corretamente sem fuso horário
          const dataItemStr = dataReferencia.split("T")[0];
          
          if (dataInicio && dataItemStr < dataInicio) passaData = false;
          if (dataFim && dataItemStr > dataFim) passaData = false;
        }
      }

      return passaTexto && passaData;
    });
  };

  const disponiveisFiltrados = useMemo(
    () => aplicarFiltros(disponiveis, false),
    [busca, dataInicio, dataFim, disponiveis]
  );
  
  const baixadosFiltrados = useMemo(
    () => aplicarFiltros(baixados, true),
    [busca, dataInicio, dataFim, baixados]
  );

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

      const isHistory = viewMode === "baixados";
      const dadosParaExportar = isHistory ? baixadosFiltrados : disponiveisFiltrados;

      const colunas = [
        "Tambor / Status",
        "Variedade / Fornecedor",
        isHistory ? "Data Baixa / Motivo" : "Data Envase",
        "Análise Química\n(Acidez / Rel)",
        "Cromática\n(420 / 520 / 620)",
        "Responsável",
      ];

      const linhas = dadosParaExportar.map((item) => {
        const dataPrincipal = isHistory
          ? item.dataBaixa
            ? new Date(item.dataBaixa).toLocaleDateString("pt-BR", { timeZone: "UTC" })
            : "-"
          : new Date(item.dataEnvaseBag).toLocaleDateString("pt-BR", { timeZone: "UTC" });

        const statusFmt = item.status.replace("_", " ").toUpperCase();
        const detalheBaixa = isHistory ? `\nMotivo: ${item.motivoBaixa || "-"}` : "";
        
        const responsavelStr = isHistory && item.usuarioBaixaId
          ? getUsername(item.usuarioBaixaId)
          : getUsername(item.usuarioId);

        return [
          `T-${item.numeroTambor}\n${statusFmt}`,
          `${item.variedadeUva}\n${item.fornecedor}`,
          `${dataPrincipal}${detalheBaixa}`,
          `Ac: ${item.acidez}\nRel: ${item.relacao}`,
          `420nm: ${item.cor420nm}\n520nm: ${item.cor520nm}\n620nm: ${item.cor620nm}`,
          responsavelStr,
        ];
      });

      const tituloRelatorio = isHistory
        ? "Histórico de Baixas de Tambores"
        : "Inventário de Estoque Disponível - Tambores";

      // Inclui a informação do filtro de data no subtítulo se houver
      let subtituloData = "";
      if (dataInicio && dataFim) subtituloData = ` (Período: ${dataInicio.split("-").reverse().join("/")} a ${dataFim.split("-").reverse().join("/")})`;
      else if (dataInicio) subtituloData = ` (A partir de: ${dataInicio.split("-").reverse().join("/")})`;
      else if (dataFim) subtituloData = ` (Até: ${dataFim.split("-").reverse().join("/")})`;

      const pdfBlob = await gerarRelatorioPDF({
        titulo: tituloRelatorio,
        subtitulo: `Relatório de movimentação de tambores - Unidade Indústria${subtituloData} - (${linhas.length} un)`,
        colunas,
        linhas,
        assinatura: "NILSON",
        orientacao: 'landscape'
      });

      const base64data = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(pdfBlob as Blob);
        reader.onloadend = () => resolve(reader.result as string);
      });

      await api.post("/reports", {
        modulo: "ESTOQUE_TAMBOR",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: usuarioLogado.id,
        extensao: "pdf",
      });

      alert(`✅ ${isHistory ? "Histórico" : "Inventário"} salvo com sucesso!`);
    } catch (error) {
      console.error("Erro PDF Tambores:", error);
      alert("Falha ao gerar relatório de estoque.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const { utils, write } = await import("xlsx");
      const isHistory = viewMode === "baixados";
      const dadosParaExportar = isHistory ? baixadosFiltrados : disponiveisFiltrados;

      const userStr = localStorage.getItem("@Industria:User");
      const usuarioLogado = userStr ? JSON.parse(userStr) : { id: 2 };

      const dadosExcel = dadosParaExportar.map((item) => ({
        Tambor: `T-${item.numeroTambor}`,
        Status: item.status.replace("_", " "),
        Variedade: item.variedadeUva,
        Fornecedor: item.fornecedor,
        [isHistory ? "Data_Baixa" : "Data_Envase"]: isHistory
          ? item.dataBaixa
            ? new Date(item.dataBaixa).toLocaleDateString("pt-BR", { timeZone: "UTC" })
            : "-"
          : new Date(item.dataEnvaseBag).toLocaleDateString("pt-BR", { timeZone: "UTC" }),
        Motivo_Baixa: isHistory ? item.motivoBaixa || "-" : "N/A",
        Acidez: item.acidez,
        Relacao: item.relacao,
        Cor_420nm: item.cor420nm,
        Cor_520nm: item.cor520nm,
        Cor_620nm: item.cor620nm,
        Responsavel: isHistory && item.usuarioBaixaId
            ? getUsername(item.usuarioBaixaId)
            : getUsername(item.usuarioId),
      }));

      const ws = utils.json_to_sheet(dadosExcel);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "EstoqueTambores");

      const excelBuffer = write(wb, { bookType: "xlsx", type: "array" });
      const base64data = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${Buffer.from(excelBuffer).toString("base64")}`;

      await api.post("/reports", {
        modulo: "ESTOQUE_TAMBOR",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: usuarioLogado.id, // Corrigido para pegar dinâmico
        extensao: "xlsx",
      });

      alert("✅ Planilha de Tambores (Excel) salva no histórico!");
    } catch (error) {
      console.error("Erro Excel:", error);
      alert("Erro ao gerar Excel.");
    } finally {
      setIsExporting(false);
    }
  };

  const chartStatus = [
    { name: "Disponível", value: disponiveis.length, color: "#10b981" },
    { name: "Baixado/Usado", value: baixados.length, color: "#64748b" },
  ];

  const chartFornecedores = useMemo(() => {
    const agrupado: Record<string, number> = {};
    [...disponiveis, ...baixados].forEach((item) => {
      const f = item.fornecedor || "Desconhecido";
      agrupado[f] = (agrupado[f] || 0) + 1;
    });
    return Object.entries(agrupado).map(([nome, qtd]) => ({
      fornecedor: nome,
      quantidade: qtd,
    }));
  }, [disponiveis, baixados]);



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
              <div className="p-1.5 md:p-2 bg-slate-800 rounded-lg text-white shadow-sm shrink-0">
                <Database size={20} className="md:w-6 md:h-6" />
              </div>
              <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                <span>ESTOQUE</span>
                <span className="text-emerald-600">TAMBORES</span>
              </div>
            </h1>
            <p className="text-slate-500 text-[10px] md:text-xs font-bold uppercase tracking-widest mt-1">
              Rastreabilidade, ocupação e histórico
            </p>
          </div>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <button
            onClick={() => setIsHistoryModalOpen(true)}
            className="flex-1 md:flex-none flex justify-center items-center gap-2 px-4 py-3 md:py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition shadow-sm text-sm"
          >
            <History size={16} className="text-slate-500" /> 
            <span className="md:inline">Histórico</span>
          </button>
          <button
            onClick={carregarDados}
            className="flex-1 md:flex-none flex justify-center items-center gap-2 px-4 py-3 md:py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition shadow-sm text-sm"
          >
            <RefreshCw size={16} className={loading ? "animate-spin text-slate-500" : "text-slate-500"} />
            <span className="md:inline">Atualizar</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          title="Estoque Disponível"
          value={`${disponiveis.length} un.`}
          icon={<span className="text-emerald-500 flex"><Database /></span>}
        />
        <KpiCard
          title="Total de Baixas/Uso"
          value={`${baixados.length} un.`}
          icon={<span className="text-slate-400 flex"><Archive /></span>}
        />
        <KpiCard
          title="Volume Total Cadastrado"
          value={`${disponiveis.length + baixados.length} un.`}
          icon={<span className="text-blue-500 flex"><PieChartIcon /></span>}
        />
      </div>

      {/* PAINEL DE CONTROLE (Abas e Filtros Responsivos) */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-4">
        
        {/* Linha 1: Abas */}
        <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100 overflow-x-auto w-full md:w-fit">
          <button
            onClick={() => setViewMode("disponiveis")}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
              viewMode === "disponiveis" ? "bg-white text-emerald-700 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <CheckCircle size={14} /> Disponíveis
          </button>
          <button
            onClick={() => setViewMode("baixados")}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
              viewMode === "baixados" ? "bg-white text-slate-800 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <Archive size={14} /> Histórico (Baixas)
          </button>
          <button
            onClick={() => setViewMode("graficos")}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
              viewMode === "graficos" ? "bg-white text-blue-700 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <PieChartIcon size={14} /> Visão Geral
          </button>
        </div>

        {/* Linha 2: Busca, Datas e Botões de Exportação */}
        <div className="flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center">
          
          <div className="flex flex-col lg:flex-row gap-3 w-full xl:w-auto">
            {/* Campo de Busca */}
            <div className="relative w-full lg:w-72">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Nº Tambor, Usuário ou Variedade..."
                className="w-full pl-12 pr-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-slate-500 outline-none text-slate-700 font-bold text-sm transition-all"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            </div>

            {/* Filtro de Datas */}
            {viewMode !== "graficos" && (
              <div className="flex flex-col sm:flex-row gap-2 items-center w-full lg:w-auto bg-slate-50 p-1.5 rounded-xl border border-slate-100">
                <div className="relative w-full sm:w-auto">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="date"
                    className="w-full sm:w-35 pl-9 pr-2 py-2 bg-transparent border-none outline-none focus:ring-0 text-xs font-bold text-slate-600 uppercase tracking-widest cursor-pointer"
                    value={dataInicio}
                    onChange={(e) => setDataInicio(e.target.value)}
                    title="Data Inicial"
                  />
                </div>
                <span className="text-slate-400 text-xs font-black uppercase hidden sm:block">Até</span>
                <div className="relative w-full sm:w-auto">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="date"
                    className="w-full sm:w-35 pl-9 pr-2 py-2 bg-transparent border-none outline-none focus:ring-0 text-xs font-bold text-slate-600 uppercase tracking-widest cursor-pointer"
                    value={dataFim}
                    onChange={(e) => setDataFim(e.target.value)}
                    title="Data Final"
                  />
                </div>
                
                {(dataInicio || dataFim) && (
                  <button
                    onClick={() => { setDataInicio(""); setDataFim(""); }}
                    className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all ml-1"
                    title="Limpar Datas"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Grupo de Ações (Exportar) */}
          {viewMode !== "graficos" && (
            <div className="flex flex-col sm:flex-row gap-2 w-full xl:w-auto mt-2 xl:mt-0">
              <button
                onClick={handleExportPDF}
                disabled={isExporting}
                className={`flex items-center justify-center w-full sm:w-auto gap-2 px-6 py-3 text-white text-xs uppercase font-black tracking-wider rounded-xl transition-all shadow-sm active:scale-95 disabled:opacity-70 ${
                  viewMode === "disponiveis" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-slate-800 hover:bg-slate-900"
                }`}
              >
                <FileText size={16} /> PDF
              </button>

              <button
                onClick={handleExportExcel}
                disabled={isExporting}
                className={`flex items-center justify-center w-full sm:w-auto gap-2 px-6 py-3 text-white text-xs uppercase font-black tracking-wider rounded-xl transition-all shadow-sm active:scale-95 disabled:opacity-70 ${
                  viewMode === "disponiveis" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-slate-800 hover:bg-slate-900"
                }`}
              >
                <FileText size={16} /> Excel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* CONTEÚDO DINÂMICO */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <RefreshCw className="animate-spin text-slate-500" size={40} />
          <p className="text-sm font-bold uppercase tracking-widest">Sincronizando Dados...</p>
        </div>
      ) : viewMode === "graficos" ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in zoom-in-95 duration-300">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 text-center">Ocupação / Status Atual</p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartStatus}
                    innerRadius={80}
                    outerRadius={110}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {chartStatus.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 text-center">Origem (Fornecedores Histórico)</p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartFornecedores}
                  layout="vertical"
                  margin={{ left: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                  <XAxis type="number" hide />
                  <YAxis dataKey="fornecedor" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} width={100} />
                  <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Bar name="Qtd. Tambores" dataKey="quantidade" fill="#3b82f6" radius={[0, 6, 6, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden w-full">
          
          {/* TABELA DESKTOP */}
          <div className="hidden md:block overflow-x-auto w-full">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className={viewMode === "disponiveis" ? "bg-slate-900 border-b border-emerald-900" : "bg-slate-900 border-b border-slate-800"}>
                <tr className="text-[10px] uppercase font-black text-slate-400 tracking-widest whitespace-nowrap">
                  <th className="px-6 py-4">Nº Tambor</th>
                  <th className="px-6 py-4">Usuário (Origem)</th>
                  <th className="px-6 py-4">Status</th>
                  {viewMode === "disponiveis" ? (
                    <th className="px-6 py-4">Data Envase Bag</th>
                  ) : (
                    <th className="px-6 py-4 text-orange-400">Data Baixa / Motivo</th>
                  )}
                  <th className="px-6 py-4 border-l border-slate-800">Variedade / Fornecedor</th>
                  <th className="px-6 py-4 border-l border-slate-800">Acidez</th>
                  <th className="px-6 py-4">Relação</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-rose-400">C. 420</th>
                  <th className="px-6 py-4 text-rose-400">C. 520</th>
                  <th className="px-6 py-4 text-rose-400">C. 620</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {(viewMode === "disponiveis" ? disponiveisFiltrados : baixadosFiltrados).length === 0 ? (
                  <tr>
                    <td colSpan={10} className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest">
                      Nenhum tambor encontrado para os filtros selecionados.
                    </td>
                  </tr>
                ) : (
                  (viewMode === "disponiveis" ? disponiveisFiltrados : baixadosFiltrados).map((item) => (
                    <tr key={item.id} className={`transition-colors whitespace-nowrap ${viewMode === "disponiveis" ? "hover:bg-emerald-50/50" : "hover:bg-slate-50"}`}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Database size={16} className={viewMode === "disponiveis" ? "text-emerald-500" : "text-slate-400"} />
                          <span className="font-black text-slate-800 text-sm">
                            T-{item.numeroTambor}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-500 uppercase">
                          <User size={12} className="text-slate-400" />
                          {getUsername(item.usuarioId)}
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-[9px] font-black border uppercase tracking-wider ${
                            item.status === "DISPONIVEL"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-slate-50 text-slate-700 border-slate-200"
                          }`}
                        >
                          {item.status.replace("_", " ")}
                        </span>
                      </td>

                      {viewMode === "disponiveis" ? (
                        <td className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase">
                          {new Date(item.dataEnvaseBag).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                        </td>
                      ) : (
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="font-black text-orange-600 text-xs">
                              {item.dataBaixa ? new Date(item.dataBaixa).toLocaleDateString("pt-BR", { timeZone: "UTC" }) : "-"}
                            </span>
                            <span className="text-[10px] font-bold text-slate-500 max-w-37.5 truncate uppercase mt-0.5" title={item.observacaoBaixa || ""}>
                              {item.motivoBaixa} {item.envaseId && `(Lote Envase)`}
                            </span>
                            {item.usuarioBaixaId && (
                              <span className="text-[9px] font-black text-slate-400 mt-1 uppercase">
                                Por: {getUsername(item.usuarioBaixaId)}
                              </span>
                            )}
                          </div>
                        </td>
                      )}

                      <td className="px-6 py-4 border-l border-slate-100">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-800 text-xs uppercase">
                            {item.variedadeUva}
                          </span>
                          <span className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">
                            {item.fornecedor}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 border-l border-slate-100 font-black text-slate-700">
                        {item.acidez}
                      </td>
                      <td className="px-6 py-4 font-black text-slate-700">
                        {item.relacao}
                      </td>

                      <td className="px-6 py-4 border-l border-slate-100 font-bold text-rose-500">
                        {item.cor420nm}
                      </td>
                      <td className="px-6 py-4 font-bold text-rose-500">
                        {item.cor520nm}
                      </td>
                      <td className="px-6 py-4 font-bold text-rose-500">
                        {item.cor620nm}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* CARDS MOBILE */}
          <div className="md:hidden grid grid-cols-1 gap-4 p-4 bg-slate-50">
             {(viewMode === "disponiveis" ? disponiveisFiltrados : baixadosFiltrados).length === 0 ? (
               <div className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest">
                  Nenhum tambor encontrado.
               </div>
             ) : (
                (viewMode === "disponiveis" ? disponiveisFiltrados : baixadosFiltrados).map((item) => (
                  <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                     
                     <div className="flex justify-between items-start border-b border-slate-50 pb-3">
                        <div className="flex items-center gap-2">
                           <div className={`p-2 rounded-lg ${viewMode === "disponiveis" ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-600"}`}>
                              <Database size={20} />
                           </div>
                           <div>
                              <p className="font-black text-slate-800 text-base leading-none">T-{item.numeroTambor}</p>
                              <p className="text-[9px] font-bold text-slate-400 uppercase mt-1 flex items-center gap-1">
                                 <User size={10} /> {getUsername(item.usuarioId)}
                              </p>
                           </div>
                        </div>
                        <span className={`px-2 py-1 rounded text-[8px] font-black border uppercase tracking-wider ${
                            item.status === "DISPONIVEL"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-slate-50 text-slate-700 border-slate-200"
                          }`}
                        >
                          {item.status.replace("_", " ")}
                        </span>
                     </div>

                     <div className="bg-slate-50/50 p-2 rounded-lg border border-slate-100 flex justify-between items-center">
                        <div>
                           <p className="text-[8px] font-black text-slate-400 uppercase">Variedade</p>
                           <p className="font-bold text-slate-800 text-xs uppercase">{item.variedadeUva}</p>
                        </div>
                        <div className="text-right">
                           <p className="text-[8px] font-black text-slate-400 uppercase">Fornecedor</p>
                           <p className="font-bold text-slate-600 text-xs uppercase">{item.fornecedor}</p>
                        </div>
                     </div>

                     {viewMode === "baixados" && (
                         <div className="bg-orange-50/50 p-2 rounded-lg border border-orange-100">
                           <div className="flex justify-between items-start">
                              <div>
                                 <p className="text-[8px] font-black text-orange-700 uppercase">Data da Baixa</p>
                                 <p className="font-black text-orange-600 text-xs">
                                    {item.dataBaixa ? new Date(item.dataBaixa).toLocaleDateString("pt-BR", { timeZone: "UTC" }) : "-"}
                                 </p>
                              </div>
                              {item.usuarioBaixaId && (
                                 <div className="text-right">
                                    <p className="text-[8px] font-black text-orange-700 uppercase">Responsável</p>
                                    <p className="font-bold text-slate-700 text-xs uppercase">{getUsername(item.usuarioBaixaId)}</p>
                                 </div>
                              )}
                           </div>
                           <div className="mt-2 pt-2 border-t border-orange-100/50">
                              <p className="text-[8px] font-black text-orange-700 uppercase">Motivo</p>
                              <p className="font-bold text-slate-700 text-xs uppercase">{item.motivoBaixa} {item.envaseId && `(Lote Envase)`}</p>
                           </div>
                        </div>
                     )}

                     {viewMode === "disponiveis" && (
                         <div className="flex justify-between items-center">
                           <p className="text-[8px] font-black text-slate-400 uppercase">Data Envase</p>
                           <p className="font-black text-slate-600 text-[10px] uppercase">
                              {new Date(item.dataEnvaseBag).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                           </p>
                         </div>
                     )}

                     <div className="grid grid-cols-5 gap-1 pt-2 border-t border-slate-50">
                        <div>
                           <p className="text-[7px] font-black text-slate-400 uppercase">Acidez</p>
                           <p className="font-black text-slate-700 text-[10px]">{item.acidez}</p>
                        </div>
                        <div>
                           <p className="text-[7px] font-black text-slate-400 uppercase">Relação</p>
                           <p className="font-black text-slate-700 text-[10px]">{item.relacao}</p>
                        </div>
                        <div>
                           <p className="text-[7px] font-black text-slate-400 uppercase">C. 420</p>
                           <p className="font-bold text-rose-500 text-[10px]">{item.cor420nm}</p>
                        </div>
                        <div>
                           <p className="text-[7px] font-black text-slate-400 uppercase">C. 520</p>
                           <p className="font-bold text-rose-500 text-[10px]">{item.cor520nm}</p>
                        </div>
                        <div>
                           <p className="text-[7px] font-black text-slate-400 uppercase">C. 620</p>
                           <p className="font-bold text-rose-500 text-[10px]">{item.cor620nm}</p>
                        </div>
                     </div>
                  </div>
                ))
             )}
          </div>
        </div>
      )}

      {/* MODAL DE HISTÓRICO DE LAUDOS */}
      {isHistoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-white">
              <h2 className="text-xl font-black text-slate-800 flex items-center gap-3">
                <div className="p-2 bg-slate-100 text-slate-600 rounded-lg">
                  <History size={20} />
                </div>
                Histórico de Laudos (Estoque)
              </h2>
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto bg-slate-50/50">
              <HistoricoRelatorios modulo="ESTOQUE_TAMBOR" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}