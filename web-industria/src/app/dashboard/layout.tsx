"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Microscope,
  Droplet,
  ShieldCheck,
  Factory,
  LogOut,
  Menu,
  X,
  Star,
  Loader2,
  Timer as TimerIcon,
  RefreshCw,
  Clock,
  Lock,
  Users // <-- Adicionado o ícone para o menu de Usuários
} from "lucide-react";

const SESSION_TIMEOUT = 30 * 60; 
const WARNING_THRESHOLD = 60;    

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const [isAuthorized, setIsAuthorized] = useState(false);
  const [userData, setUserData] = useState({ nome: "", role: "", iniciais: "" });
  const [timeLeft, setTimeLeft] = useState(SESSION_TIMEOUT);
  const [showWarning, setShowWarning] = useState(false);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const getTimerColor = () => {
    if (timeLeft <= 60) return "bg-red-500 text-white animate-pulse shadow-lg shadow-red-500/50";
    if (timeLeft <= 300) return "bg-amber-500 text-white shadow-lg shadow-amber-500/50";
    return "bg-slate-800 text-blue-300 shadow-lg shadow-slate-900/50";
  };

  const handleLogout = useCallback((reason = "") => {
    localStorage.removeItem("@Industria:Token");
    localStorage.removeItem("@Industria:User");
    const url = reason ? `/login?reason=${reason}` : "/login";
    router.push(url);
  }, [router]);

  const resetTimer = useCallback(() => {
    setTimeLeft(SESSION_TIMEOUT);
    setShowWarning(false);
  }, []);

  useEffect(() => {
    if (timeLeft === 0) {
      handleLogout("timeout");
    }
  }, [timeLeft, handleLogout]);

  useEffect(() => {
    const token = localStorage.getItem("@Industria:Token");
    const userStr = localStorage.getItem("@Industria:User");

    if (!token) {
      router.push("/login");
      return;
    }

    if (userStr) {
      const user = JSON.parse(userStr);
      const nome = user.nome || user.nmUsuario || "Operador";
      setUserData({
        nome: nome,
        role: user.role || "OPERADOR",
        iniciais: nome.substring(0, 2).toUpperCase(),
      });
    }
    setIsAuthorized(true);

    const activityEvents = ["mousedown", "keydown", "touchstart", "scroll"];
    const handleActivity = () => resetTimer();

    activityEvents.forEach((event) => {
      window.addEventListener(event, handleActivity);
    });

    const timerInterval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerInterval);
          return 0;
        }
        if (prev <= WARNING_THRESHOLD) setShowWarning(true);
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(timerInterval);
      activityEvents.forEach((event) => {
        window.removeEventListener(event, handleActivity);
      });
    };
  }, [router, resetTimer]);

  // --- 🔒 PROTEÇÃO DE ROTAS BLINDADA ---
  // --- 🔒 PROTEÇÃO DE ROTAS BLINDADA ---
  const hasAccess = () => {
    const role = userData.role;
    
    // 1. ADMIN é o dono da fábrica, pode tudo.
    if (role === "ADMIN") return true;

    // 2. Se NÃO for Admin e tentar acessar /usuarios, BLOQUEIA.
    if (pathname.includes("/dashboard/usuarios")) return false;

    // 3. Criamos "Chaves Mestras" para facilitar a validação
    const hasFullGalleryAccess = role === "GALERIAS_1_A_5";
    const hasGallery1to4Access = role === "GALERIAS_1_A_4" || hasFullGalleryAccess;

    // 4. Lógica Módulo a Módulo
    if (pathname.includes("/gallery-one")) {
      return role === "GALERIA_1" || hasGallery1to4Access;
    }
    
    if (pathname.includes("/gallery-two")) {
      return role === "GALERIA_2" || hasGallery1to4Access;
    }
    
    if (pathname.includes("/gallery-three")) {
      return role === "GALERIA_3" || hasGallery1to4Access;
    }
    
    if (pathname.includes("/gallery-four")) {
      return role === "GALERIA_4" || hasGallery1to4Access;
    }
    
    if (pathname.includes("/gallery-five")) {
      return role === "GALERIA_5" || hasFullGalleryAccess;
    }
    
    // 5. Qualquer outra rota genérica (Ex: a tela inicial /dashboard) é liberada.
    return true; 
  };

  const isActive = (path: string) => {
    if (path === "/dashboard" && pathname !== "/dashboard") return false;
    return pathname.startsWith(path);
  };

  // --- 📋 MENU DINÂMICO ---
  const menuItems = [
    { name: "Laboratórios", href: "/dashboard/gallery-one", icon: Microscope, color: "text-purple-400" },
    { name: "ETA & Qualidade", href: "/dashboard/gallery-two", icon: Droplet, color: "text-cyan-400" },
    { name: "Higiene & Pragas", href: "/dashboard/gallery-three", icon: ShieldCheck, color: "text-emerald-400" },
    { name: "Processo Produtivo", href: "/dashboard/gallery-four", icon: Factory, color: "text-amber-400" },
    { name: "RM", href: "/dashboard/gallery-five", icon: Star, color: "text-blue-400" },
    
    // 👇 Se for ADMIN, ele adiciona o botão de "Gestão de Equipe" no menu
    ...(userData.role === "ADMIN" ? [
      { name: "Gestão de Equipe", href: "/dashboard/usuarios", icon: Users, color: "text-pink-500" }
    ] : []),
  ];

  if (!isAuthorized) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-slate-100">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin mb-4" />
        <p className="text-slate-500 font-medium text-sm">Validando acesso...</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-100 font-sans overflow-hidden">
      
      {/* ⏱️ BADGE FLUTUANTE */}
      <div 
        className={`fixed bottom-6 right-6 z-40 flex items-center gap-2 px-3 py-1.5 rounded-full shadow-lg border border-white/20 transition-all duration-500 cursor-default ${getTimerColor()}`}
      >
        <Clock size={14} />
        <p className="text-xs font-mono font-bold tracking-tighter">{formatTime(timeLeft)}</p>
      </div>

      {/* ⚠️ MODAL DE AVISO */}
      {showWarning && (
        <div className="fixed inset-0 z-999 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-6 border border-slate-200 animate-in fade-in zoom-in duration-300">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mb-4">
                <TimerIcon className="w-8 h-8 text-amber-500 animate-pulse" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">Sessão Expirando</h2>
              <p className="text-slate-500 text-sm mb-6">
                Inatividade detectada. Sua sessão encerra em <span className="font-bold text-slate-900">{timeLeft}s</span>.
              </p>
              
              <div className="flex flex-col w-full gap-3">
                <button
                  onClick={resetTimer}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-md"
                >
                  <RefreshCw size={18} /> Continuar Trabalhando
                </button>
                <button
                  onClick={() => handleLogout()}
                  className="w-full bg-slate-50 text-slate-500 font-semibold py-3 rounded-xl hover:bg-red-50 hover:text-red-600 transition-all"
                >
                  Sair do Sistema
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SIDEBAR */}
      <aside className={`fixed md:static inset-y-0 left-0 z-30 w-64 bg-slate-900 text-slate-300 flex flex-col shadow-xl transform transition-transform duration-300 ease-in-out ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}>
        <div className="h-16 flex items-center justify-between md:justify-center px-4 md:px-0 border-b border-slate-800 bg-slate-950">
          <h1 className="text-xl font-bold text-blue-300 tracking-wide">INDÚSTRIA WEB</h1>
          <button onClick={() => setIsMobileMenuOpen(false)} className="md:hidden text-slate-400"><X size={24} /></button>
        </div>
        <nav className="flex-1 p-4 flex flex-col overflow-hidden">
          <div className="space-y-2 overflow-y-auto flex-1">
            <Link href="/dashboard" onClick={() => setIsMobileMenuOpen(false)} className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${pathname === "/dashboard" ? "bg-blue-600 text-white" : "hover:bg-slate-800 hover:text-white"}`}>
              <LayoutDashboard size={20} className={pathname === "/dashboard" ? "text-white" : "text-blue-400"} />
              <h1 className="font-medium">Visão Geral</h1>
            </Link>
            
            <div className="pt-6 pb-2 px-3"><p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Módulos</p></div>
            
            {menuItems.map((item) => {
              const active = isActive(item.href);
              return (
                <Link key={item.href} href={item.href} onClick={() => setIsMobileMenuOpen(false)} className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${active ? "bg-slate-800 text-white shadow-sm border-l-4 border-l-blue-500" : "hover:bg-slate-800 hover:text-white border-l-4 border-transparent"}`}>
                  <item.icon size={20} className={active ? item.color : "text-slate-400 group-hover:" + item.color} />
                  <h3 className="font-medium">{item.name}</h3>
                </Link>
              );
            })}
          </div>
          <div className="pt-4 mt-4 border-t border-slate-800">
            <button onClick={() => handleLogout()} className="flex w-full items-center gap-3 p-3 rounded-lg transition-colors text-red-400 hover:bg-slate-800 hover:text-red-300 group">
              <LogOut size={20} />
              <p className="font-medium group-hover:text-red-200 transition-colors">Sair do Sistema</p>
            </button>
          </div>
        </nav>
      </aside>

      {/* ÁREA PRINCIPAL */}
      <main className="flex-1 flex flex-col w-full min-w-0 overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-8 shadow-sm">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsMobileMenuOpen(true)} className="md:hidden text-slate-600"><Menu size={24} /></button>
            <h2 className="text-lg font-semibold text-slate-700 hidden md:block">Painel de Controle</h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-bold text-slate-700 leading-tight">{userData.nome}</p>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tighter">{userData.role}</p>
            </div>
            <div className="h-10 w-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold shadow-md">{userData.iniciais}</div>
          </div>
        </header>

        <div className="flex-1 overflow-auto bg-slate-50 p-4 md:p-8">
          {hasAccess() ? children : (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 bg-white rounded-2xl shadow-sm border border-slate-100 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mb-6"><Lock className="w-10 h-10 text-red-500" /></div>
              <h3 className="text-2xl font-bold text-slate-900 mb-2">Acesso Restrito</h3>
              <p className="text-slate-500 max-w-md mb-8">Seu perfil  não possui permissão para este módulo.</p>
              <Link href="/dashboard" className="bg-slate-900 text-white px-6 py-3 rounded-xl font-bold hover:bg-slate-800 transition-all">Voltar ao Início</Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}