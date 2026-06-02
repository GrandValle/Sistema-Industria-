"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Sparkles, Bug, Activity, ShieldCheck, ArrowRight, 
  TrendingUp, CheckCircle2, ShieldAlert, RefreshCw
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, Legend, PieChart, Pie, Cell,
} from "recharts";
import { api } from "@/services/api";

export default function GalleryThreePage() {
  const [stats, setStats] = useState({ cleaning: 0, pest: 0 });
  const [timelineData, setTimelineData] = useState<any[]>([]);
  const [distribuicaoChart, setDistribuicaoChart] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState("");

  useEffect(() => {
    getDashboardData();
  }, []);

  async function getDashboardData() {
    try {
      setLoading(true);

      const fetchSeguro = async (rota: string) => {
        try { return await api.get(rota); } catch (e) { return { data: [] }; }
      };

      const [resCleaning, resPest] = await Promise.all([
        fetchSeguro("/cleaning"),
        fetchSeguro("/pest-control"),
      ]);

      const cleaningData = resCleaning.data;
      const pestData = resPest.data;

      setStats({
        cleaning: cleaningData.length,
        pest: pestData.length,
      });

      setDistribuicaoChart([
        { name: "Higienização (CIP)", value: cleaningData.length || 1, color: "#3b82f6" },
        { name: "Controle de Pragas", value: pestData.length || 0, color: "#f59e0b" },
      ].filter(i => i.value > 0));

      const allLogs = [
        ...cleaningData.map((i: any) => ({ ...i, tipo: "cleaning" })),
        ...pestData.map((i: any) => ({ ...i, tipo: "pest" })),
      ];

      const agrupadoPorDia: Record<string, any> = {};
      
      // Cria os últimos 7 dias zerados
      Array.from({ length: 7 }).forEach((_, i) => {
        const dateStr = new Date(Date.now() - i * 86400000).toLocaleDateString("pt-BR", { timeZone: "UTC", day: "2-digit", month: "2-digit" });
        agrupadoPorDia[dateStr] = { data: dateStr, cleaning: 0, pest: 0 };
      });

      allLogs.forEach((item) => {
        const dataBase = item.dtReferencia || item.data || item.createdAt;
        if (!dataBase) return;

        const dataLocal = new Date(dataBase).toLocaleDateString("pt-BR", { timeZone: "UTC", day: "2-digit", month: "2-digit" });

        if (agrupadoPorDia[dataLocal]) {
          agrupadoPorDia[dataLocal][item.tipo] += 1;
        }
      });

      const timelineArray = Object.values(agrupadoPorDia)
        .sort((a, b) => {
          const [diaA, mesA] = a.data.split("/");
          const [diaB, mesB] = b.data.split("/");
          return new Date(2026, Number(mesA) - 1, Number(diaA)).getTime() - new Date(2026, Number(mesB) - 1, Number(diaB)).getTime();
        });

      setTimelineData(timelineArray);
      setLastUpdate(new Date().toLocaleTimeString("pt-BR"));

    } catch (err) {
      console.error("Erro ao carregar estatísticas da Gallery Three", err);
    } finally {
      setLoading(false);
    }
  }

  const menuItems = [
    {
      title: "Higienização (CIP)",
      desc: "Lavagem química de tanques e linhas produtivas",
      icon: <Sparkles size={24} />,
      color: "bg-blue-500",
      textHover: "group-hover:text-blue-600",
      href: "/dashboard/gallery-three/cleaning",
      count: stats.cleaning,
    },
    {
      title: "Controle de Pragas",
      desc: "Monitoramento de armadilhas e infestações",
      icon: <Bug size={24} />,
      color: "bg-amber-500",
      textHover: "group-hover:text-amber-600",
      href: "/dashboard/gallery-three/pest-control",
      count: stats.pest,
    },
  ];

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-[80vh]">
        <ShieldCheck className="w-12 h-12 text-blue-500 animate-pulse mb-4" />
        <p className="text-slate-600 font-bold tracking-widest uppercase text-sm animate-pulse">Carregando Inspeções...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      
      {/* Cabeçalho Premium */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-linear-to-r from-white to-blue-50/30 p-6 rounded-2xl shadow-sm border border-slate-200/60">
        <div>
          <h1 className="text-2xl font-black text-slate-800 flex items-center gap-2">
            <ShieldCheck className="text-blue-500" /> Sanitização & Instalações
          </h1>
          <p className="text-slate-500 text-sm mt-1">Gestão integrada de limpeza CIP e controle de vetores.</p>
        </div>
        <div className="flex items-center gap-4">
          {lastUpdate && <span className="text-xs font-bold text-slate-400 bg-white border border-slate-200 px-3 py-1.5 rounded-lg shadow-sm">Sync: {lastUpdate}</span>}
          <button onClick={getDashboardData} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-all shadow-md hover:shadow-lg active:scale-95">
            <RefreshCw className="w-4 h-4" /> Atualizar
          </button>
        </div>
      </div>

      {/* ÁREA DOS GRÁFICOS GLOBAIS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Gráfico de Área */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm lg:col-span-2 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <TrendingUp className="text-blue-500" size={20} />
              <h3 className="text-lg font-bold text-slate-800">Frequência de Intervenções</h3>
            </div>
            <span className="text-[10px] font-bold text-slate-400 uppercase bg-slate-100 px-2 py-1 rounded">Últimos 7 dias</span>
          </div>
          <div className="flex-1 min-h-62.5">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineData} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCleaning" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorPest" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="data" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} dy={10} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <RechartsTooltip contentStyle={{ borderRadius: "12px", border: "none", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Area type="monotone" name="Higienização CIP" dataKey="cleaning" stroke="#3b82f6" fillOpacity={1} fill="url(#colorCleaning)" strokeWidth={3} activeDot={{r:6}} />
                <Area type="monotone" name="Controle Pragas" dataKey="pest" stroke="#f59e0b" fillOpacity={1} fill="url(#colorPest)" strokeWidth={3} activeDot={{r:6}} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gráfico de Pizza */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
          <div className="flex items-center gap-2 mb-2 relative z-10">
            <ShieldAlert className="text-slate-400" size={20} />
            <h3 className="text-lg font-bold text-slate-800">Carga Operacional</h3>
          </div>
          <div className="flex-1 min-h-50 relative flex items-center justify-center mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={distribuicaoChart} innerRadius={65} outerRadius={95} paddingAngle={4} dataKey="value">
                  {distribuicaoChart.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                </Pie>
                <RechartsTooltip contentStyle={{ borderRadius: "12px", border: "none", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-3xl font-black text-slate-800">{stats.cleaning + stats.pest}</span>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Registros</span>
            </div>
          </div>
          <div className="mt-4 flex justify-center gap-4">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-100">
              <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div> CIP
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-100">
              <div className="w-2.5 h-2.5 rounded-full bg-amber-500"></div> Pragas
            </div>
          </div>
        </div>

      </div>

      {/* Cards de Navegação */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Card de Status Integrado */}
        <div className="bg-linear-to-br from-slate-800 to-slate-900 p-6 rounded-2xl shadow-lg border border-slate-700 text-white flex flex-col justify-between h-full relative overflow-hidden group">
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-3 text-indigo-400 font-bold uppercase text-[10px] tracking-widest">
              <Activity size={16} /> Segurança Industrial
            </div>
            <h3 className="text-xl font-bold text-white">Instalações em Dia</h3>
            <p className="text-slate-400 text-xs mt-2 leading-relaxed">
              Protocolos de higienização e monitoramento de pragas estão sincronizados e em execução.
            </p>
          </div>
          <div className="mt-8 border-t border-slate-700/50 pt-4 flex items-center justify-between relative z-10">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-indigo-400" />
              <p className="text-[11px] text-slate-300 font-bold uppercase tracking-wider">Pronto para Auditoria</p>
            </div>
            <div className="w-2.5 h-2.5 rounded-full bg-indigo-400 animate-pulse shadow-[0_0_12px_#818cf8]"></div>
          </div>
          <ShieldCheck className="absolute -right-4 -bottom-4 opacity-5 scale-150 rotate-12 pointer-events-none group-hover:rotate-0 transition-transform duration-500 w-40 h-40" />
        </div>

        {/* Módulos de Acesso */}
        {menuItems.map((item, index) => (
          <Link
            key={index}
            href={item.href}
            className="group bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition-all overflow-hidden relative flex flex-col h-full"
          >
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className={`p-2.5 rounded-xl text-white ${item.color} shadow-md group-hover:scale-110 transition-transform`}>
                {item.icon}
              </div>
              <div className="text-right">
                <span className="text-3xl font-black text-slate-700">{item.count}</span>
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Registros</p>
              </div>
            </div>
            
            <div className="flex-1 relative z-10 mt-2">
              <h3 className={`text-base font-bold text-slate-800 transition-colors ${item.textHover}`}>{item.title}</h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{item.desc}</p>
            </div>
            
            <div className="mt-5 pt-3 border-t border-slate-50 flex items-center text-xs font-bold text-blue-600 relative z-10">
              Acessar Módulo <ArrowRight size={14} className="ml-1.5 group-hover:translate-x-1.5 transition-transform" />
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