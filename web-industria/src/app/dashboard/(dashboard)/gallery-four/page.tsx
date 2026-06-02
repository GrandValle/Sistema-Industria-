"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Factory,
  Package,
  Activity,
  ArrowRight,
  TrendingUp,
  Box,
  Wine,
  Grape,
  Coffee,
  Beaker,
  ClipboardCheck,
  Droplet,
  ShieldCheck,
  ServerCrash,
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

export default function GalleryFourPage() {
  const [stats, setStats] = useState({
    envase: 0,
    extraction: 0,
    bottle: 0,
    packaging: 0,
    raisin: 0,
    sensory: 0,
    sweets: 0,
    wine: 0,
  });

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
        try {
          return await api.get(rota);
        } catch (e) {
          return { data: [] };
        }
      };

      // 1. Puxando todos os módulos da Galeria 4
      const [
        resEnvase,
        resExtraction,
        resBottle,
        resPackaging,
        resRaisin,
        resSensory,
        resSweets,
        resWine,
        resLabWine,
        resLabFrutas,
      ] = await Promise.all([
        fetchSeguro("/envase-controle"),
        fetchSeguro("/extraction"),
        fetchSeguro("/bottle-control"),
        fetchSeguro("/packaging"),
        fetchSeguro("/raisin"),
        fetchSeguro("/sensory-analysis"),
        fetchSeguro("/sweets"),
        fetchSeguro("/wine"),
        fetchSeguro("/lab-wine"),
        fetchSeguro("/lab-frutas"),
      ]);

      const s = {
        envase: resEnvase.data.length,
        extraction: resExtraction.data.length,
        bottle: resBottle.data.length,
        packaging: resPackaging.data.length,
        raisin: resRaisin.data.length,
        sensory: resSensory.data.length,
        sweets: resSweets.data.length,
        wine: resWine.data.length,
      };

      setStats(s);

      // 2. Gráfico de Pizza (Distribuição Real por Setor Produtivo)
      setDistribuicaoChart(
        [
          {
            name: "Envase & Pack",
            value: s.envase + s.packaging || 1,
            color: "#f59e0b",
          },
          { name: "Extração", value: s.extraction || 0, color: "#ea580c" },
          { name: "Vinhos", value: s.wine || 0, color: "#9333ea" },
          {
            name: "Doces & Passas",
            value: s.sweets + s.raisin || 0,
            color: "#e11d48",
          },
        ].filter((item) => item.value > 0),
      );

      // 3. Gráfico de Linha (Evolução Real de Produção vs Qualidade - Últimos 7 dias)
      const ultimos7Dias = Array.from({ length: 7 }, (_, i) => {
        return new Date(Date.now() - i * 86400000).toISOString().split("T")[0];
      }).reverse();

      const filterByDate = (
        arr: any[],
        dateStr: string,
        field = "dtReferencia",
      ) => {
        return arr.filter((item) => {
          const d =
            item[field] ||
            item.data ||
            item.dataControle ||
            item.dataRecepcao ||
            item.dataAnalise ||
            item.createdAt;
          return d && d.startsWith(dateStr);
        });
      };

      const timelineArray = ultimos7Dias.map((dia) => {
        // Soma as produções do dia
        const prod =
          filterByDate(resEnvase.data, dia).length +
          filterByDate(resExtraction.data, dia).length +
          filterByDate(resSweets.data, dia).length;
        // Soma os laudos de qualidade do dia
        const qual =
          filterByDate(resLabWine.data, dia).length +
          filterByDate(resLabFrutas.data, dia).length +
          filterByDate(resSensory.data, dia).length;

        return {
          data: new Date(`${dia}T12:00:00Z`).toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            timeZone: "UTC",
          }),
          "Lotes Produzidos": prod,
          "Laudos de Qualidade": qual,
        };
      });

      setTimelineData(timelineArray);
      setLastUpdate(new Date().toLocaleTimeString("pt-BR"));
    } catch (err) {
      console.error("Erro ao carregar estatísticas da Gallery Four", err);
    } finally {
      setLoading(false);
    }
  }

  const menuItems = [
    {
      title: "Controle de Envase",
      desc: "Produção e rendimento",
      icon: <Factory size={24} />,
      color: "bg-amber-500",
      textHover: "group-hover:text-amber-600",
      href: "/dashboard/gallery-four/envase",
      count: stats.envase,
    },
    {
      title: "Extração de Suco",
      desc: "Processamento da fruta",
      icon: <Droplet size={24} />,
      color: "bg-orange-600",
      textHover: "group-hover:text-orange-600",
      href: "/dashboard/gallery-four/extraction",
      count: stats.extraction,
    },
    {
      title: "Vinificação",
      desc: "Mosto e adega",
      icon: <Wine size={24} />,
      color: "bg-purple-600",
      textHover: "group-hover:text-purple-600",
      href: "/dashboard/gallery-four/wine",
      count: stats.wine,
    },
    {
      title: "Doces e Geleias",
      desc: "Cozinha e receitas",
      icon: <Coffee size={24} />,
      color: "bg-rose-600",
      textHover: "group-hover:text-rose-600",
      href: "/dashboard/gallery-four/sweets",
      count: stats.sweets,
    },
    {
      title: "Secagem de Passas",
      desc: "Controle de estufa",
      icon: <Grape size={24} />,
      color: "bg-amber-700",
      textHover: "group-hover:text-amber-700",
      href: "/dashboard/gallery-four/raisin",
      count: stats.raisin,
    },
    {
      title: "Monitoramento Linha",
      desc: "Telemetria de máquina",
      icon: <Activity size={24} />,
      color: "bg-blue-500",
      textHover: "group-hover:text-blue-600",
      href: "/dashboard/gallery-four/packaging",
      count: stats.packaging,
    },
    {
      title: "Controle Insumos",
      desc: "Qualidade de garrafas",
      icon: <Box size={24} />,
      color: "bg-slate-600",
      textHover: "group-hover:text-slate-700",
      href: "/dashboard/gallery-four/bottle-control",
      count: stats.bottle,
    },
    {
      title: "Análise Sensorial",
      desc: "Degustação do produto",
      icon: <ClipboardCheck size={24} />,
      color: "bg-pink-500",
      textHover: "group-hover:text-pink-600",
      href: "/dashboard/gallery-four/sensory-analysis",
      count: stats.sensory,
    },
  ];

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-[80vh]">
        <Activity className="w-12 h-12 text-amber-500 animate-spin mb-4" />
        <p className="text-slate-600 font-bold tracking-widest uppercase text-sm animate-pulse">
          Carregando Chão de Fábrica...
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Cabeçalho Premium */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-linear-to-r from-white to-amber-50/30 p-6 rounded-2xl shadow-sm border border-slate-200/60">
        <div>
          <h1 className="text-2xl font-black text-slate-800 flex items-center gap-2">
            <Package className="text-amber-500" /> Processo Produtivo
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Visão integrada das linhas de envase, processamento e laboratórios
            sensoriais.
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
            className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-white font-bold rounded-lg hover:bg-amber-600 transition-all shadow-md hover:shadow-lg active:scale-95"
          >
            <RefreshCw className="w-4 h-4" /> Atualizar
          </button>
        </div>
      </div>

      {/* ÁREA DOS GRÁFICOS GLOBAIS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfico de Linha */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <TrendingUp className="text-amber-500" size={20} />
              <h3 className="text-lg font-bold text-slate-800">
                Eficiência de Produção vs Qualidade
              </h3>
            </div>
            <span className="text-[10px] font-bold text-slate-400 uppercase bg-slate-100 px-2 py-1 rounded">
              Últimos 7 dias
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={timelineData}
                margin={{ top: 5, right: 0, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorProd" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorQual" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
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
                  dataKey="Lotes Produzidos"
                  stroke="#f59e0b"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorProd)"
                  activeDot={{ r: 6 }}
                />
                <Area
                  type="monotone"
                  dataKey="Laudos de Qualidade"
                  stroke="#a855f7"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorQual)"
                  activeDot={{ r: 6 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gráfico de Pizza */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
          <div className="flex items-center gap-2 mb-2 relative z-10">
            <ShieldCheck className="text-slate-400" size={20} />
            <h3 className="text-lg font-bold text-slate-800">
              Mix Operacional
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
                {Object.values(stats).reduce((a, b) => a + b, 0)}
              </span>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                Registros
              </span>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {distribuicaoChart.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center gap-1.5 text-[10px] font-bold text-slate-600 bg-slate-50 px-2 py-1 rounded-md border border-slate-100"
              >
                <div
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                ></div>{" "}
                {item.name}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CARDS DE NAVEGAÇÃO DOS MÓDULOS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {menuItems.map((item, index) => (
          <Link
            key={index}
            href={item.href}
            className="group bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-amber-300 transition-all overflow-hidden relative flex flex-col h-full"
          >
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div
                className={`p-2.5 rounded-xl text-white ${item.color} shadow-md group-hover:scale-110 transition-transform`}
              >
                {item.icon}
              </div>
              <div className="text-right">
                <span className="text-2xl font-black text-slate-700">
                  {item.count}
                </span>
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                  Registros
                </p>
              </div>
            </div>

            <div className="flex-1 relative z-10">
              <h3
                className={`text-sm font-bold text-slate-800 transition-colors ${item.textHover}`}
              >
                {item.title}
              </h3>
              <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                {item.desc}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-50 flex items-center text-[11px] font-bold text-amber-600 relative z-10">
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
