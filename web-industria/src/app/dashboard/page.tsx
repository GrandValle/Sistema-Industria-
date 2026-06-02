"use client";

import { useEffect, useState, useMemo } from "react";
import {
  Package,
  Beaker,
  Droplets,
  Database,
  Wine,
  Factory,
  AlertCircle,
  TrendingUp,
  Activity,
  Microscope,
  Zap,
  Candy,
  Grape,
  Brush,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  ServerCrash,
  BellRing,
  ClipboardCheck,
  Trash2,
  Timer,
  Medal,
  Award,
  PieChart,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart as RePieChart,
  Pie,
  Cell,
  Legend,
  ComposedChart,
} from "recharts";
import { api } from "@/services/api";
import { useUsers } from "@/hooks/useUsers";

// --- Interfaces Limpas e Consolidadas ---
interface DashboardStats {
  envase: {
    total: number;
    hoje: number;
    tendencia: number;
    ultimoLote: string;
  };
  extracao: { total: number; hoje: number; volumeTotal: number };
  laboratorio: {
    total: number;
    vinhos: number;
    frutas: number;
    sensorial: number;
    bottling: number;
    extraction: number;
    conformidade: number;
  };
  eta: { ph: number; cloro: number; turbidez: number; status: string };
  tambores: { disponiveis: number; emUso: number; total: number };
  qualidadeAgua: { phMedio: number; cloroMedio: number; turbidezMedia: number };
  producaoDoces: {
    totalLotes: number;
    ultimaProducao: string;
    totalPotes: number;
  };
  monitoramentoVinho: { lotesAtivos: number; volumeTotal: number };
  passas: { lotesSecagem: number; pesoTotal: number };
  limpeza: { ultimaData: string; totalSemana: number };
  pragas: { totalCapturas: number; areasAfetadas: number };
  perdas: {
    garrafas: number;
    tampas: number;
    potes: number;
    bags: number;
    total: number;
  };
  eficiencia: { mediaExtracaoHoras: number; mediaEnvaseHoras: number };
}

