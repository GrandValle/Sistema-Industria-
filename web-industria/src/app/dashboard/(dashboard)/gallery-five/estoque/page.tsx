"use client";

import React, { useState, useEffect } from "react";
import {
  Search,
  Database,
  RefreshCw,
  DollarSign,
  Package,
  Map,
  TrendingUp,
  Calculator,
  LayoutGrid,
  ClipboardList,
  AlertCircle,
  FileText,
  FileSpreadsheet,
  History,
} from "lucide-react";
import { api } from "@/services/api";
import HistoricoRelatorios from "@/components/HistoricoRelatorios";

interface EstoqueItem {
  LOCALESTOQUE: string;
  GRUPO: string;
  PRODUTO: string;
  UNIDADE: string;
  SALDOATUAL: number;
  SALDO_FINANCEIRO: number;
}

export default function EstoqueGeralPage() {
  const [itens, setItens] = useState<EstoqueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const [busca, setBusca] = useState("");
  const [filtroGrupo, setFiltroGrupo] = useState("TODOS");
  const [filtroLocal, setFiltroLocal] = useState("TODOS");

  const carregarEstoque = async () => {
    try {
      setLoading(true);
      const res = await api.get("/inventory");
      const dadosTratados = res.data.map((item: any) => ({
        ...item,
        SALDOATUAL: Number(item.SALDOATUAL) || 0,

        SALDO_FINANCEIRO: Number(item.SALDO_FINANCEIRO) || 0,
      }));
      setItens(dadosTratados);
    } catch (err) {
      console.error("Erro RM:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarEstoque();
  }, []);

  const gruposDisponiveis = Array.from(new Set(itens.map((i) => i.GRUPO)))
    .filter(Boolean)
    .sort();
  const locaisDisponiveis = Array.from(
    new Set(itens.map((i) => i.LOCALESTOQUE)),
  )
    .filter(Boolean)
    .sort();

  const itensFiltrados = itens.filter((item) => {
    const matchBusca = item.PRODUTO.toLowerCase().includes(busca.toLowerCase());
    const matchGrupo = filtroGrupo === "TODOS" || item.GRUPO === filtroGrupo;
    const matchLocal =
      filtroLocal === "TODOS" || item.LOCALESTOQUE === filtroLocal;
    return matchBusca && matchGrupo && matchLocal;
  });

  const totalFin = itensFiltrados.reduce(
    (acc, curr) => acc + curr.SALDO_FINANCEIRO,
    0,
  );
  const totalFis = itensFiltrados.reduce(
    (acc, curr) => acc + curr.SALDOATUAL,
    0,
  );
  const ticketMedio = itensFiltrados.length > 0 ? totalFin / totalFis : 0;

  const formatarValor = (valor: number) => {
    const [inteiro, decimal] = valor.toString().split(".");

    const decimalCortado = decimal
      ? decimal.substring(0, 2).padEnd(2, "0")
      : "00";

    const inteiroFormatado = Number(inteiro).toLocaleString("pt-BR");
    return `${inteiroFormatado},${decimalCortado}`;
  };


  return (
    <div className="space-y-6 max-w-400 mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg text-white">
              <Database size={24} />
            </div>
            ESTOQUE <span className="text-blue-600">RM</span>
          </h1>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-1">
            Sincronizado com SQL Server
          </p>
        </div>

      </div>

      {showHistory && (
        <div className="animate-in fade-in slide-in-from-top-4 duration-300">
          <HistoricoRelatorios modulo="ESTOQUE_RM" />
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <KpiCard
          title="Total Financeiro"
          value={`R$ ${formatarValor(totalFin)}`}
          icon={<TrendingUp className="text-emerald-500" />}
        />
        <KpiCard
          title="Saldo Físico"
          value={totalFis.toLocaleString("pt-BR")}
          icon={<Package className="text-blue-500" />}
        />
        <KpiCard
          title="Ticket Médio"
          value={`R$ ${formatarValor(ticketMedio)}`}
          icon={<Calculator className="text-amber-500" />}
        />
        {/* ... Outros cards mantidos ... */}
      </div>

      {/* FILTROS */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="lg:col-span-2 relative">
          <Search
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            size={18}
          />
          <input
            type="text"
            placeholder="Buscar produto..."
            className="w-full pl-12 pr-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-700 font-bold text-sm"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>
        <select
          className="bg-slate-50 border-none rounded-xl px-4 py-3 font-black text-xs text-slate-600 uppercase"
          value={filtroLocal}
          onChange={(e) => setFiltroLocal(e.target.value)}
        >
          <option value="TODOS">Locais</option>
          {locaisDisponiveis.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
        <select
          className="bg-slate-50 border-none rounded-xl px-4 py-3 font-black text-xs text-slate-600 uppercase"
          value={filtroGrupo}
          onChange={(e) => setFiltroGrupo(e.target.value)}
        >
          <option value="TODOS">Grupos</option>
          {gruposDisponiveis.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </div>

      {/* RESULTADOS */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Tabela Desktop */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-900 border-b border-slate-800">
              <tr className="text-[10px] uppercase font-black text-slate-400 tracking-widest">
                <th className="px-6 py-5">Local</th>
                <th className="px-6 py-5">Categoria</th>
                <th className="px-6 py-5">Produto</th>
                <th className="px-6 py-5 text-right">Físico</th>
                <th className="px-6 py-5 text-right">Financeiro </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {itensFiltrados.map((item, idx) => (
                <tr key={idx} className="hover:bg-blue-50/30 transition-colors">
                  <td className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase">
                    {item.LOCALESTOQUE}
                  </td>
                  <td className="px-6 py-4">
                    <span className="bg-slate-100 text-slate-600 text-[9px] font-black px-2 py-1 rounded border border-slate-200 uppercase">
                      {item.GRUPO}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-bold text-slate-800 text-xs uppercase">
                    {item.PRODUTO}
                  </td>
                  <td className="px-6 py-4 text-right font-black text-blue-500">
                    {Number(item.SALDOATUAL).toLocaleString("pt-BR")} - {item.UNIDADE}
                  </td>
                  <td className="px-6 py-4 text-right font-black text-slate-800 text-xs">
                    R$ {formatarValor(item.SALDO_FINANCEIRO)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Cards Mobile */}
        <div className="md:hidden grid grid-cols-1 gap-4 p-4 bg-slate-50">
          {itensFiltrados.map((item, idx) => (
            <div
              key={idx}
              className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2"
            >
              <div className="flex justify-between items-start">
                <p className="font-bold text-slate-800 text-xs uppercase flex-1">
                  {item.PRODUTO}
                </p>
                <span className="text-[9px] font-black bg-slate-100 px-2 py-1 rounded">
                  {item.GRUPO}
                </span>
              </div>
              <div className="flex justify-between items-end pt-2 border-t border-slate-50">
                <div>
                  <p className="text-[8px] font-bold text-slate-400 uppercase">
                    Físico
                  </p>
                  <p className="font-black text-blue-600 text-[12px] ">
                    {Number(item.SALDOATUAL).toLocaleString("pt-BR")} {item.UNIDADE}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[8px] font-bold text-slate-400 uppercase">
                    Financeiro
                  </p>
                  <p className="font-black text-slate-800 text-[15px]">
                    R$ {formatarValor(item.SALDO_FINANCEIRO)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between h-full">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
          {title}
        </span>
        <div className="p-2 bg-slate-50 rounded-lg">{icon}</div>
      </div>
      <p className="text-lg font-black text-slate-800 truncate">{value}</p>
    </div>
  );
}
