"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Wine,
  Apple,
  Droplet,
  Container,
  Database,
  ArrowRight,
  Activity,
  TrendingUp,
  CheckCircle2,
  Microscope,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { api } from "@/services/api";

export default function GalleryOnePage() {
  const [stats, setStats] = useState({
    vinhos: 0,
    frutas: 0,
    extracao: 0,
    envase: 0,
    tambores: 0,
    tamboresBaixados: 0,
  });

  const [timelineData, setTimelineData] = useState<any[]>([]);
  const [tamborChart, setTamborChart] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState("");

  useEffect(() => {
    getDashboardData();
  }, []);

  async function getDashboardData() {
    try {
      setLoading(true);

      // Função anti-crash: isola falhas individuais de rotas
      const fetchSeguro = async (rota: string) => {
        try {
          return await api.get(rota);
        } catch (e) {
          return { data: [] };
        }
      };

      const [v, f, e, b, tDisp, tBaix] = await Promise.all([
        fetchSeguro("/lab-wine"),
        fetchSeguro("/lab-frutas"),
        fetchSeguro("/lab-extractions"),
        fetchSeguro("/lab-bottling"),
        fetchSeguro("/tambores/disponiveis"),
        fetchSeguro("/tambores/baixados"),
      ]);

      const totalTambores = tDisp.data.length + tBaix.data.length;

      setStats({
        vinhos: v.data.length,
        frutas: f.data.length,
        extracao: e.data.length,
        envase: b.data.length,
        tambores: totalTambores,
        tamboresBaixados: tBaix.data.length,
      });

      setTamborChart(
        [
          {
            name: "Disponível",
            value: tDisp.data.length || 1,
            color: "#10b981",
          },
          {
            name: "Em Uso/Baixado",
            value: tBaix.data.length || 0,
            color: "#64748b",
          },
        ].filter((i) => i.value > 0),
      );

      const allAnalyses = [
        ...v.data.map((i: any) => ({ ...i, tipo: "vinhos" })),
        ...f.data.map((i: any) => ({ ...i, tipo: "frutas" })),
        ...e.data.map((i: any) => ({ ...i, tipo: "extracao" })),
        ...b.data.map((i: any) => ({ ...i, tipo: "envase" })),
      ];

      const agrupadoPorDia: Record<string, any> = {};

      // Cria o esqueleto dos últimos 7 dias zerados para manter o gráfico contínuo
      Array.from({ length: 7 }).forEach((_, i) => {
        const dateStr = new Date(Date.now() - i * 86400000).toLocaleDateString(
          "pt-BR",
          { timeZone: "UTC", day: "2-digit", month: "2-digit" },
        );
        agrupadoPorDia[dateStr] = {
          data: dateStr,
          vinhos: 0,
          frutas: 0,
          extracao: 0,
          envase: 0,
        };
      });

      allAnalyses.forEach((item) => {
        const dataBase = item.dtReferencia || item.data || item.createdAt;
        if (!dataBase) return;

        const dataLocal = new Date(dataBase).toLocaleDateString("pt-BR", {
          timeZone: "UTC",
          day: "2-digit",
          month: "2-digit",
        });

        if (agrupadoPorDia[dataLocal]) {
          agrupadoPorDia[dataLocal][item.tipo] += 1;
        }
      });

      const timelineArray = Object.values(agrupadoPorDia).sort((a, b) => {
        const [diaA, mesA] = a.data.split("/");
        const [diaB, mesB] = b.data.split("/");
        return (
          new Date(2026, Number(mesA) - 1, Number(diaA)).getTime() -
          new Date(2026, Number(mesB) - 1, Number(diaB)).getTime()
        );
      });

      setTimelineData(timelineArray);
      setLastUpdate(new Date().toLocaleTimeString("pt-BR"));
    } catch (err) {
      console.error("Erro ao carregar estatísticas da Gallery One", err);
    } finally {
      setLoading(false);
    }
  }

  const menuItems = [
    {
      title: "Lab de Vinhos",
      desc: "Análises químicas de vinhos e tanques",
      icon: <Wine size={24} />,
      color: "bg-purple-500",
      textHover: "group-hover:text-purple-600",
      href: "/dashboard/gallery-one/lab-wine",
      count: stats.vinhos,
    },
    {
      title: "Lab de Frutas",
      desc: "Controle de Brix e acidez na recepção",
      icon: <Apple size={24} />,
      color: "bg-emerald-500",
      textHover: "group-hover:text-emerald-600",
      href: "/dashboard/gallery-one/lab-frutas",
      count: stats.frutas,
    },
    {
      title: "Lab de Extração",
      desc: "Rendimento e controle de sucos/mostos",
      icon: <Droplet size={24} />,
      color: "bg-blue-500",
      textHover: "group-hover:text-blue-600",
      href: "/dashboard/gallery-one/lab-extraction",
      count: stats.extracao,
    },
    {
      title: "Lab de Envase",
      desc: "Análises finais pré-engarrafamento",
      icon: <Container size={24} />,
      color: "bg-amber-500",
      textHover: "group-hover:text-amber-600",
      href: "/dashboard/gallery-one/lab-bottling",
      count: stats.envase,
    },
    {
      title: "Estoque Tambores",
      desc: "Rastreabilidade e status de tambores",
      icon: <Database size={24} />,
      color: "bg-slate-600",
      textHover: "group-hover:text-slate-700",
      href: "/dashboard/gallery-one/tambor-estoque",
      count: stats.tambores,
    },
  ];

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-[80vh]">
        <Microscope className="w-12 h-12 text-indigo-600 animate-pulse mb-4" />
        <p className="text-slate-600 font-bold tracking-widest uppercase text-sm animate-pulse">
          Carregando Hub de Qualidade...
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* Cabeçalho Premium */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-linear-to-r from-white to-indigo-50/40 p-6 rounded-2xl shadow-sm border border-slate-200/60">
        <div>
          <h1 className="text-2xl font-black text-slate-800 flex items-center gap-2">
            <Microscope className="text-indigo-600" /> Hub de Qualidade
            (Laboratórios)
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Visão global dos laboratórios analíticos e rastreabilidade de
            insumos.
          </p>
        </div>
        <div className="flex items-center gap-4">
          {lastUpdate && (
            <span className="text-xs font-bold text-slate-400 bg-white border border-slate-200 px-3 py-1.5 rounded-lg shadow-sm">
              Sync: {lastUpdate}
            </span>
          )}
          <button
            onClick={getDashboardData}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 transition-all shadow-md hover:shadow-lg active:scale-95"
          >
            <RefreshCw className="w-4 h-4" /> Atualizar
          </button>
        </div>
      </div>

      {/* ÁREA DOS GRÁFICOS GLOBAIS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfico 1: Ritmo do Laboratório */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm lg:col-span-2 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <TrendingUp className="text-indigo-500" size={20} />
              <h3 className="text-lg font-bold text-slate-800">
                Carga Analítica (Últimos 7 dias)
              </h3>
            </div>
            <span className="text-[10px] font-bold text-slate-400 uppercase bg-slate-100 px-2 py-1 rounded">
              Laudos Aprovados
            </span>
          </div>
          <div className="flex-1 min-h-62.5">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={timelineData}
                margin={{ top: 5, right: 0, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorFrutas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorVinhos" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient
                    id="colorExtracao"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorEnvase" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="data"
                  tick={{ fontSize: 10, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                  dy={10}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <RechartsTooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "none",
                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }}
                />
                <Area
                  type="monotone"
                  name="Frutas"
                  dataKey="frutas"
                  stroke="#10b981"
                  fillOpacity={1}
                  fill="url(#colorFrutas)"
                  strokeWidth={2}
                  activeDot={{ r: 5 }}
                />
                <Area
                  type="monotone"
                  name="Vinhos"
                  dataKey="vinhos"
                  stroke="#a855f7"
                  fillOpacity={1}
                  fill="url(#colorVinhos)"
                  strokeWidth={2}
                  activeDot={{ r: 5 }}
                />
                <Area
                  type="monotone"
                  name="Extração"
                  dataKey="extracao"
                  stroke="#3b82f6"
                  fillOpacity={1}
                  fill="url(#colorExtracao)"
                  strokeWidth={2}
                  activeDot={{ r: 5 }}
                />
                <Area
                  type="monotone"
                  name="Envase"
                  dataKey="envase"
                  stroke="#f59e0b"
                  fillOpacity={1}
                  fill="url(#colorEnvase)"
                  strokeWidth={2}
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gráfico 2: Resumo de Tambores */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
          <div className="flex items-center gap-2 mb-2 relative z-10">
            <Database className="text-slate-600" size={20} />
            <h3 className="text-lg font-bold text-slate-800">
              Inventário de Tambores
            </h3>
          </div>
          <div className="flex-1 min-h-50 relative flex items-center justify-center mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={tamborChart}
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {tamborChart.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "none",
                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-3xl font-black text-slate-800">
                {stats.tambores}
              </span>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                Total
              </span>
            </div>
          </div>
          <div className="mt-4 flex justify-center gap-4">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-100">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>{" "}
              Disponível
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-100">
              <div className="w-2.5 h-2.5 rounded-full bg-slate-500"></div> Em
              Uso/Baixado
            </div>
          </div>
        </div>
      </div>

      {/* Grid Responsivo de Cards de Navegação */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Card de Status Geral */}
        <div className="lg:col-span-1 bg-linear-to-br from-slate-800 to-slate-900 p-6 rounded-2xl shadow-lg border border-slate-700 text-white flex flex-col justify-between h-full relative overflow-hidden group">
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-3 text-indigo-400 font-bold uppercase text-[10px] tracking-widest">
              <ShieldCheck size={16} /> Status Integrado
            </div>
            <h3 className="text-xl font-bold text-white">
              Laboratórios Online
            </h3>
            <p className="text-slate-400 text-xs mt-2 leading-relaxed">
              Todos os{" "}
              {stats.vinhos + stats.frutas + stats.extracao + stats.envase}{" "}
              registros analíticos das galerias estão operando e sincronizados
              em tempo real.
            </p>
          </div>
          <div className="mt-8 border-t border-slate-700/50 pt-4 flex items-center justify-between relative z-10">
            <p className="text-[11px] text-slate-300 font-bold uppercase tracking-wider">
              Banco de Dados Ativo
            </p>
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_12px_#34d399]"></div>
          </div>
          <Activity className="absolute -right-4 -bottom-4 opacity-5 scale-150 rotate-12 pointer-events-none group-hover:rotate-0 transition-transform duration-500 w-40 h-40" />
        </div>

        {/* Módulos de Acesso */}
        {menuItems.map((item, index) => (
          <Link
            key={index}
            href={item.href}
            className="group relative bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-indigo-300 transition-all overflow-hidden flex flex-col h-full"
          >
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div
                className={`p-2.5 rounded-xl text-white ${item.color} shadow-md group-hover:scale-110 transition-transform`}
              >
                {item.icon}
              </div>
              <div className="text-right">
                <span className="text-3xl font-black text-slate-700">
                  {item.count}
                </span>
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                  Laudos
                </p>
              </div>
            </div>

            <div className="flex-1 relative z-10 mt-2">
              <h3
                className={`text-base font-bold text-slate-800 transition-colors ${item.textHover}`}
              >
                {item.title}
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                {item.desc}
              </p>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-50 flex items-center text-xs font-bold text-indigo-600 relative z-10">
              Acessar Módulo{" "}
              <ArrowRight
                size={14}
                className="ml-1.5 group-hover:translate-x-1.5 transition-transform"
              />
            </div>

            {/* Ícone de fundo transparente */}
            <div className="absolute -right-4 -bottom-4 opacity-[0.03] scale-[2.5] rotate-12 pointer-events-none group-hover:rotate-0 transition-transform duration-500">
              {item.icon}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
