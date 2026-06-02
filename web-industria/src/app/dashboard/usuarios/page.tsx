"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Users,
  UserCog,
  ShieldCheck,
  User as UserIcon,
  Search,
  RefreshCw,
  Loader2,
  X,
  CheckCircle2,
  ShieldAlert,
  AlertTriangle,
  Power,
} from "lucide-react";
import { api } from "@/services/api";

interface Usuario {
  id: number;
  nmUsuario: string;
  role: string;
  blAtivo: boolean;
}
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

export default function UsuariosPage() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<Usuario | null>(null);
  const [newRole, setNewRole] = useState("");
  const [masterPass, setMasterPass] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get("/auth/usuarios");
      setUsuarios(response.data);
    } catch (error) {
      console.error("Erro ao carregar usuários:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleOpenModal = (user: Usuario) => {
    setSelectedUser(user);
    setNewRole(user.role);
    setMasterPass("");
    setMessage({ text: "", type: "" });
    setIsModalOpen(true);
  };

  const handleSaveRole = async () => {
    if (!selectedUser) return;

    try {
      setIsSaving(true);
      setMessage({ text: "", type: "" });

      await api.patch(`/auth/usuarios/${selectedUser.id}/role`, {
        role: newRole,
        masterPass: masterPass,
      });

      setMessage({
        text: "Permissão atualizada com sucesso!",
        type: "success",
      });

      setTimeout(() => {
        setIsModalOpen(false);
        fetchUsers();
      }, 1500);
    } catch (error: any) {
      const msg = error.response?.data?.error || "Erro ao salvar alteração.";
      setMessage({ text: msg, type: "error" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleAtivo = async (user: Usuario) => {
    try {
      setUsuarios((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, blAtivo: !u.blAtivo } : u)),
      );

      await api.patch(`/auth/usuarios/${user.id}/status`);
    } catch (error) {
      console.error("Erro ao alterar status:", error);

      setUsuarios((prev) =>
        prev.map((u) =>
          u.id === user.id ? { ...u, blAtivo: user.blAtivo } : u,
        ),
      );
      alert("Erro ao alterar status do usuário.");
    }
  };

  const requiresMaster = ["ADMIN", "GALERIAS_1_A_5", "GALERIA_5"].includes(
    newRole,
  );

  const filteredUsers = usuarios.filter(
    (u) =>
      u.nmUsuario.toLowerCase().includes(busca.toLowerCase()) ||
      u.role.toLowerCase().includes(busca.toLowerCase()),
  );
  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-700">
        {/* CABEÇALHO */}
        <div className="relative overflow-hidden rounded-3xl bg-white border border-slate-200 shadow-sm p-6 md:p-8">
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-100 rounded-full blur-3xl -mr-32 -mt-32 opacity-50" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-100 rounded-full blur-3xl -ml-32 -mb-32 opacity-50" />

          <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-indigo-600 rounded-2xl text-white shadow-md">
                <UserCog size={24} />
              </div>
              <div className="space-y-1">
                <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-800">
                  Gerenciamento de Equipe
                </h1>
                <p className="text-slate-500 text-xs md:text-sm font-bold uppercase tracking-widest flex items-center gap-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Controle de acessos e permissões
                </p>
              </div>
            </div>

            <button
              onClick={fetchUsers}
              disabled={loading}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-sm hover:bg-slate-50 hover:text-indigo-600 transition-all shadow-sm active:scale-95 disabled:opacity-50 w-full md:w-auto justify-center"
            >
              <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
              Sincronizar Dados
            </button>
          </div>
        </div>

        {/* ESTATÍSTICAS RÁPIDAS */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 text-center flex flex-col items-center justify-center gap-2 transition-transform hover:-translate-y-1">
            <p className="text-indigo-600 text-xs uppercase tracking-widest font-black flex items-center gap-1.5">
              <UserIcon size={14} /> Total
            </p>
            <p className="text-4xl font-black text-slate-800">
              {usuarios.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 text-center flex flex-col items-center justify-center gap-2 transition-transform hover:-translate-y-1">
            <p className="text-emerald-600 text-xs uppercase tracking-widest font-black flex items-center gap-1.5">
              <CheckCircle2 size={14} /> Ativos
            </p>
            <p className="text-4xl font-black text-slate-800">
              {usuarios.filter((u) => u.blAtivo).length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 text-center flex flex-col items-center justify-center gap-2 transition-transform hover:-translate-y-1">
            <p className="text-amber-600 text-xs uppercase tracking-widest font-black flex items-center gap-1.5">
              <Power size={14} /> Inativos
            </p>
            <p className="text-4xl font-black text-slate-800">
              {usuarios.filter((u) => !u.blAtivo).length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 text-center flex flex-col items-center justify-center gap-2 transition-transform hover:-translate-y-1">
            <p className="text-rose-600 text-xs uppercase tracking-widest font-black flex items-center gap-1.5">
              <ShieldCheck size={14} /> Admins
            </p>
            <p className="text-4xl font-black text-slate-800">
              {usuarios.filter((u) => u.role === "ADMIN").length}
            </p>
          </div>
        </div>

        {/* BARRA DE BUSCA */}
        <div className="relative group bg-white rounded-2xl border border-slate-200 shadow-sm p-2 flex items-center transition-all focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-400">
          <div className="pl-4 pr-2">
            <Search
              className="text-slate-400 group-focus-within:text-indigo-500 transition-colors"
              size={20}
            />
          </div>
          <input
            type="text"
            placeholder="Buscar por nome ou cargo..."
            className="w-full py-3 bg-transparent border-none outline-none text-slate-700 placeholder:text-slate-400 font-bold text-sm"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
          {busca && (
            <button
              onClick={() => setBusca("")}
              className="pr-4 pl-2 text-slate-400 hover:text-rose-500 transition-colors"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* GRID DE CARDS */}
        {loading && usuarios.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 bg-white rounded-3xl border border-slate-200 shadow-sm">
            <div className="p-4 rounded-2xl bg-indigo-50">
              <Loader2 className="animate-spin text-indigo-600" size={32} />
            </div>
            <p className="text-slate-500 font-bold uppercase tracking-widest text-sm">
              Carregando membros...
            </p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col items-center gap-3">
            <UserIcon size={48} className="text-slate-300" />
            <p className="text-slate-500 font-bold uppercase tracking-widest">
              Nenhum usuário encontrado.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredUsers.map((user) => (
              <div
                key={user.id}
                className={`group relative rounded-3xl bg-white border shadow-sm overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${
                  !user.blAtivo
                    ? "opacity-60 grayscale-50 border-slate-200"
                    : "border-slate-200 hover:border-indigo-200"
                }`}
              >
                {/* Faixa superior decorativa para admins */}
                {user.role === "ADMIN" && user.blAtivo && (
                  <div className="absolute top-0 left-0 right-0 h-1.5 bg-linear-to-r from-rose-500 to-indigo-500" />
                )}

                <div className="p-6 space-y-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                      {/* Avatar */}
                      <div
                        className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-inner shrink-0 ${
                          !user.blAtivo
                            ? "bg-slate-400"
                            : user.role === "ADMIN"
                              ? "bg-linear-to-br from-rose-500 to-indigo-600"
                              : "bg-linear-to-br from-indigo-400 to-indigo-600"
                        }`}
                      >
                        {user.nmUsuario.substring(0, 2).toUpperCase()}
                      </div>

                      <div className="flex flex-col min-w-0">
                        <h3
                          className={`font-black text-lg truncate ${!user.blAtivo ? "line-through text-slate-400" : "text-slate-800 group-hover:text-indigo-700 transition-colors"}`}
                          title={user.nmUsuario}
                        >
                          {user.nmUsuario}
                        </h3>
                        <div className="mt-1.5 flex flex-wrap gap-2">
                          {user.role === "ADMIN" ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-rose-50 text-rose-600 border border-rose-100">
                              <ShieldCheck size={10} /> ADMIN
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-600 border border-emerald-100">
                              <UserIcon size={10} /> OPERADOR
                            </span>
                          )}
                          {!user.blAtivo && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-slate-100 text-slate-500 border border-slate-200">
                              INATIVO
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4 border-t border-slate-100">
                    <button
                      onClick={() => handleToggleAtivo(user)}
                      className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-[11px] uppercase tracking-wider transition-all ${
                        user.blAtivo
                          ? "bg-white text-rose-600 hover:bg-rose-50 border border-rose-200"
                          : "bg-white text-emerald-600 hover:bg-emerald-50 border border-emerald-200"
                      }`}
                    >
                      <Power size={14} />
                      {user.blAtivo ? "Desativar" : "Reativar"}
                    </button>

                    <button
                      onClick={() => handleOpenModal(user)}
                      disabled={!user.blAtivo}
                      className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 hover:text-indigo-700 rounded-xl font-bold text-[11px] uppercase tracking-wider text-slate-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-slate-50 disabled:hover:text-slate-600 disabled:hover:border-slate-200"
                    >
                      <UserCog size={14} /> Editar Nível
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* MODAL DE EDIÇÃO DE CARGO */}
        {isModalOpen && selectedUser && (
          <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
              {/* Header do Modal */}
              <div className="px-6 py-5 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl">
                    <ShieldAlert size={20} />
                  </div>
                  <div>
                    <h2 className="font-black text-slate-800 text-lg uppercase tracking-tight">
                      Alterar Permissão
                    </h2>
                    <p
                      className="text-slate-500 text-xs font-bold truncate max-w-50"
                      title={selectedUser.nmUsuario}
                    >
                      {selectedUser.nmUsuario}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => !isSaving && setIsModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Corpo do Modal */}
              <div className="p-6 space-y-6">
                {/* Seletor de Cargo */}
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">
                    Nível de Acesso (Role)
                  </label>
                  <select
                    disabled={isSaving}
                    className="w-full p-4 bg-white border-2 border-slate-100 rounded-xl outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 text-slate-800 font-bold text-sm cursor-pointer transition-all"
                    value={newRole}
                    onChange={(e) => {
                      setNewRole(e.target.value);
                      setMasterPass("");
                    }}
                  >
                    {ROLES_DISPONIVEIS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Input de Senha Master (Condicional) */}
                {requiresMaster && (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-3 animate-in slide-in-from-top-2 duration-200">
                    <div className="flex items-center gap-2 text-amber-700">
                      <ShieldCheck size={16} />
                      <span className="text-[10px] font-black uppercase tracking-widest">
                        Confirmação de Segurança
                      </span>
                    </div>
                    <p className="text-xs font-medium text-amber-800/80">
                      Promover usuários a <strong>ADMIN</strong> exige
                      confirmação. Digite sua senha atual para continuar.
                    </p>
                    <input
                      type="password"
                      disabled={isSaving}
                      placeholder="Sua senha..."
                      className="w-full p-3.5 bg-white border border-amber-200 rounded-xl outline-none focus:border-amber-400 focus:ring-4 focus:ring-amber-500/10 text-slate-800 font-medium placeholder:text-slate-300 transition-all"
                      value={masterPass}
                      onChange={(e) => setMasterPass(e.target.value)}
                    />
                  </div>
                )}

                {/* Mensagens de Sucesso/Erro */}
                {message.text && (
                  <div
                    className={`p-4 rounded-xl flex items-center gap-3 animate-in fade-in duration-200 ${
                      message.type === "success"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-rose-50 text-rose-700 border border-rose-200"
                    }`}
                  >
                    {message.type === "success" ? (
                      <CheckCircle2 size={18} className="shrink-0" />
                    ) : (
                      <AlertTriangle size={18} className="shrink-0" />
                    )}
                    <span className="text-xs font-bold leading-snug">
                      {message.text}
                    </span>
                  </div>
                )}

                {/* Botões de Ação */}
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setIsModalOpen(false)}
                    disabled={isSaving}
                    className="flex-1 py-3.5 rounded-xl font-black text-xs uppercase tracking-wider text-slate-500 hover:bg-slate-100 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleSaveRole}
                    disabled={isSaving || (requiresMaster && !masterPass)}
                    className={`flex-[1.5] py-3.5 rounded-xl font-black text-xs uppercase tracking-wider text-white flex items-center justify-center gap-2 shadow-md transition-all ${
                      isSaving || (requiresMaster && !masterPass)
                        ? "bg-indigo-300 cursor-not-allowed shadow-none"
                        : "bg-indigo-600 hover:bg-indigo-700 active:scale-95"
                    }`}
                  >
                    {isSaving ? (
                      <Loader2 className="animate-spin" size={16} />
                    ) : (
                      "Salvar Alteração"
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
