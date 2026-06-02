"use client";

import React from "react";
import { 
  Database, 
  Microscope, 
  Droplet, 
  FileText, 
  Settings, 
  ArrowUpRight,
  CircleCheck
} from "lucide-react";
import Link from "next/link";

const cards = [
  {
    title: "Estoque Real RM",
    description: "Consulta de Saldo físico e financeiro.",
    icon: <Database className="text-blue-500" size={28} />,
    href: "/dashboard/gallery-five/estoque",
    status: "Online",
    color: "hover:border-blue-500"
  },
 
 
];

export default function GalleryFivePage() {
  return (
    <div className="space-y-8">
      {/* Header da Página */}
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-black text-slate-800 tracking-tight">
          GALLERY <span className="text-blue-600">FIVE</span>
        </h1>
        <p className="text-slate-500 font-medium">Centro de comando e monitoramento técnico.</p>
      </div>

      {/* Grid dos 5 Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
        {cards.map((card, index) => (
          <Link 
            key={index} 
            href={card.href}
            className={`group bg-white p-6 rounded-2xl border border-slate-200 shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-1 ${card.color} border-b-4`}
          >
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-slate-50 rounded-xl group-hover:scale-110 transition-transform">
                {card.icon}
              </div>
              <ArrowUpRight size={18} className="text-slate-300 group-hover:text-slate-900 transition-colors" />
            </div>

            <h3 className="text-lg font-black text-slate-800 mb-2 uppercase tracking-tight">
              {card.title}
            </h3>
            
            <p className="text-sm text-slate-500 leading-relaxed mb-6 h-12 overflow-hidden">
              {card.description}
            </p>

            <div className="flex items-center gap-2 mt-auto">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Status: {card.status}
              </span>
            </div>
          </Link>
        ))}
      </div>

      {/* Seção de Monitor de Integridade */}
      <div className="bg-slate-900 rounded-2xl p-6 text-white overflow-hidden relative">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-500/20 rounded-full">
              <CircleCheck className="text-blue-400" size={24} />
            </div>
            <div>
              <p className="text-sm font-bold text-blue-300 uppercase tracking-widest">Sincronização de Dados</p>
              <p className="text-slate-400 text-xs">Todos os bancos de dados estão operando normalmente.</p>
            </div>
          </div>
          
          <div className="flex gap-4">
            <div className="px-4 py-2 bg-slate-800 rounded-lg border border-slate-700">
              <p className="text-[10px] font-bold text-slate-500 uppercase">MySQL Industria</p>
              <p className="text-sm font-black text-emerald-400">ESTÁVEL</p>
            </div>
            <div className="px-4 py-2 bg-slate-800 rounded-lg border border-slate-700">
              <p className="text-[10px] font-bold text-slate-500 uppercase">SQL Server RM</p>
              <p className="text-sm font-black text-emerald-400">ESTÁVEL</p>
            </div>
          </div>
        </div>
        
        {/* Detalhe estético no fundo */}
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-blue-500/10 rounded-full blur-3xl" />
      </div>
    </div>
  );
}