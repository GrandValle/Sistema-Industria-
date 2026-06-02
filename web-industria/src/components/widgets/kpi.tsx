export function KpiCard({
    title,
    value,
    icon,
  }: {
    title: string;
    value: string;
    icon: React.ReactNode;
  }) {
    return (
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between h-full">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
            {title}
          </span>
          <div className="p-2 bg-slate-50 rounded-lg">{icon}</div>
        </div>
        <p className="text-xl font-black text-slate-800 truncate">{value}</p>
      </div>
    );
  }