export default function DashboardHub() {
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState("");
  const { getUsername } = useUsers();

  const [recentData, setRecentData] = useState<any>({
    envases: [],
    extracoes: [],
    analises: [],
    tendenciaEnvase: [],
    tendenciaAnalises: [],
    evolucaoAgua: [],
    rankingOperadores: [],
  });

  const [stats, setStats] = useState<DashboardStats>({
    envase: { total: 0, hoje: 0, tendencia: 0, ultimoLote: "-" },
    extracao: { total: 0, hoje: 0, volumeTotal: 0 },
    laboratorio: {
      total: 0,
      vinhos: 0,
      frutas: 0,
      sensorial: 0,
      bottling: 0,
      extraction: 0,
      conformidade: 0,
    },
    eta: { ph: 0, cloro: 0, turbidez: 0, status: "Normal" },
    tambores: { disponiveis: 0, emUso: 0, total: 0 },
    qualidadeAgua: { phMedio: 0, cloroMedio: 0, turbidezMedia: 0 },
    producaoDoces: { totalLotes: 0, ultimaProducao: "-", totalPotes: 0 },
    monitoramentoVinho: { lotesAtivos: 0, volumeTotal: 0 },
    passas: { lotesSecagem: 0, pesoTotal: 0 },
    limpeza: { ultimaData: "-", totalSemana: 0 },
    pragas: { totalCapturas: 0, areasAfetadas: 0 },
    perdas: { garrafas: 0, tampas: 0, potes: 0, bags: 0, total: 0 },
    eficiencia: { mediaExtracaoHoras: 0, mediaEnvaseHoras: 0 },
  });

  useEffect(() => {
    loadAllData();
    const interval = setInterval(loadAllData, 300000); // 5 min
    return () => clearInterval(interval);
  }, []);

  async function loadAllData() {
    setLoading(true);
    try {
      const fetchSeguro = async (rota: string) => {
        try {
          const res = await api.get(rota);
          return res.data || [];
        } catch (e) {
          console.warn(`Aviso: Falha ao carregar ${rota}`);
          return [];
        }
      };

      const [
        envaseData,
        extracaoData,
        packagingData,
        labWineData,
        labFrutasData,
        labBottlingData,
        labExtractionData,
        sensoryData,
        etaData,
        waterData,
        tamboresData,
        sweetsData,
        wineData,
        raisinData,
        cleaningData,
        pestData,
        bottleData,
      ] = await Promise.all([
        fetchSeguro("/envase-controle"),
        fetchSeguro("/extraction"),
        fetchSeguro("/packaging"),
        fetchSeguro("/lab-wine"),
        fetchSeguro("/lab-frutas"),
        fetchSeguro("/lab-bottling"),
        fetchSeguro("/lab-extractions"),
        fetchSeguro("/sensory-analysis"),
        fetchSeguro("/eta-routine"),
        fetchSeguro("/water-quality"),
        fetchSeguro("/tambores/disponiveis"),
        fetchSeguro("/sweets"),
        fetchSeguro("/wine"),
        fetchSeguro("/raisin"),
        fetchSeguro("/cleaning"),
        fetchSeguro("/pest-control"),
        fetchSeguro("/bottle-control"),
      ]);

      const hoje = new Date().toISOString().split("T")[0];
      const ontem = new Date(Date.now() - 86400000).toISOString().split("T")[0];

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

      // --- CÁLCULOS PRINCIPAIS ---
      const tamboresEmUsoExtracao = extracaoData.reduce(
        (acc: number, ext: any) => acc + (ext.tambores?.length || 0),
        0,
      );
      const envaseHoje = filterByDate(envaseData, hoje).length;
      const envaseOntem = filterByDate(envaseData, ontem).length;
      const calcTendencia =
        envaseOntem > 0
          ? ((envaseHoje - envaseOntem) / envaseOntem) * 100
          : envaseHoje > 0
            ? 100
            : 0;
      const volumeTotalExtracao = extracaoData.reduce(
        (acc: number, e: any) =>
          acc +
          (e.tambores?.reduce(
            (sum: number, t: any) => sum + (t.volumeL || 0),
            0,
          ) || 0),
        0,
      );

      const analisesConformes = [...labWineData, ...labFrutasData].filter(
        (a) => a.ph >= 3.0 && a.ph <= 4.0,
      ).length;
      const totalAnalisesLab = labWineData.length + labFrutasData.length;
      const conformidadePct =
        totalAnalisesLab > 0 ? (analisesConformes / totalAnalisesLab) * 100 : 0;

      const phAtual = etaData[0]?.phAguaBruta || waterData[0]?.ph01 || 0;
      const cloroAtual =
        etaData[0]?.cloroAguaClorada || waterData[0]?.cloro02 || 0;
      const turbidezAtual = waterData[0]?.turbidez01 || 0;

      const vinhosAtivos = wineData;
      const volumeVinho = vinhosAtivos.reduce(
        (acc: number, v: any) => acc + (v.recepcoes?.[0]?.volumeL || 0),
        0,
      );

      // --- CÁLCULOS DE DESPERDÍCIO ---
      const perdasGarrafas = bottleData.reduce(
        (acc: number, i: any) =>
          acc + (i.ncPerdas || 0) + (i.ncGd || 0) + (i.ncGc || 0),
        0,
      );
      const perdasTampas = packagingData.reduce(
        (acc: number, i: any) =>
          acc +
          (i.registros?.reduce(
            (s: number, r: any) => s + (r.tampPerda || 0),
            0,
          ) || 0),
        0,
      );
      const perdasBags = extracaoData.reduce(
        (acc: number, i: any) => acc + (i.bagNaoConforme || 0),
        0,
      );
      const perdasPotes = sweetsData.reduce((acc: number, i: any) => {
        let p = 0;
        i.perdasProducao?.forEach(
          (x: any) =>
            (p += (x.perdaPoteQuebrado || 0) + (x.perdaPoteContaminado || 0)),
        );
        i.perdasEmbalagem?.forEach(
          (x: any) =>
            (p += (x.potes?.quebraEstoque || 0) + (x.potes?.naoConforme || 0)),
        );
        return acc + p;
      }, 0);
      const totalDesperdicio =
        perdasGarrafas + perdasTampas + perdasBags + perdasPotes;

      // --- CÁLCULOS DE EFICIÊNCIA ---
      const calcHoras = (ini: string, fim: string) => {
        if (!ini || !fim) return 0;
        const [h1, m1] = ini.split(":").map(Number);
        const [h2, m2] = fim.split(":").map(Number);
        if (isNaN(h1) || isNaN(h2)) return 0;
        let diff = h2 + m2 / 60 - (h1 + m1 / 60);
        if (diff < 0) diff += 24;
        return diff;
      };

      const horasExtracao = extracaoData.reduce(
        (acc: number, i: any) =>
          acc + calcHoras(i.horaIniExtracao, i.horaFimExtracao),
        0,
      );
      const mediaExtracao =
        extracaoData.length > 0 ? horasExtracao / extracaoData.length : 0;
      const horasEnvase = envaseData.reduce(
        (acc: number, i: any) => acc + calcHoras(i.horaInicio, i.horaFim),
        0,
      );
      const mediaEnvase =
        envaseData.length > 0 ? horasEnvase / envaseData.length : 0;

      // --- RANKING OPERADORES ---
      const atividadeMap: Record<number, number> = {};
      const contarAtividade = (arr: any[], dateField?: string) => {
        filterByDate(arr, hoje, dateField).forEach((item) => {
          if (item.usuarioId) {
            atividadeMap[item.usuarioId] =
              (atividadeMap[item.usuarioId] || 0) + 1;
          }
        });
      };

      contarAtividade(envaseData);
      contarAtividade(extracaoData);
      contarAtividade(packagingData);
      contarAtividade(labWineData);
      contarAtividade(labFrutasData);
      contarAtividade(sensoryData, "dataAnalise");
      contarAtividade(sweetsData, "data");
      contarAtividade(cleaningData, "data");
      contarAtividade(pestData, "dtReferencia");

      const rankingEquipe = Object.entries(atividadeMap)
        .map(([id, count]) => ({ usuarioId: Number(id), operacoes: count }))
        .sort((a, b) => b.operacoes - a.operacoes)
        .slice(0, 5);

      // --- SÉRIES TEMPORAIS ---
      const ultimos7Dias = Array.from({ length: 7 }, (_, i) => {
        return new Date(Date.now() - i * 86400000).toISOString().split("T")[0];
      }).reverse();

      const tendenciaEnvaseData = ultimos7Dias.map((dia) => ({
        dia: new Date(`${dia}T12:00:00Z`).toLocaleDateString("pt-BR", {
          day: "2-digit",
          month: "2-digit",
          timeZone: "UTC",
        }),
        envase: filterByDate(envaseData, dia).length,
        extracao: filterByDate(extracaoData, dia).length,
      }));

      const tendenciaAnalisesData = ultimos7Dias.map((dia) => ({
        dia: new Date(`${dia}T12:00:00Z`).toLocaleDateString("pt-BR", {
          day: "2-digit",
          month: "2-digit",
          timeZone: "UTC",
        }),
        vinho: filterByDate(labWineData, dia).length,
        fruta: filterByDate(labFrutasData, dia).length,
        sensorial: filterByDate(sensoryData, dia).length,
      }));

      const ultimas10Agua = waterData.slice(0, 10).reverse();

      // --- ATUALIZANDO ESTADOS ---
      setStats({
        envase: {
          total: envaseData.length,
          hoje: envaseHoje,
          tendencia: Math.round(calcTendencia),
          ultimoLote: envaseData[0]?.loteNumero || "-",
        },
        extracao: {
          total: extracaoData.length,
          hoje: filterByDate(extracaoData, hoje).length,
          volumeTotal: volumeTotalExtracao,
        },
        laboratorio: {
          total:
            labWineData.length +
            labFrutasData.length +
            labBottlingData.length +
            labExtractionData.length +
            sensoryData.length,
          vinhos: filterByDate(labWineData, hoje).length,
          frutas: filterByDate(labFrutasData, hoje).length,
          sensorial: filterByDate(sensoryData, hoje).length,
          bottling: filterByDate(labBottlingData, hoje).length,
          extraction: filterByDate(labExtractionData, hoje).length,
          conformidade: Math.round(conformidadePct),
        },
        eta: {
          ph: phAtual,
          cloro: cloroAtual,
          turbidez: turbidezAtual,
          status: phAtual >= 6 && phAtual <= 8 ? "Normal" : "Atenção",
        },
        tambores: {
          disponiveis: tamboresData.length,
          emUso: tamboresEmUsoExtracao,
          total: tamboresData.length + tamboresEmUsoExtracao,
        },
        qualidadeAgua: {
          phMedio:
            ultimas10Agua.reduce(
              (acc: number, w: any) => acc + (w.ph01 || 0),
              0,
            ) / (ultimas10Agua.length || 1),
          cloroMedio:
            ultimas10Agua.reduce(
              (acc: number, w: any) => acc + (w.cloro02 || 0),
              0,
            ) / (ultimas10Agua.length || 1),
          turbidezMedia:
            ultimas10Agua.reduce(
              (acc: number, w: any) => acc + (w.turbidez01 || 0),
              0,
            ) / (ultimas10Agua.length || 1),
        },
        producaoDoces: {
          totalLotes: sweetsData.length,
          ultimaProducao: sweetsData[0]?.data
            ? new Date(sweetsData[0].data).toLocaleDateString("pt-BR", {
                timeZone: "UTC",
              })
            : "-",
          totalPotes: sweetsData.reduce(
            (acc: number, s: any) => acc + (s.recepcoes?.[0]?.totalPotes || 0),
            0,
          ),
        },
        monitoramentoVinho: {
          lotesAtivos: vinhosAtivos.length,
          volumeTotal: volumeVinho,
        },
        passas: {
          lotesSecagem: raisinData.length,
          pesoTotal: raisinData.reduce(
            (acc: number, p: any) => acc + (p.pesoInicialKg || 0),
            0,
          ),
        },
        limpeza: {
          ultimaData: cleaningData[0]?.dtReferencia
            ? new Date(cleaningData[0].dtReferencia).toLocaleDateString(
                "pt-BR",
                { timeZone: "UTC" },
              )
            : "-",
          totalSemana: filterByDate(cleaningData, hoje).length,
        },
        pragas: {
          totalCapturas: pestData.reduce(
            (acc: number, p: any) =>
              acc +
              (p.registros?.reduce(
                (s: number, r: any) => s + r.quantidade,
                0,
              ) || 0),
            0,
          ),
          areasAfetadas: new Set(
            pestData.flatMap((p: any) => p.registros?.map((r: any) => r.area)),
          ).size,
        },
        perdas: {
          garrafas: perdasGarrafas,
          tampas: perdasTampas,
          potes: perdasPotes,
          bags: perdasBags,
          total: totalDesperdicio,
        },
        eficiencia: {
          mediaExtracaoHoras: mediaExtracao,
          mediaEnvaseHoras: mediaEnvase,
        },
      });

      setRecentData({
        envases: envaseData.slice(0, 4),
        extracoes: extracaoData.slice(0, 4),
        analises: [...labWineData, ...labFrutasData]
          .sort(
            (a, b) =>
              new Date(b.dtReferencia).getTime() -
              new Date(a.dtReferencia).getTime(),
          )
          .slice(0, 4),
        tendenciaEnvase: tendenciaEnvaseData,
        tendenciaAnalises: tendenciaAnalisesData,
        evolucaoAgua: ultimas10Agua.map((w: any) => ({
          horario:
            w.hora ||
            new Date(w.data).toLocaleTimeString("pt-BR", {
              hour: "2-digit",
              minute: "2-digit",
              timeZone: "UTC",
            }),
          ph: w.ph01 || 0,
          cloro: w.cloro02 || 0,
        })),
        rankingOperadores: rankingEquipe,
      });

      setLastUpdate(new Date().toLocaleTimeString("pt-BR"));
    } catch (error) {
      console.error("Erro fatal no dashboard:", error);
    } finally {
      setLoading(false);
    }
  }

  // --- MOTOR DINÂMICO DE ALERTAS ---
  const alertas = useMemo(() => {
    const list = [];
    if (stats.tambores.disponiveis < 20)
      list.push({
        type: "warning",
        msg: `Estoque crítico de tambores vazios (${stats.tambores.disponiveis} disp.)`,
      });
    if (stats.eta.status === "Atenção")
      list.push({
        type: "warning",
        msg: `pH da água fora do padrão operacional (${stats.eta.ph.toFixed(1)})`,
      });
    if (
      stats.laboratorio.conformidade > 0 &&
      stats.laboratorio.conformidade < 80
    )
      list.push({
        type: "warning",
        msg: `Atenção na qualidade: Conformidade Lab em ${stats.laboratorio.conformidade}%`,
      });
    if (stats.pragas.totalCapturas > 10)
      list.push({
        type: "warning",
        msg: `Alta incidência de pragas detectada (${stats.pragas.totalCapturas} capturas)`,
      });
    if (stats.passas.lotesSecagem > 0)
      list.push({
        type: "info",
        msg: `Existem ${stats.passas.lotesSecagem} lotes de passas em processo de secagem ativa.`,
      });
    if (stats.monitoramentoVinho.lotesAtivos > 0)
      list.push({
        type: "info",
        msg: `Fermentação de vinho operando com ${stats.monitoramentoVinho.lotesAtivos} tanques.`,
      });
    return list;
  }, [stats]);

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-[80vh]">
        <Activity className="w-12 h-12 text-indigo-600 animate-spin mb-4" />
        <p className="text-slate-600 font-bold tracking-widest uppercase text-sm animate-pulse">
          Sincronizando Fábrica...
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Cabeçalho Premium */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-linear-to-r from-white to-slate-50 p-6 rounded-2xl shadow-sm border border-slate-200/60">
        <div>
          <h1 className="text-2xl font-black text-slate-800 flex items-center gap-2">
            <ServerCrash className="text-indigo-600" /> Painel de Comando Global
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Status em tempo real das galerias produtivas, operacionais e
            laboratoriais.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs font-bold text-slate-500 bg-white border border-slate-200 px-3 py-1.5 rounded-lg shadow-sm">
            Última sync: {lastUpdate}
          </span>
          <button
            onClick={loadAllData}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 transition-all shadow-md hover:shadow-lg active:scale-95"
          >
            <RefreshCw className="w-4 h-4" /> Atualizar
          </button>
        </div>
      </div>

      {/* ALERTAS DINÂMICOS */}
      {alertas.length > 0 && (
        <div className="bg-linear-to-r from-amber-50 to-orange-50 border-l-4 border-amber-500 p-4 rounded-xl shadow-sm">
          <div className="flex items-center gap-2 text-amber-800 font-bold mb-3">
            <BellRing size={18} className="animate-bounce" /> Alertas do Sistema
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {alertas.map((alerta, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-lg text-xs font-semibold flex items-start gap-2 shadow-sm ${alerta.type === "warning" ? "bg-white text-amber-900 border border-amber-100" : "bg-white text-blue-900 border border-blue-100"}`}
              >
                {alerta.type === "warning" ? (
                  <AlertCircle size={16} className="text-amber-500 shrink-0" />
                ) : (
                  <Activity size={16} className="text-blue-500 shrink-0" />
                )}
                <span className="mt-0.5">{alerta.msg}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --- PRIMEIRA LINHA: KPIs RÁPIDOS --- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard
          icon={<Package className="text-indigo-500" />}
          title="Envases (Hoje)"
          value={stats.envase.hoje}
          trend={stats.envase.tendencia}
          subtitle={`Lote atual: ${stats.envase.ultimoLote}`}
        />
        <KpiCard
          icon={<Zap className="text-amber-500" />}
          title="Extrações (Hoje)"
          value={stats.extracao.hoje}
          subtitle={`Volume: ${stats.extracao.volumeTotal.toLocaleString()} L`}
        />
        <KpiCard
          icon={<Microscope className="text-purple-500" />}
          title="Amostras Lab"
          value={stats.laboratorio.total}
          subtitle={`${stats.laboratorio.conformidade}% no padrão`}
        />
        <KpiCard
          icon={<Droplets className="text-blue-500" />}
          title="pH da Água"
          value={stats.eta.ph.toFixed(1)}
          subtitle={`Cloro: ${stats.eta.cloro.toFixed(1)} ppm`}
          status={stats.eta.status}
        />
        <KpiCard
          icon={<Database className="text-cyan-500" />}
          title="Tambores Disp."
          value={stats.tambores.disponiveis}
          subtitle={`${stats.tambores.emUso} em uso`}
        />
        <KpiCard
          icon={<Candy className="text-pink-500" />}
          title="Lotes de Doce"
          value={stats.producaoDoces.totalLotes}
          subtitle={`${stats.producaoDoces.totalPotes.toLocaleString()} potes total`}
        />
      </div>

      {/* --- SEGUNDA LINHA: MÓDULOS DE ALTA GESTÃO --- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Painel de Desperdício */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-rose-100 flex flex-col justify-between group hover:border-rose-300 transition-colors">
          <div>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-rose-800 flex items-center gap-2">
                <Trash2 className="text-rose-500" size={20} /> Painel de
                Desperdício
              </h3>
              <span className="bg-rose-100 text-rose-800 text-xs font-black px-2 py-1 rounded shadow-sm">
                Total: {stats.perdas.total} un.
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-rose-50/50 p-3 rounded-xl border border-rose-100 flex flex-col group-hover:bg-rose-50 transition-colors">
                <span className="text-rose-600 text-[10px] font-bold uppercase tracking-wider mb-1">
                  Garrafas / Vidro
                </span>
                <span className="text-2xl font-black text-rose-900">
                  {stats.perdas.garrafas}
                </span>
              </div>
              <div className="bg-rose-50/50 p-3 rounded-xl border border-rose-100 flex flex-col group-hover:bg-rose-50 transition-colors">
                <span className="text-rose-600 text-[10px] font-bold uppercase tracking-wider mb-1">
                  Potes (Doces)
                </span>
                <span className="text-2xl font-black text-rose-900">
                  {stats.perdas.potes}
                </span>
              </div>
              <div className="bg-rose-50/50 p-3 rounded-xl border border-rose-100 flex flex-col group-hover:bg-rose-50 transition-colors">
                <span className="text-rose-600 text-[10px] font-bold uppercase tracking-wider mb-1">
                  Tampas Perdidas
                </span>
                <span className="text-2xl font-black text-rose-900">
                  {stats.perdas.tampas}
                </span>
              </div>
              <div className="bg-rose-50/50 p-3 rounded-xl border border-rose-100 flex flex-col group-hover:bg-rose-50 transition-colors">
                <span className="text-rose-600 text-[10px] font-bold uppercase tracking-wider mb-1">
                  Bags Avariados
                </span>
                <span className="text-2xl font-black text-rose-900">
                  {stats.perdas.bags}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Eficiência Operacional */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-emerald-100 flex flex-col justify-between group hover:border-emerald-300 transition-colors">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Timer className="text-emerald-500" size={20} />
              <h3 className="font-bold text-emerald-800">
                Eficiência de Máquina
              </h3>
            </div>
            <p className="text-xs text-emerald-600 mb-6">
              Média de tempo gasto por lote processado.
            </p>
          </div>
          <div className="space-y-6">
            <div>
              <div className="flex justify-between text-sm font-bold text-slate-700 mb-2">
                <span className="flex items-center gap-1.5">
                  <Factory size={14} className="text-slate-400" /> Linha de
                  Envase
                </span>
                <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  {stats.eficiencia.mediaEnvaseHoras.toFixed(1)} Horas/Lote
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-emerald-500 h-2.5 rounded-full transition-all duration-1000"
                  style={{
                    width: `${Math.min((stats.eficiencia.mediaEnvaseHoras / 10) * 100, 100)}%`,
                  }}
                ></div>
              </div>
            </div>
            <div></div>
          </div>
        </div>

        {/* Pódio da Equipe */}
        <div className="bg-linear-to-br from-indigo-900 to-slate-900 p-6 rounded-2xl shadow-lg border border-indigo-800 text-white relative overflow-hidden group">
          <div className="flex items-center gap-2 mb-5 relative z-10">
            <Award className="text-amber-400" size={22} />
            <h3 className="font-bold text-indigo-50 text-lg">
              Atividade da Equipe (Hoje)
            </h3>
          </div>

          <div className="space-y-2.5 relative z-10">
            {recentData.rankingOperadores.length === 0 ? (
              <p className="text-sm text-indigo-300/50 italic mt-8 text-center">
                Nenhuma atividade registrada hoje.
              </p>
            ) : (
              recentData.rankingOperadores.map((op: any, index: number) => (
                <div
                  key={index}
                  className="flex items-center justify-between bg-white/5 hover:bg-white/10 transition-colors p-3 rounded-xl border border-white/5 backdrop-blur-md"
                >
                  <div className="flex items-center gap-3">
                    {index === 0 ? (
                      <Medal
                        size={20}
                        className="text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]"
                      />
                    ) : index === 1 ? (
                      <Medal size={20} className="text-slate-300" />
                    ) : index === 2 ? (
                      <Medal size={20} className="text-amber-700" />
                    ) : (
                      <span className="w-5 text-center text-xs text-indigo-400 font-bold">
                        {index + 1}º
                      </span>
                    )}
                    <p className="font-bold text-sm tracking-wide text-indigo-50">
                      {getUsername(op.usuarioId)}
                    </p>
                  </div>
                  <span className="text-xs bg-indigo-500/40 text-indigo-100 px-2.5 py-1 rounded-md font-mono border border-indigo-400/30 shadow-inner">
                    {op.operacoes} logs
                  </span>
                </div>
              ))
            )}
          </div>
          <Activity className="absolute -bottom-6 -right-6 w-40 h-40 text-indigo-500/10 rotate-12 pointer-events-none group-hover:scale-110 transition-transform duration-700" />
        </div>
      </div>

      {/* --- TERCEIRA LINHA: MACRO PROCESSOS --- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <InfoCard
          icon={<Wine className="text-fuchsia-600" />}
          title="Adega e Vinificação"
          mainValue={stats.monitoramentoVinho.lotesAtivos}
          mainLabel="Lotes Ativos"
          secondaryValue={`${stats.monitoramentoVinho.volumeTotal.toLocaleString()} L`}
          secondaryLabel="Em Fermentação"
          color="bg-fuchsia-50/50 hover:bg-fuchsia-50 border-fuchsia-100"
        />
        <InfoCard
          icon={<Grape className="text-orange-600" />}
          title="Estufas de Secagem"
          mainValue={stats.passas.lotesSecagem}
          mainLabel="Fornos Ativos"
          secondaryValue={`${stats.passas.pesoTotal.toLocaleString()} Kg`}
          secondaryLabel="Fruta Processando"
          color="bg-orange-50/50 hover:bg-orange-50 border-orange-100"
        />
        <InfoCard
          icon={<Brush className="text-emerald-600" />}
          title="Sanitização Global"
          mainValue={stats.limpeza.totalSemana}
          mainLabel="Limpezas Hoje"
          secondaryValue={stats.pragas.totalCapturas}
          secondaryLabel="Pragas Capturadas"
          color="bg-emerald-50/50 hover:bg-emerald-50 border-emerald-100"
        />
      </div>

      {/* --- QUARTA LINHA: GRÁFICOS PRINCIPAIS --- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="text-md font-bold text-slate-800 mb-6 flex items-center gap-2">
            <TrendingUp className="text-amber-500" size={18} /> Histórico de
            Produção (Últimos 7 Dias)
          </h3>
          <div className="h-70">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={recentData.tendenciaEnvase}
                margin={{ top: 5, right: 5, left: -20, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="dia"
                  tick={{ fontSize: 10, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                  dy={10}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 10, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 10, fill: "#64748b" }}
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
                  wrapperStyle={{ paddingTop: "20px", fontSize: "12px" }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="envase"
                  name="Lotes de Envase"
                  fill="#818cf8"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={40}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="extracao"
                  name="Lotes de Extração"
                  stroke="#f59e0b"
                  strokeWidth={3}
                  dot={{
                    r: 4,
                    fill: "#f59e0b",
                    strokeWidth: 2,
                    stroke: "#fff",
                  }}
                  activeDot={{ r: 6 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="text-md font-bold text-slate-800 mb-6 flex items-center gap-2">
            <Microscope className="text-purple-500" size={18} /> Demanda
            Laboratorial (Últimos 7 Dias)
          </h3>
          <div className="h-70">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={recentData.tendenciaAnalises}
                margin={{ top: 5, right: 5, left: -20, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="dia"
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
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "none",
                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                  }}
                />
                <Legend
                  wrapperStyle={{ paddingTop: "20px", fontSize: "12px" }}
                />
                <Line
                  type="monotone"
                  dataKey="vinho"
                  name="Análises Vinho"
                  stroke="#a855f7"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="fruta"
                  name="Análises Fruta"
                  stroke="#ec4899"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="sensorial"
                  name="Laudos Sensoriais"
                  stroke="#06b6d4"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* --- QUINTA LINHA: ÁGUA E PIE CHART --- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="text-md font-bold text-slate-800 mb-6 flex items-center gap-2">
            <Droplets className="text-blue-500" size={18} /> Qualidade Hídrica
            (Série Temporal)
          </h3>
          <div className="h-70">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={recentData.evolucaoAgua}
                margin={{ top: 5, right: 5, left: -20, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="horario"
                  tick={{ fontSize: 10, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                  dy={10}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 10, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 10, fill: "#64748b" }}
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
                  wrapperStyle={{ paddingTop: "20px", fontSize: "12px" }}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="ph"
                  name="Nível pH"
                  stroke="#3b82f6"
                  strokeWidth={3}
                  dot={{ r: 3 }}
                />
                <Line
                  yAxisId="right"
                  type="step"
                  dataKey="cloro"
                  name="Cloro (ppm)"
                  stroke="#ef4444"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col">
          <h3 className="text-md font-bold text-slate-800 mb-2 flex items-center gap-2">
            <PieChart className="text-slate-500" size={18} /> Distribuição do
            Esforço Laboratorial
          </h3>
          <div className="flex-1 h-70 flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <RePieChart>
                <Pie
                  data={[
                    { name: "Vinho", value: stats.laboratorio.vinhos || 1 },
                    { name: "Fruta", value: stats.laboratorio.frutas },
                    { name: "Sensorial", value: stats.laboratorio.sensorial },
                    { name: "Envase", value: stats.laboratorio.bottling },
                    { name: "Extração", value: stats.laboratorio.extraction },
                  ]}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={100}
                  paddingAngle={4}
                  dataKey="value"
                >
                  <Cell fill="#8b5cf6" />
                  <Cell fill="#ec4899" />
                  <Cell fill="#06b6d4" />
                  <Cell fill="#f59e0b" />
                  <Cell fill="#10b981" />
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "none",
                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                  }}
                />
                <Legend
                  layout="vertical"
                  verticalAlign="middle"
                  align="right"
                  wrapperStyle={{ fontSize: "12px", paddingLeft: "20px" }}
                />
              </RePieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* --- SEXTA LINHA: LOGS RECENTES --- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Produção Recente */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full">
          <div className="bg-slate-50 p-5 border-b border-slate-200 flex items-center gap-2">
            <Factory className="text-amber-600" size={20} />{" "}
            <h3 className="font-bold text-slate-800">
              Últimos Lotes Produzidos
            </h3>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {recentData.envases.map((e: any, i: number) => (
              <div
                key={`env-${i}`}
                className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center shrink-0 border border-indigo-100">
                    <Package className="text-indigo-600" size={20} />
                  </div>
                  <div>
                    <p className="font-bold text-slate-800">
                      Envase Lote {e.loteNumero || e.lote}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                      {e.data || e.createdAt
                        ? new Date(e.data || e.createdAt).toLocaleDateString(
                            "pt-BR",
                            { timeZone: "UTC" },
                          )
                        : "-"}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="bg-indigo-50 text-indigo-700 font-bold px-3 py-1.5 rounded-lg text-xs shadow-sm border border-indigo-100">
                    {e.totalGarrafas || e.qtdGarrafas || 0} garrafas
                  </span>
                </div>
              </div>
            ))}
            {recentData.extracoes.map((ex: any, i: number) => (
              <div
                key={`ext-${i}`}
                className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center shrink-0 border border-amber-100">
                    <Zap className="text-amber-600" size={20} />
                  </div>
                  <div>
                    <p className="font-bold text-slate-800">
                      Extração: {ex.variedade || "Variedade"}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                      {ex.dataRecepcao || ex.createdAt
                        ? new Date(
                            ex.dataRecepcao || ex.createdAt,
                          ).toLocaleDateString("pt-BR", { timeZone: "UTC" })
                        : "-"}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="bg-amber-50 text-amber-700 font-bold px-3 py-1.5 rounded-lg text-xs shadow-sm border border-amber-100">
                    {ex.pesoTotalKg || 0} Kg
                  </span>
                </div>
              </div>
            ))}
            {recentData.envases.length === 0 &&
              recentData.extracoes.length === 0 && (
                <div className="p-8 text-center text-slate-400 text-sm italic">
                  Nenhum lote registrado recentemente.
                </div>
              )}
          </div>
        </div>

        {/* Análises Recentes */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full">
          <div className="bg-slate-50 p-5 border-b border-slate-200 flex items-center gap-2">
            <ClipboardCheck className="text-purple-600" size={20} />{" "}
            <h3 className="font-bold text-slate-800">
              Laudos Laboratoriais (Últimos)
            </h3>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {recentData.analises.map((a: any, i: number) => (
              <div
                key={i}
                className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border shadow-sm ${a.marcaTq ? "bg-purple-50 text-purple-600 border-purple-100" : "bg-pink-50 text-pink-600 border-pink-100"}`}
                  >
                    <Beaker size={20} />
                  </div>
                  <div>
                    <p className="font-bold text-slate-800">
                      {a.marcaTq ? "Vinho" : "Fruta"} |{" "}
                      {a.lote?.cdLote || a.lote || "Análise"}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                      {a.dtReferencia
                        ? new Date(a.dtReferencia).toLocaleDateString("pt-BR", {
                            timeZone: "UTC",
                          })
                        : "-"}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <span className="bg-slate-50 border border-slate-200 text-slate-700 font-bold px-2.5 py-1 rounded text-xs">
                    pH: {a.ph?.toFixed(2) || "-"}
                  </span>
                </div>
              </div>
            ))}
            {recentData.analises.length === 0 && (
              <div className="p-8 text-center text-slate-400 text-sm italic">
                Nenhum laudo registrado recentemente.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Componentes Auxiliares de UI ---
function KpiCard({ icon, title, value, trend, subtitle, status }: any) {
  return (
    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 hover:shadow-md hover:border-slate-300 transition-all relative overflow-hidden group">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
          {title}
        </h3>
        <div className="bg-slate-50 p-2 rounded-xl border border-slate-100 group-hover:scale-110 transition-transform">
          {icon}
        </div>
      </div>
      <p className="text-3xl font-black text-slate-800 tracking-tight">
        {value}
      </p>

      <div className="mt-3 flex flex-col gap-1.5">
        {trend !== undefined && trend !== 0 && (
          <div
            className={`flex items-center gap-1 text-[11px] font-bold ${trend > 0 ? "text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded w-fit" : "text-rose-600 bg-rose-50 px-2 py-0.5 rounded w-fit"}`}
          >
            {trend > 0 ? (
              <ArrowUpRight size={14} />
            ) : (
              <ArrowDownRight size={14} />
            )}
            {Math.abs(trend)}% vs Ontem
          </div>
        )}
        {subtitle && (
          <p className="text-[10px] font-medium text-slate-400 truncate">
            {subtitle}
          </p>
        )}
      </div>

      {status && (
        <span
          className={` top-5 right-4 px-2.5 py-1 rounded text-[9px] font-bold uppercase tracking-wider shadow-sm ${status === "Normal" ? "bg-emerald-100 text-emerald-700 border border-emerald-200" : "bg-amber-100 text-amber-700 border border-amber-200 animate-pulse"}`}
        >
          {status}
        </span>
      )}
    </div>
  );
}

function InfoCard({
  icon,
  title,
  mainValue,
  mainLabel,
  secondaryValue,
  secondaryLabel,
  color,
}: any) {
  return (
    <div
      className={`p-6 rounded-2xl shadow-sm border transition-colors ${color} relative overflow-hidden group h-full flex flex-col justify-between`}
    >
      <div className="flex items-center gap-3 mb-6 relative z-10">
        <div className="bg-white p-3 rounded-xl shadow-sm border border-white/50 group-hover:rotate-12 transition-transform">
          {icon}
        </div>
        <h3 className="font-bold text-slate-800 text-lg">{title}</h3>
      </div>
      <div className="space-y-3 relative z-10">
        <div className="flex items-end justify-between border-b border-black/5 pb-2">
          <p className="font-bold text-slate-500 uppercase text-[10px] tracking-wider mb-1">
            {mainLabel}
          </p>
          <p className="text-2xl font-black text-slate-800">{mainValue}</p>
        </div>
        <div className="flex items-end justify-between pt-1">
          <p className="font-bold text-slate-500 uppercase text-[10px] tracking-wider mb-1">
            {secondaryLabel}
          </p>
          <p className="text-xl font-black text-slate-700">{secondaryValue}</p>
        </div>
      </div>
      <div className="absolute -right-8 -bottom-8 opacity-[0.04] scale-150 rotate-12 pointer-events-none group-hover:scale-125 transition-transform duration-700">
        {icon}
      </div>
    </div>
  );
}
