"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Droplets,
  Activity,
  Settings2,
  ShieldCheck,
  ArrowRight,
  TrendingUp,
  CheckCircle2,
  RefreshCw,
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

export default function GalleryTwoPage() {
  const [stats, setStats] = useState({ eta: 0, qualidade: 0 });
  const [timelineData, setTimelineData] = useState<any[]>([]);
  const [distribuicaoChart, setDistribuicaoChart] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    getDashboardData();
  }, []);

  async function getDashboardData() {
    try {
      setLoading(true);

      const fetchSeguro = async (rota: string) => {
        try {
          const res = await api.get(rota);
          return res.data || [];
        } catch (e) {
          console.warn(`Aviso: Falha ao carregar ${rota}`);
          return [];
        }
      };

      const [etaData, wqData] = await Promise.all([
        fetchSeguro("/eta-routine"),
        fetchSeguro("/water-quality"),
      ]);

      setStats({
        eta: etaData.length,
        qualidade: wqData.length,
      });

      setDistribuicaoChart(
        [
          {
            name: "Rotina ETA (Tratamento)",
            value: etaData.length || 1,
            color: "#06b6d4",
          },
          {
            name: "Qualidade (Laudos)",
            value: wqData.length || 0,
            color: "#1ec940",
          },
        ].filter((i) => i.value > 0),
      );

      const allAnalyses = [
        ...etaData.map((i: any) => ({ ...i, tipo: "eta" })),
        ...wqData.map((i: any) => ({ ...i, tipo: "qualidade" })),
      ];

      const agrupadoPorDia: Record<string, any> = {};

      Array.from({ length: 7 }).forEach((_, i) => {
        const dateStr = new Date(Date.now() - i * 86400000).toLocaleDateString(
          "pt-BR",
          { timeZone: "UTC", day: "2-digit", month: "2-digit" },
        );
        agrupadoPorDia[dateStr] = { data: dateStr, eta: 0, qualidade: 0 };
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
      console.error("Erro ao carregar estatísticas da Gallery Two", err);
    } finally {
      setLoading(false);
    }
  }

  const menuItems = [
    {
      title: "Rotina ETA",
      desc: "Controle de dosagem e tratamento físico-químico da água bruta",
      icon: <Settings2 size={24} />,
      color: "bg-cyan-500",
      textHover: "group-hover:text-cyan-600",
      href: "/dashboard/gallery-two/eta-routine",
      count: stats.eta,
    },
    {
      title: "Qualidade da Água",
      desc: "Laudos de potabilidade, cloro e turbidez por pontos de coleta",
      icon: <Droplets size={24} />,
      color: "bg-green-500",
      textHover: "group-hover:text-green-600",
      href: "/dashboard/gallery-two/water-quality",
      count: stats.qualidade,
    },
  ];

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-[80vh]">
        <Droplets className="w-12 h-12 text-cyan-500 animate-bounce mb-4" />
        <p className="text-slate-600 font-bold tracking-widest uppercase text-sm animate-pulse">
          Carregando Central Hídrica...
        </p>
      </div>
    );
  }

 

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* Cabeçalho Premium - Atualizado o bg-linear-to-r */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-linear-to-r from-white to-cyan-50/30 p-6 rounded-2xl shadow-sm border border-slate-200/60">
        <div>
          <h1 className="text-2xl font-black text-slate-800 flex items-center gap-2">
            <Droplets className="text-cyan-500" /> Central Hídrica
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Gestão integrada da Estação de Tratamento de Água (ETA) e
            Potabilidade.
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
            className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white font-bold rounded-lg hover:bg-cyan-700 transition-all shadow-md hover:shadow-lg active:scale-95"
          >
            <RefreshCw className="w-4 h-4" /> Atualizar
          </button>

        </div>
      </div>

      {/* ÁREA DOS GRÁFICOS GLOBAIS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfico de Linha do Tempo - Atualizado o min-h */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm lg:col-span-2 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <TrendingUp className="text-cyan-500" size={20} />
              <h3 className="text-lg font-bold text-slate-800">
                Volume Analítico
              </h3>
            </div>
            <span className="text-[10px] font-bold text-slate-400 uppercase bg-slate-100 px-2 py-1 rounded">
              Últimos 7 dias
            </span>
          </div>
          <div className="flex-1 min-h-62.5">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={timelineData}
                margin={{ top: 5, right: 0, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorEta" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient
                    id="colorQualidade"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#1ec940" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#1ec940" stopOpacity={0} />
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
                  tick={{ fontSize: 10, fill: "#1ec940" }}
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
                  name="Rotina ETA"
                  dataKey="eta"
                  stroke="#06b6d4"
                  fillOpacity={1}
                  fill="url(#colorEta)"
                  strokeWidth={3}
                  activeDot={{ r: 6 }}
                />
                <Area
                  type="monotone"
                  name="Laudos Qualidade"
                  dataKey="qualidade"
                  stroke="#1ec940"
                  fillOpacity={1}
                  fill="url(#colorQualidade)"
                  strokeWidth={3}
                  activeDot={{ r: 6 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gráfico de Pizza - Atualizado o min-h */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
          <div className="flex items-center gap-2 mb-2 relative z-10">
            <ShieldCheck className="text-slate-400" size={20} />
            <h3 className="text-lg font-bold text-slate-800">
              Registros Hídricos
            </h3>
          </div>
          <div className="flex-1 min-h-50 relative flex items-center justify-center mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distribuicaoChart}
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {distribuicaoChart.map((entry, index) => (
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
                {stats.eta + stats.qualidade}
              </span>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                Total
              </span>
            </div>
          </div>
          <div className="mt-4 flex justify-center gap-4">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-100">
              <div className="w-2.5 h-2.5 rounded-full bg-cyan-500"></div>{" "}
              Tratamento
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-100">
              <div className="w-2.5 h-2.5 rounded-full bg-green-500"></div>{" "}
              Potabilidade
            </div>
          </div>
        </div>
      </div>

      {/* Cards de Navegação */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Card de Status Integrado - Atualizado bg-linear-to-br */}
        <div className="lg:col-span-1 bg-linear-to-br from-slate-800 to-slate-900 p-6 rounded-2xl shadow-lg border border-slate-700 text-white flex flex-col justify-between h-full relative overflow-hidden group">
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-3 text-cyan-400 font-bold uppercase text-[10px] tracking-widest">
              <Activity size={16} /> Segurança Hídrica
            </div>
            <h3 className="text-xl font-bold text-white">
              Monitoramento Ativo
            </h3>
            <p className="text-slate-400 text-xs mt-2 leading-relaxed">
              Estação de tratamento operando com registros sincronizados em
              tempo real com o laboratório.
            </p>
          </div>
          <div className="mt-8 border-t border-slate-700/50 pt-4 flex items-center justify-between relative z-10">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-cyan-400" />
              <p className="text-[11px] text-slate-300 font-bold uppercase tracking-wider">
                Balanço em conformidade
              </p>
            </div>
            <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_12px_#22d3ee]"></div>
          </div>
          <Droplets className="absolute -right-4 -bottom-4 opacity-5 scale-150 rotate-12 pointer-events-none group-hover:rotate-0 transition-transform duration-500 w-40 h-40" />
        </div>

        {/* Módulos de Acesso */}
        {menuItems.map((item, index) => (
          <Link
            key={index}
            href={item.href}
            className="group bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-cyan-300 transition-all overflow-hidden relative flex flex-col h-full"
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
                  Registros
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

            <div className="mt-5 pt-3 border-t border-slate-50 flex items-center text-xs font-bold text-cyan-600 relative z-10">
              Acessar Controle{" "}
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
