"use client";

import React, { useState, useEffect } from "react";
import {
  FileDown,
  Eye,
  RefreshCw,
  Calendar,
  User,
  ShieldAlert,
  FileText,
  FileSpreadsheet,
} from "lucide-react";
import { api } from "@/services/api";
import { useUsers } from "@/hooks/useUsers";

interface RelatorioLog {
  id: number;
  destino: string;
  criadoEm: string;
  usuarioId: number;
  modulo: string;
  arquivoBase64: any;
  extensao: string | null;
}

export default function HistoricoRelatorios({ modulo }: { modulo: string }) {
  const [logs, setLogs] = useState<RelatorioLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [isProcessingId, setIsProcessingId] = useState<number | null>(null);

  const { getUsername, loadingUsers } = useUsers();

  const carregarHistorico = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/reports?modulo=${modulo}`);
      setLogs(res.data);
    } catch (err) {
      console.error("Erro ao carregar histórico:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarHistorico();
  }, [modulo]);

  const detectType = (log: RelatorioLog): "PDF" | "EXCEL" | "DESCONHECIDO" => {
    // 1. Tenta pela nova coluna do banco (mais rápido)
    if (log.extensao === "xlsx") return "EXCEL";
    if (log.extensao === "pdf") return "PDF";

    // 2. Plano B: Se o registro for antigo (extensao null), checa os bytes
    try {
      const rawData = log.arquivoBase64;
      if (!rawData) return "DESCONHECIDO";

      let uint8Array: Uint8Array;
      if (typeof rawData === "object") {
        const bytes = rawData.data ? rawData.data : Object.values(rawData);
        uint8Array = new Uint8Array(bytes as number[]);
      } else {
        return "DESCONHECIDO";
      }

      const isPDF = uint8Array[0] === 0x25 && uint8Array[1] === 0x50;
      const isExcel = uint8Array[0] === 0x50 && uint8Array[1] === 0x4b;

      if (isPDF) return "PDF";
      if (isExcel) return "EXCEL";
    } catch {
      return "DESCONHECIDO";
    }
    return "DESCONHECIDO";
  };

  const handleAcaoRelatorio = async (
    log: RelatorioLog,
    acao: "VISUALIZAR" | "BAIXAR",
  ) => {
    const senhaDigitada = prompt(
      `🔒 ACESSO RESTRITO - UNIDADE ${log.destino}\nDigite a senha:`,
    );
    if (senhaDigitada !== "123") {
      alert("❌ Senha incorreta!");
      return;
    }

    setIsProcessingId(log.id);

    try {
      const res = await api.get(`/reports/${log.id}`);
      const rawData = res.data.arquivoBase64;

      let uint8Array: Uint8Array;
      if (rawData && typeof rawData === "object") {
        const bytes = rawData.data ? rawData.data : Object.values(rawData);
        uint8Array = new Uint8Array(bytes as number[]);
      } else if (typeof rawData === "string") {
        const base64Limpo = rawData.includes(",")
          ? rawData.split(",")[1]
          : rawData;
        const binaryString = atob(base64Limpo.trim());
        uint8Array = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          uint8Array[i] = binaryString.charCodeAt(i);
        }
      } else {
        throw new Error("Erro de formato.");
      }

      const tipo =
        uint8Array[0] === 0x50 && uint8Array[1] === 0x4b ? "xlsx" : "pdf";
      const mimeType =
        tipo === "xlsx"
          ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          : "application/pdf";

      const blob = new Blob([uint8Array as any], { type: mimeType });
      const blobUrl = URL.createObjectURL(blob);

      if (acao === "VISUALIZAR") {
        window.open(blobUrl, "_blank");
      } else {
        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = `Laudo_${log.destino}_ID${log.id}.${tipo}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }

      // Limpeza de memória
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
    } catch (err) {
      console.error(err);
      alert("❌ Erro ao extrair arquivo.");
    } finally {
      setIsProcessingId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-4 bg-slate-50 border-b flex justify-between items-center text-black">
        <h3 className="font-bold text-slate-700 flex items-center gap-2">
          <History size={18} className="text-blue-500" /> Histórico de Laudos
        </h3>
        <button
          onClick={carregarHistorico}
          className="p-2 hover:bg-slate-200 rounded-lg transition-colors"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : "text-slate-500"}
          />
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-900">
            <tr className="text-[10px] uppercase font-bold text-white">
              <th className="px-6 py-4">Data / Hora</th>
              <th className="px-6 py-4">Formato</th>
              <th className="px-6 py-4">Emitido por</th>
              <th className="px-6 py-4">Unidade</th>
              <th className="px-6 py-4 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm text-black">
            {logs.length === 0 && !loading ? (
              <tr>
                <td
                  colSpan={5}
                  className="text-center py-10 text-slate-400 font-medium italic uppercase tracking-widest"
                >
                  Nenhum registro encontrado
                </td>
              </tr>
            ) : (
              logs.map((log) => {
                const tipo = detectType(log);
                const isExcel = tipo === "EXCEL";

                return (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-50/50 transition-colors border-b border-slate-100 last:border-0"
                  >
                    <td className="px-6 py-4 font-medium text-slate-700">
                      {new Date(log.criadoEm).toLocaleString("pt-BR")}
                    </td>

                    <td className="px-6 py-4 text-black">
                      {isExcel ? (
                        <div className="flex items-center gap-2 text-emerald-600 bg-emerald-50 w-fit px-2 py-1 rounded-md border border-emerald-100">
                          <FileSpreadsheet size={14} />
                          <span className="text-[10px] font-black">EXCEL</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-rose-600 bg-rose-50 w-fit px-2 py-1 rounded-md border border-rose-100">
                          <FileText size={14} />
                          <span className="text-[10px] font-black">PDF</span>
                        </div>
                      )}
                    </td>

                    <td className="px-6 py-4 font-bold text-slate-600">
                      {loadingUsers ? "..." : getUsername(log.usuarioId)}
                    </td>

                    <td className="px-6 py-4 font-black text-blue-600 uppercase text-[10px]">
                      {log.destino}
                    </td>

                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2 text-black">
                        {!isExcel && (
                          <button
                            onClick={() =>
                              handleAcaoRelatorio(log, "VISUALIZAR")
                            }
                            className="p-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-600 hover:text-white transition-all shadow-sm group"
                            title="Visualizar PDF"
                          >
                            <Eye size={16} />
                          </button>
                        )}

                        <button
                          onClick={() => handleAcaoRelatorio(log, "BAIXAR")}
                          className="p-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-800 hover:text-white transition-all shadow-sm"
                          title={isExcel ? "Baixar Planilha" : "Baixar PDF"}
                        >
                          <FileDown size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function History(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M12 7v5l4 2" />
    </svg>
  );
}
