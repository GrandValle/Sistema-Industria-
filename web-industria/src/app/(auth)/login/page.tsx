"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Shield,
  User,
  UserPlus,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  Loader2,
  Briefcase,
  ShieldAlert // <-- Ícone novo para a trava de segurança
} from "lucide-react";

import { api } from "@/services/api";

type Operador = {
  id: number;
  nmUsuario: string;
  blAtivo?: boolean;
};

const ROLES_DISPONIVEIS = [
  { label: "Operador Comum", value: "OPERADOR" },
  { label: "Administrador Geral", value: "ADMIN" },
  { label: "Apenas Galeria 1", value: "GALERIA_1" },
  { label: "Apenas Galeria 2", value: "GALERIA_2" },
  { label: "Apenas Galeria 3", value: "GALERIA_3" },
  { label: "Apenas Galeria 4", value: "GALERIA_4" },
  { label: "Apenas Galeria 5", value: "GALERIA_5" },
  { label: "Acesso Galerias 1 a 4", value: "GALERIAS_1_A_4" },
  { label: "Acesso Galerias 1 a 5", value: "GALERIAS_1_A_5" },
];

export default function LoginScreen() {
  const router = useRouter();

  const [modo, setModo] = useState<"selecionar" | "cadastrar">("selecionar");
  const [operadores, setOperadores] = useState<Operador[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [novoNome, setNovoNome] = useState("");
  const [senha, setSenha] = useState("");
  const [role, setRole] = useState("OPERADOR");
  
  // <-- NOVO: Estado para a senha master do servidor
  const [codigoAdmin, setCodigoAdmin] = useState(""); 

  const [loading, setLoading] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  // <-- NOVO: Verifica dinamicamente se o cargo precisa da senha
  const exigeSenhaAdmin = ["ADMIN", "GALERIAS_1_A_5", "GALERIA_5"].includes(role);

  useEffect(() => {
    const token = localStorage.getItem("@Industria:Token");
    if (token) {
      router.push("/dashboard");
    } else {
      carregarOperadores();
    }
  }, [router]);

  async function carregarOperadores() {
    try {
      setLoadingUsers(true);
      const response = await api.get("/auth/operadores");
      
      const operadoresAtivos = response.data
        .filter((op: Operador) => op.blAtivo !== false)
        .sort((a: Operador, b: Operador) => a.id - b.id);

      setOperadores(operadoresAtivos);
      
      if (operadoresAtivos.length > 0) {
        setSelectedId(operadoresAtivos[0].id.toString());
      } else {
        setSelectedId("");
      }
    } catch (error) {
      console.error("Erro ao carregar operadores:", error);
      setError("Não foi possível carregar a lista de operadores.");
    } finally {
      setLoadingUsers(false);
    }
  }

  async function handleAcao(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (senha.length < 3) {
      setError("A senha deve ter pelo menos 3 caracteres.");
      return;
    }

    setLoading(true);

    try {
      if (modo === "selecionar") {
        if (!selectedId) {
          setError("Selecione um operador.");
          setLoading(false);
          return;
        }

        const response = await api.post("/auth/app/login", {
          id: parseInt(selectedId),
          senha: senha,
        });

        const { token, usuario } = response.data;
        localStorage.setItem("@Industria:Token", token);
        localStorage.setItem("@Industria:User", JSON.stringify(usuario));
      } else {
        if (novoNome.trim() === "") {
          setError("Digite o nome para cadastrar.");
          setLoading(false);
          return;
        }

        // <-- NOVO: Impede de tentar criar sem o código se for cargo perigoso
        if (exigeSenhaAdmin && !codigoAdmin) {
          setError("O Código de Autorização é obrigatório para este nível de acesso.");
          setLoading(false);
          return;
        }

        // <-- NOVO: Envia a role e o masterPass para o back-end
        await api.post("/auth/app/cadastrar", {
          nome: novoNome.trim(),
          senha: senha,
          role: role,
          masterPass: codigoAdmin, 
        });

        setModo("selecionar");
        setSenha("");
        setCodigoAdmin(""); // Limpa o código depois de usar
        setRole("OPERADOR"); // Reseta o cargo
        await carregarOperadores();
        setLoading(false);
        return;
      }

      router.push("/dashboard");
    } catch (error: any) {
      const mensagemErro =
        error.response?.data?.error ||
        "Erro na autenticação. Verifique sua senha.";
      setError(mensagemErro);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-[#F8FAFC] p-4 sm:p-8 font-sans">
      <div className="w-full max-w-md transition-all duration-300">
        
        {/* Header Section */}
        <div className="flex flex-col items-center mb-6 sm:mb-8">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white flex items-center justify-center mb-4 sm:mb-5 shadow-sm border border-slate-100">
            <Shield className="w-8 h-8 sm:w-10 sm:h-10 text-slate-900" strokeWidth={1.5} />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 mb-1 sm:mb-2 tracking-tight text-center">
            Controle de Produção
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 text-center">
            Acesse com sua senha para iniciar
          </p>
        </div>

        {/* Form Section */}
        <div className="bg-white rounded-2xl p-5 sm:p-8 shadow-lg shadow-slate-200/50 border border-slate-100">
          
          {/* ABAS */}
          <div className="flex bg-slate-100 rounded-lg p-1 mb-6">
            <button
              type="button"
              onClick={() => {
                setModo("selecionar");
                setSenha("");
                setError("");
                setCodigoAdmin("");
              }}
              className={`flex-1 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold rounded-md transition-all truncate px-2 ${
                modo === "selecionar"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => {
                setModo("cadastrar");
                setSenha("");
                setError("");
              }}
              className={`flex-1 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold rounded-md transition-all truncate px-2 ${
                modo === "cadastrar"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Novo Cadastro
            </button>
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-5 text-center font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleAcao} className="space-y-3 sm:space-y-4 w-full">
            
            {/* CAMPO USUÁRIO */}
            {modo === "selecionar" ? (
              <div className="flex items-center border border-slate-200 rounded-xl px-3 sm:px-4 h-12 sm:h-14 bg-white focus-within:border-slate-900 focus-within:ring-1 focus-within:ring-slate-900 transition-all overflow-hidden">
                <User className="w-5 h-5 text-slate-400 mr-2 sm:mr-3 shrink-0" />
                {loadingUsers ? (
                  <div className="flex-1 flex items-center text-slate-400 text-sm truncate">
                    <Loader2 className="w-4 h-4 mr-2 animate-spin shrink-0" />
                    Carregando...
                  </div>
                ) : (
                  <select
                    className="flex-1 min-w-0 bg-transparent border-none outline-none text-slate-900 w-full appearance-none font-medium cursor-pointer text-base sm:text-sm truncate"
                    value={selectedId}
                    onChange={(e) => setSelectedId(e.target.value)}
                  >
                    {operadores.length === 0 && (
                      <option value="">Nenhum operador ativo</option>
                    )}
                    {operadores.map((op) => (
                      <option key={op.id} value={op.id}>
                        {op.id} - {op.nmUsuario}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ) : (
              <>
                <div className="flex items-center border border-slate-200 rounded-xl px-3 sm:px-4 h-12 sm:h-14 bg-white focus-within:border-slate-900 focus-within:ring-1 focus-within:ring-slate-900 transition-all overflow-hidden">
                  <UserPlus className="w-5 h-5 text-slate-400 mr-2 sm:mr-3 shrink-0" />
                  <input
                    type="text"
                   placeholder="Nome e Sobrenome do Operador"
                    className="flex-1 min-w-0 bg-transparent border-none outline-none text-slate-900 font-medium placeholder:text-slate-400 text-base sm:text-sm truncate"
                    value={novoNome}
                    onChange={(e) => setNovoNome(e.target.value)}
                  />
                </div>

                {/* SELECT DE CARGO */}
                <div className="flex items-center border border-slate-200 rounded-xl px-3 sm:px-4 h-12 sm:h-14 bg-white focus-within:border-slate-900 focus-within:ring-1 focus-within:ring-slate-900 transition-all overflow-hidden">
                  <Briefcase className="w-5 h-5 text-slate-400 mr-2 sm:mr-3 shrink-0" />
                  <select
                    className="flex-1 min-w-0 bg-transparent border-none outline-none text-slate-900 w-full appearance-none font-medium cursor-pointer text-base sm:text-sm truncate"
                    value={role}
                    onChange={(e) => {
                      setRole(e.target.value);
                      setCodigoAdmin(""); // Limpa a senha se trocar de cargo
                    }}
                  >
                    {ROLES_DISPONIVEIS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* <-- NOVO: CAMPO DE AUTORIZAÇÃO (SÓ APARECE SE FOR CARGO CRÍTICO) --> */}
                {exigeSenhaAdmin && (
                  <div className="flex items-center border border-amber-200 rounded-xl px-3 sm:px-4 h-12 sm:h-14 bg-amber-50 focus-within:border-amber-500 focus-within:ring-1 focus-within:ring-amber-500 transition-all overflow-hidden animate-in slide-in-from-top-2">
                    <ShieldAlert className="w-5 h-5 text-amber-500 mr-2 sm:mr-3 shrink-0" />
                    <input
                      type="password"
                      placeholder="Código de Autorização do Servidor"
                      className="flex-1 min-w-0 bg-transparent border-none outline-none text-slate-900 font-bold placeholder:text-amber-300 text-base sm:text-sm truncate"
                      value={codigoAdmin}
                      onChange={(e) => setCodigoAdmin(e.target.value)}
                    />
                  </div>
                )}
              </>
            )}

            {/* CAMPO SENHA */}
            <div className="flex items-center border border-slate-200 rounded-xl px-3 sm:px-4 h-12 sm:h-14 bg-white focus-within:border-slate-900 focus-within:ring-1 focus-within:ring-slate-900 transition-all overflow-hidden">
              <Lock className="w-5 h-5 text-slate-400 mr-2 sm:mr-3 shrink-0" />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Sua senha"
                className="flex-1 min-w-0 bg-transparent border-none outline-none text-slate-900 font-medium placeholder:text-slate-400 text-base sm:text-sm truncate"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="ml-2 focus:outline-none text-slate-400 hover:text-slate-600 transition-colors p-1"
                aria-label="Mostrar ou esconder senha"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading || loadingUsers}
              className="w-full bg-slate-900 text-white h-12 sm:h-14 rounded-xl flex items-center justify-center gap-2 mt-2 hover:bg-slate-800 transition-all disabled:opacity-70 disabled:cursor-not-allowed font-bold text-sm sm:text-base"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin shrink-0" />
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <p className="truncate">
                    {modo === "selecionar" ? "Confirmar Entrada" : "Cadastrar Operador"}
                  </p>
                </>
              )}
            </button>
          </form>
        </div>

        <div className="mt-6 sm:mt-8 text-center">
          <p className="text-[10px] sm:text-xs text-slate-400 font-medium tracking-wide">
            ID DA SESSÃO: {selectedId || "---"}
          </p>
        </div>
      </div>
    </div>
  );
}