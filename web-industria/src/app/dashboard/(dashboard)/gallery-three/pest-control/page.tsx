"use client";

import { useState, useEffect, useMemo, Activity } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  RefreshCw,
  BarChart2,
  Table as TableIcon,
  Bug,
  ShieldAlert,
  Crosshair,
  User,
  FileText,
  MapPin,
  Filter,
  History,
  X,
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
import { useUsers } from "@/hooks/useUsers";
import { gerarRelatorioPDF } from "@/utils/pdfGenerator";
import HistoricoRelatorios from "@/components/HistoricoRelatorios";
import { KpiCard } from "@/components/widgets/kpi";

interface PestRecord {
  id: number;
  pestControlId: number;
  area: string;
  tipoPraga: string;
  quantidade: number;
  numeroArmadilha: string;
}

interface PestControlData {
  id: number;
  usuarioId: number;
  dtReferencia: string;
  observacoesGerais: string;
  registros: PestRecord[];
}

export default function PestControlPage() {
  const [dados, setDados] = useState<PestControlData[]>([]);
  const [loading, setLoading] = useState(true);
  const { getUsername } = useUsers();

  const [busca, setBusca] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");

  const [filtroArea, setFiltroArea] = useState("");
  const [filtroPraga, setFiltroPraga] = useState("");
  const [filtroArmadilha, setFiltroArmadilha] = useState("");

  const [viewMode, setViewMode] = useState<"resumo" | "detalhado" | "graficos">(
    "resumo",
  );
  const [tipoGraficoBarra, setTipoGraficoBarra] = useState<"praga" | "area">(
    "praga",
  );

  
  const [isExporting, setIsExporting] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const carregarDados = async () => {
    try {
      setLoading(true);
      const res = await api.get("/pest-control");
      setDados(res.data);
    } catch (err) {
      console.error("Erro ao buscar Controle de Pragas:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const { areasUnicas, pragasUnicas, armadilhasUnicas } = useMemo(() => {
    const areas = new Set<string>();
    const pragas = new Set<string>();
    const armadilhas = new Set<string>();

    dados.forEach((item) => {
      item.registros?.forEach((r) => {
        if (r.area) areas.add(r.area);
        if (r.tipoPraga) pragas.add(r.tipoPraga);
        if (r.numeroArmadilha) armadilhas.add(r.numeroArmadilha);
      });
    });

    return {
      areasUnicas: Array.from(areas).sort(),
      pragasUnicas: Array.from(pragas).sort(),
      armadilhasUnicas: Array.from(armadilhas).sort(
        (a, b) => Number(a) - Number(b),
      ),
    };
  }, [dados]);

  const filtrados = useMemo(() => {
    return dados
      .map((item) => {
        const registrosFiltrados =
          item.registros?.filter((r) => {
            const matchArea = filtroArea ? r.area === filtroArea : true;
            const matchPraga = filtroPraga ? r.tipoPraga === filtroPraga : true;
            const matchArmadilha = filtroArmadilha
              ? r.numeroArmadilha === filtroArmadilha
              : true;
            return matchArea && matchPraga && matchArmadilha;
          }) || [];

        return { ...item, registros: registrosFiltrados };
      })
      .filter((item) => {
        const temFiltroEspecifico =
          filtroArea || filtroPraga || filtroArmadilha;
        if (temFiltroEspecifico && item.registros.length === 0) return false;

        const obs = item.observacoesGerais || "";
        const user = getUsername(item.usuarioId) || "";
        const temAreaOuPraga = item.registros.some(
          (r) =>
            r.area.toLowerCase().includes(busca.toLowerCase()) ||
            r.tipoPraga.toLowerCase().includes(busca.toLowerCase()) ||
            r.numeroArmadilha.toLowerCase().includes(busca.toLowerCase()),
        );

        const matchTexto =
          obs.toLowerCase().includes(busca.toLowerCase()) ||
          user.toLowerCase().includes(busca.toLowerCase()) ||
          temAreaOuPraga;

        let matchData = true;
        if (item.dtReferencia) {
          const dataApenasStr = item.dtReferencia.split("T")[0];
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
  }, [
    busca,
    dataInicio,
    dataFim,
    filtroArea,
    filtroPraga,
    filtroArmadilha,
    dados,
    getUsername,
  ]);

  const registrosDetalhados = useMemo(() => {
    const flatList: any[] = [];
    filtrados.forEach((item) => {
      item.registros?.forEach((reg) => {
        if (reg.quantidade > 0) {
          flatList.push({
            ...reg,
            dtReferencia: item.dtReferencia,
            usuarioId: item.usuarioId,
            observacoesGerais: item.observacoesGerais,
            inspecaoId: item.id,
          });
        }
      });
    });
    return flatList.sort(
      (a, b) =>
        new Date(b.dtReferencia).getTime() - new Date(a.dtReferencia).getTime(),
    );
  }, [filtrados]);


  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      // 1. Auditoria e Segurança
      const userStr = localStorage.getItem("@Industria:User");
      if (!userStr) {
        alert("Sessão expirada. Faça login novamente.");
        setIsExporting(false);
        return;
      }
      const usuarioLogado = JSON.parse(userStr);

      // 2. Definição das Colunas Técnicas
      const colunas = [
        "Data Inspeção",
        "Setor / Área",
        "Armadilha",
        "Praga Identificada",
        "Quantidade",
        "Inspetor / Responsável",
      ];

      // 3. Mapeamento das Linhas (Organização Visual Premium)
      const linhas = registrosDetalhados.map((reg) => {
        const dataFmt = new Date(reg.dtReferencia).toLocaleDateString("pt-BR", {
          timeZone: "UTC",
        });

        return [
          // Cronologia
          dataFmt,
          
          // Localização
          reg.area || "N/A",
          
          // Identificação da Armadilha
          `#${reg.numeroArmadilha}`,
          
          // Tipo de Praga (Formatado em Caps para destaque)
          reg.tipoPraga.replace("_", " ").toUpperCase(),
          
          // Volume de Captura
          `${reg.quantidade} un`,
          
          // Auditoria de Inspeção
          getUsername(reg.usuarioId),
        ];
      });

      // 4. Geração do PDF "Premium" em Landscape
      const pdfBlob = await gerarRelatorioPDF({
        titulo: "Relatório de Monitoramento e Controle de Pragas",
        subtitulo: `Laudo técnico de inspeção e ocorrências - Unidade Indústria (${linhas.length} capturas)`,
        colunas,
        linhas,
        assinatura: "NILSON",
        orientacao: 'landscape', // 🚀 Melhor para relatórios de inspeção detalhada
      });

      // 5. Conversão para Base64
      const base64data = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(pdfBlob as Blob);
        reader.onloadend = () => resolve(reader.result as string);
      });

      // 6. Registro no Histórico Centralizado
      await api.post("/reports", {
        modulo: "PEST_CONTROL",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: usuarioLogado.id, 
        extensao: "pdf",
      });

      alert("✅ Laudo de Controle de Pragas assinado e salvo no histórico!");
    } catch (error) {
      console.error("Erro PDF Pragas:", error);
      alert("Falha ao gerar laudo técnico de monitoramento.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const { utils, write } = await import("xlsx");

      const dadosExcel = registrosDetalhados.map(reg => ({
        Data_Inspecao: new Date(reg.dtReferencia).toLocaleDateString("pt-BR", { timeZone: "UTC" }),
        Setor_Area: reg.area,
        Numero_Armadilha: reg.numeroArmadilha,
        Praga_Identificada: reg.tipoPraga.replace("_", " "),
        Quantidade: reg.quantidade,
        Inspetor: getUsername(reg.usuarioId),
        Data_Registro: new Date(reg.createdAt).toLocaleString("pt-BR")
      }));

      const ws = utils.json_to_sheet(dadosExcel);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "ControlePragas");

      const excelBuffer = write(wb, { bookType: "xlsx", type: "array" });
      const base64data = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${Buffer.from(excelBuffer).toString("base64")}`;

      await api.post("/reports", {
        modulo: "PEST_CONTROL",
        destino: "INDUSTRIA",
        arquivoBase64: base64data,
        usuarioId: 2,
        extensao: "xlsx", 
      });

      alert("✅ Planilha de Pragas (Excel) salva no histórico!");
    } catch (error) {
      console.error("Erro Excel:", error);
      alert("Erro ao gerar Excel.");
    } finally {
      setIsExporting(false);
    }
  };


  const totalInspecoes = filtrados.length;
  const totalPragasCapturadas = filtrados.reduce(
    (acc, item) =>
      acc + (item.registros?.reduce((sum, r) => sum + r.quantidade, 0) || 0),
    0,
  );

  const pragaMaisComum = useMemo(() => {
    const contagem: Record<string, number> = {};
    filtrados.forEach((item) => {
      item.registros?.forEach((r) => {
        if (r.quantidade > 0)
          contagem[r.tipoPraga] = (contagem[r.tipoPraga] || 0) + r.quantidade;
      });
    });
    const ordenado = Object.entries(contagem).sort((a, b) => b[1] - a[1]);
    return ordenado.length > 0 ? ordenado[0][0].replace("_", " ") : "Nenhuma";
  }, [filtrados]);

  const chartEvolucao = useMemo(() => {
    const ordenado = [...filtrados].sort(
      (a, b) =>
        new Date(a.dtReferencia).getTime() - new Date(b.dtReferencia).getTime(),
    );
    return ordenado.map((item) => {
      const totalDia =
        item.registros?.reduce((sum, r) => sum + r.quantidade, 0) || 0;
      return {
        data: new Date(item.dtReferencia).toLocaleDateString("pt-BR", {
          timeZone: "UTC",
          day: "2-digit",
          month: "2-digit",
        }),
        "Pragas Encontradas": totalDia,
      };
    });
  }, [filtrados]);

  const chartBarras = useMemo(() => {
    const agrupado: Record<string, number> = {};
    filtrados.forEach((item) => {
      item.registros?.forEach((r) => {
        if (r.quantidade > 0) {
          const chave = tipoGraficoBarra === "praga" ? r.tipoPraga : r.area;
          agrupado[chave] = (agrupado[chave] || 0) + r.quantidade;
        }
      });
    });
    return Object.entries(agrupado)
      .map(([nome, qtd]) => ({ nome: nome.replace("_", " "), quantidade: qtd }))
      .sort((a, b) => b.quantidade - a.quantidade);
  }, [filtrados, tipoGraficoBarra]);

  const getBadgeColor = (tipo: string) => {
    switch (tipo.toUpperCase()) {
      case "RATO":
        return "bg-stone-100 text-stone-700 border-stone-300";
      case "BARATA":
        return "bg-amber-100 text-amber-800 border-amber-300";
      case "ARANHA":
      case "ESCORPIAO":
        return "bg-rose-100 text-rose-700 border-rose-300";
      case "COBRA":
        return "bg-emerald-100 text-emerald-800 border-emerald-300";
      case "PASSARO":
        return "bg-sky-100 text-sky-700 border-sky-300";
      default:
        return "bg-slate-100 text-slate-600 border-slate-300";
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10 text-slate-800">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard/gallery-three"
            className="p-2 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft size={20} className="text-slate-600" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tighter flex items-center gap-2 md:gap-3">
              <div className="p-1.5 md:p-2 bg-amber-600 rounded-lg text-white shadow-sm shrink-0">
                <Bug size={20} className="md:w-6 md:h-6" />
              </div>
              <div className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                <span>CONTROLE DE</span>
                <span className="text-amber-600">PRAGAS</span>
              </div>
            </h1>
            <p className="text-slate-500 text-[10px] md:text-xs font-bold uppercase tracking-widest mt-1">
              Monitoramento de infestações e armadilhas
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
            <RefreshCw size={16} className={loading ? "animate-spin text-amber-500" : "text-amber-500"} />
            <span className="md:inline">Atualizar</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <KpiCard
          title="Inspeções Exibidas"
          value={totalInspecoes.toString()}
          icon={<span className="text-slate-600 flex"><Search /></span>}
        />
        <KpiCard
          title="Pragas Capturadas"
          value={totalPragasCapturadas.toString()}
          icon={<span className="text-amber-500 flex"><Bug /></span>}
        />
        <KpiCard
          title="Maior Ocorrência"
          value={pragaMaisComum.replace("_", " ")}
          icon={<span className="text-rose-500 flex"><ActivityIcon /></span>}
        />
        <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100 shadow-sm flex flex-col justify-between h-full">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-black text-amber-700 uppercase tracking-widest">
              Status do Controle
            </span>
            <div className="p-2 bg-white rounded-lg shadow-sm">
              <ShieldAlert className="text-amber-500" size={16} />
            </div>
          </div>
          <p className="text-lg font-black text-amber-900 truncate tracking-tight">Vigilância Ativa</p>
        </div>
      </div>

      {/* PAINEL DE CONTROLE DE FILTROS E ABAS */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-4">
        
        {/* Linha 1: Chips de Área de Acesso Rápido */}
        <div className="flex gap-2 overflow-x-auto pb-2 border-b border-slate-100 scrollbar-hide">
          {areasUnicas.map((area) => (
            <button
              key={area}
              onClick={() => setFiltroArea(area)}
              className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider whitespace-nowrap transition-all ${
                filtroArea === area
                  ? "bg-amber-600 text-white shadow-md border border-amber-700"
                  : "bg-slate-50 text-slate-500 border border-slate-200 hover:bg-slate-100 hover:text-slate-700"
              }`}
            >
              {area}
            </button>
          ))}
        </div>

        {/* Linha 2: Abas de Visualização */}
        <div className="flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center">
          <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100 overflow-x-auto w-full xl:w-auto shrink-0">
            <button
              onClick={() => setViewMode("resumo")}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
                viewMode === "resumo" ? "bg-white text-amber-700 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <TableIcon size={14} /> Resumo Diário
            </button>
            <button
              onClick={() => setViewMode("detalhado")}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
                viewMode === "detalhado" ? "bg-white text-amber-700 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <MapPin size={14} /> Detalhado
            </button>
            <button
              onClick={() => setViewMode("graficos")}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs uppercase font-black tracking-wider transition-all whitespace-nowrap ${
                viewMode === "graficos" ? "bg-white text-amber-700 shadow-sm border border-slate-200" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <BarChart2 size={14} /> Mapa de Risco
            </button>
          </div>

          {/* Datas, Busca e Exportação */}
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
                {(dataInicio || dataFim) && (
                  <button
                    onClick={() => { setDataInicio(""); setDataFim(""); }}
                    className="p-1 text-slate-400 hover:text-rose-500 transition-colors ml-1"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            )}

            <div className="relative w-full md:w-64 shrink-0">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Buscar texto geral..."
                className="w-full pl-12 pr-4 py-3 md:py-2 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-amber-500 outline-none text-slate-700 font-bold text-sm h-full transition-all"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            </div>

            {viewMode !== "graficos" && (
              <div className="flex gap-2 w-full md:w-auto mt-2 md:mt-0">
                <button
                  onClick={handleExportPDF}
                  disabled={isExporting}
                  className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-3 md:py-2 bg-amber-600 text-white text-xs uppercase font-black tracking-wider rounded-xl hover:bg-amber-700 transition-all shadow-sm active:scale-95 disabled:opacity-70"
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

        {/* Linha 3: Filtros Estruturais Adicionais */}
        {viewMode !== "graficos" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <select
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider rounded-xl outline-none focus:ring-2 focus:ring-amber-500 appearance-none cursor-pointer"
                value={filtroArea}
                onChange={(e) => setFiltroArea(e.target.value)}
              >
                <option value="">Todas as Áreas</option>
                {areasUnicas.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
            
            <div className="relative">
              <Bug className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <select
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider rounded-xl outline-none focus:ring-2 focus:ring-amber-500 appearance-none cursor-pointer"
                value={filtroPraga}
                onChange={(e) => setFiltroPraga(e.target.value)}
              >
                <option value="">Todas as Pragas</option>
                {pragasUnicas.map((p) => (
                  <option key={p} value={p}>{p.replace("_", " ")}</option>
                ))}
              </select>
            </div>

            <div className="relative">
              <Crosshair className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <select
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider rounded-xl outline-none focus:ring-2 focus:ring-amber-500 appearance-none cursor-pointer"
                value={filtroArmadilha}
                onChange={(e) => setFiltroArmadilha(e.target.value)}
              >
                <option value="">Todas as Armadilhas</option>
                {armadilhasUnicas.map((a) => (
                  <option key={a} value={a}>Armadilha #{a}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* CONTEÚDO PRINCIPAL */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <RefreshCw className="animate-spin text-amber-500" size={40} />
          <p className="text-sm font-bold uppercase tracking-widest">Sincronizando Dados...</p>
        </div>
      ) : viewMode === "resumo" ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden w-full">
          {/* TABELA RESUMO DESKTOP */}
          <div className="hidden md:block overflow-x-auto w-full">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-900 border-b border-slate-800">
                <tr className="text-[10px] uppercase font-black text-slate-400 tracking-widest whitespace-nowrap">
                  <th className="px-6 py-4">Data da Inspeção</th>
                  <th className="px-6 py-4">Inspetor</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-amber-400">Total Capturado (Filtro)</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-amber-400">Detalhamento de Pragas</th>
                  <th className="px-6 py-4 border-l border-slate-800">Observações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtrados.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest">
                      Nenhum registro encontrado.
                    </td>
                  </tr>
                ) : (
                  filtrados.map((item) => {
                    const totalDia = item.registros?.reduce((acc, r) => acc + r.quantidade, 0) || 0;
                    const resumoPragas: Record<string, number> = {};

                    item.registros?.forEach((r) => {
                      if (r.quantidade > 0) {
                        resumoPragas[r.tipoPraga] = (resumoPragas[r.tipoPraga] || 0) + r.quantidade;
                      }
                    });

                    return (
                      <tr key={item.id} className="hover:bg-amber-50/50 transition-colors whitespace-nowrap">
                        <td className="px-6 py-4">
                          <span className="font-black text-slate-800 text-xs uppercase">
                            {new Date(item.dtReferencia).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-500 uppercase">
                            <User size={12} className="text-slate-400" />
                            {getUsername(item.usuarioId)}
                          </div>
                        </td>
                        <td className="px-6 py-4 border-l border-slate-100">
                          <div className="flex items-center gap-2">
                            <Crosshair size={16} className={totalDia > 0 ? "text-amber-500" : "text-slate-300"} />
                            <span className={`font-black text-sm ${totalDia > 0 ? "text-amber-600" : "text-slate-400"}`}>
                              {totalDia} ocorrências
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 border-l border-slate-100">
                          <div className="flex flex-wrap gap-1.5 max-w-75">
                            {Object.keys(resumoPragas).length === 0 ? (
                              <span className="text-emerald-500 font-bold flex items-center gap-1 text-[10px] uppercase">
                                <ShieldAlert size={14} /> Nenhuma praga
                              </span>
                            ) : (
                              Object.entries(resumoPragas).map(([praga, qtd]) => (
                                <span key={praga} className={`px-2 py-0.5 text-[9px] font-black border rounded flex items-center gap-1.5 uppercase tracking-wider ${getBadgeColor(praga)}`}>
                                  {praga.replace("_", " ")}
                                  <span className="bg-white/60 text-slate-800 px-1.5 rounded ml-0.5">
                                    {qtd}
                                  </span>
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 border-l border-slate-100 text-slate-500 max-w-50 truncate italic text-[11px] font-medium" title={item.observacoesGerais}>
                          {item.observacoesGerais ? (
                            <div className="flex items-center gap-1.5">
                              <FileText size={14} className="text-slate-400 shrink-0" />
                              <span className="truncate">{item.observacoesGerais}</span>
                            </div>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* CARDS RESUMO MOBILE */}
          <div className="md:hidden grid grid-cols-1 gap-4 p-4 bg-slate-50">
            {filtrados.length === 0 ? (
               <div className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest">
                  Nenhum registro encontrado.
               </div>
            ) : (
               filtrados.map((item) => {
                  const totalDia = item.registros?.reduce((acc, r) => acc + r.quantidade, 0) || 0;
                  const resumoPragas: Record<string, number> = {};
                  item.registros?.forEach((r) => {
                    if (r.quantidade > 0) {
                      resumoPragas[r.tipoPraga] = (resumoPragas[r.tipoPraga] || 0) + r.quantidade;
                    }
                  });

                  return (
                    <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
                       <div className="flex justify-between items-start border-b border-slate-50 pb-3">
                          <div className="flex items-center gap-2">
                             <div className="p-2 bg-amber-100 text-amber-600 rounded-lg">
                                <Bug size={20} />
                             </div>
                             <div>
                                <span className="font-black text-slate-800 text-base uppercase leading-none block">
                                   {new Date(item.dtReferencia).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                                </span>
                                <span className="text-[9px] font-bold text-slate-400 uppercase mt-1 flex items-center gap-1">
                                   <User size={10} /> {getUsername(item.usuarioId)}
                                </span>
                             </div>
                          </div>
                       </div>

                       <div className="bg-slate-50/50 p-3 rounded-lg border border-slate-100 flex items-center justify-between">
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                             Total Capturado
                          </span>
                          <span className={`font-black text-lg ${totalDia > 0 ? "text-amber-600" : "text-slate-400"}`}>
                             {totalDia} un.
                          </span>
                       </div>

                       <div>
                          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2">Detalhamento de Pragas</p>
                          <div className="flex flex-wrap gap-1.5">
                            {Object.keys(resumoPragas).length === 0 ? (
                              <span className="text-emerald-500 font-bold flex items-center gap-1 text-[10px] uppercase">
                                <ShieldAlert size={14} /> Nenhuma praga
                              </span>
                            ) : (
                              Object.entries(resumoPragas).map(([praga, qtd]) => (
                                <span key={praga} className={`px-2 py-1 text-[9px] font-black border rounded flex items-center gap-1.5 uppercase tracking-wider ${getBadgeColor(praga)}`}>
                                  {praga.replace("_", " ")}
                                  <span className="bg-white/60 text-slate-800 px-1.5 rounded">
                                    {qtd}
                                  </span>
                                </span>
                              ))
                            )}
                          </div>
                       </div>

                       {item.observacoesGerais && (
                          <div className="pt-2 border-t border-slate-50">
                             <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Observações</p>
                             <p className="font-medium text-slate-600 text-[11px] italic leading-tight">{item.observacoesGerais}</p>
                          </div>
                       )}
                    </div>
                  )
               })
            )}
          </div>
        </div>

      ) : viewMode === "detalhado" ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden w-full">
          {/* TABELA DETALHADA DESKTOP */}
          <div className="hidden md:block overflow-x-auto w-full">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-900 border-b border-amber-900">
                <tr className="text-[10px] uppercase font-black text-slate-400 tracking-widest whitespace-nowrap">
                  <th className="px-6 py-4">Data</th>
                  <th className="px-6 py-4 border-l border-slate-800">Setor / Área</th>
                  <th className="px-6 py-4">Nº Armadilha</th>
                  <th className="px-6 py-4 border-l border-slate-800 text-amber-400">Praga Identificada</th>
                  <th className="px-6 py-4 text-amber-400">Quantidade</th>
                  <th className="px-6 py-4 border-l border-slate-800">Inspetor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {registrosDetalhados.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest">
                      Nenhum detalhe de captura encontrado.
                    </td>
                  </tr>
                ) : (
                  registrosDetalhados.map((reg, index) => (
                    <tr key={`${reg.inspecaoId}-${index}`} className="hover:bg-amber-50/50 transition-colors whitespace-nowrap">
                      <td className="px-6 py-4">
                        <span className="font-black text-slate-800 text-xs uppercase">
                          {new Date(reg.dtReferencia).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                        </span>
                      </td>
                      <td className="px-6 py-4 border-l border-slate-100">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase">
                          <MapPin size={14} className="text-amber-500" /> {reg.area}
                        </div>
                      </td>
                      <td className="px-6 py-4 font-mono text-slate-600 text-xs font-bold">
                        Armadilha #{reg.numeroArmadilha}
                      </td>
                      <td className="px-6 py-4 border-l border-slate-100">
                        <span className={`px-2 py-1 text-[10px] font-black border rounded uppercase tracking-wider ${getBadgeColor(reg.tipoPraga)}`}>
                          {reg.tipoPraga.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-black text-sm">
                        {reg.quantidade >= 3 ? (
                          <span className="text-rose-600 bg-rose-50 px-2 py-1 rounded border border-rose-100 flex items-center gap-1.5 w-fit">
                            {reg.quantidade} <span className="text-[9px] uppercase tracking-widest">(Alta Inci.)</span>
                          </span>
                        ) : (
                          <span className="text-slate-700 ml-2">
                            {reg.quantidade}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 border-l border-slate-100">
                        <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-500 uppercase">
                          <User size={12} className="text-slate-400" />
                          {getUsername(reg.usuarioId)}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* CARDS DETALHADOS MOBILE */}
          <div className="md:hidden grid grid-cols-1 gap-4 p-4 bg-slate-50">
            {registrosDetalhados.length === 0 ? (
               <div className="text-center py-10 text-slate-400 text-sm font-bold uppercase tracking-widest">
                  Nenhum detalhe de captura encontrado.
               </div>
            ) : (
                registrosDetalhados.map((reg, index) => (
                  <div key={`${reg.inspecaoId}-${index}`} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                     
                     <div className="flex justify-between items-start border-b border-slate-50 pb-3">
                        <div>
                           <span className={`px-2 py-1 text-[9px] font-black border rounded uppercase tracking-wider ${getBadgeColor(reg.tipoPraga)}`}>
                              {reg.tipoPraga.replace("_", " ")}
                           </span>
                           <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 uppercase mt-2">
                              <MapPin size={10} className="text-amber-500" /> {reg.area}
                           </div>
                        </div>
                        <div className="text-right">
                           <span className="block font-black text-lg leading-none">
                              {reg.quantidade >= 3 ? (
                                <span className="text-rose-600">{reg.quantidade} un.</span>
                              ) : (
                                <span className="text-slate-700">{reg.quantidade} un.</span>
                              )}
                           </span>
                           {reg.quantidade >= 3 && (
                              <span className="text-[8px] font-black text-rose-500 uppercase tracking-widest mt-1 block">Alta Incidência</span>
                           )}
                        </div>
                     </div>

                     <div className="flex justify-between items-center pt-1">
                        <div>
                           <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Armadilha</p>
                           <p className="font-mono font-bold text-slate-700 text-xs">#{reg.numeroArmadilha}</p>
                        </div>
                        <div className="text-right">
                           <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Data / Inspetor</p>
                           <p className="font-bold text-slate-600 text-[10px] uppercase flex items-center justify-end gap-1 mt-0.5">
                              {new Date(reg.dtReferencia).toLocaleDateString("pt-BR", { timeZone: "UTC" })} • {getUsername(reg.usuarioId)}
                           </p>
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
            <div className="p-3 bg-amber-50 rounded-xl">
              <Bug className="text-amber-600" size={24} />
            </div>
            <div className="w-full md:w-auto">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                Métrica de Análise
              </label>
              <select
                className="w-full md:w-64 bg-slate-50 border-none outline-none text-slate-800 font-bold rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-amber-500 cursor-pointer"
                value={tipoGraficoBarra}
                onChange={(e) => setTipoGraficoBarra(e.target.value as "praga" | "area")}
              >
                <option value="praga">Pragas mais Frequentes</option>
                <option value="area">Áreas com maior Infestação</option>
              </select>
            </div>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100">
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 text-center">Evolução de Ocorrências</p>
              <ResponsiveContainer width="100%" height="90%">
                <LineChart data={chartEvolucao}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="data" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} axisLine={false} tickLine={false} domain={["auto", "auto"]} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }} />
                  <Line type="monotone" name="Total Capturado (Dia)" dataKey="Pragas Encontradas" stroke="#d97706" strokeWidth={4} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-100">
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 text-center">
                 Distribuição de Infestação ({tipoGraficoBarra})
               </p>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={chartBarras} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                  <XAxis type="number" hide />
                  <YAxis dataKey="nome" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#475569', fontWeight: 'bold' }} width={110} />
                  <Tooltip cursor={{ fill: '#fef3c7' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Bar name="Qtd Registrada" dataKey="quantidade" fill="#f59e0b" radius={[0, 6, 6, 0]} maxBarSize={32} />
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
                <div className="p-2 bg-amber-100 text-amber-600 rounded-lg">
                  <History size={20} />
                </div>
                Histórico de Laudos (Pragas)
              </h2>
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto bg-slate-50/50">
              <HistoricoRelatorios modulo="PEST_CONTROL" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
