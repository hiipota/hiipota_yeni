"use client";

import { Plus, ShieldCheck, History } from "lucide-react";

interface Props {
  tenantId?: string;
  types: any[];
  onAdd: (type?: any) => void;
  onRefresh: () => void;
}

export default function LeaveTypesView({ tenantId, types, onAdd, onRefresh }: Props) {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tighter italic">İzin Politikaları</h3>
        <button onClick={() => onAdd()} className="px-8 py-4 bg-indigo-600 text-white rounded-2xl text-[11px] font-black uppercase italic shadow-xl shadow-indigo-600/30 flex items-center gap-3">
          <Plus className="w-4 h-4" /> Yeni Tür Ekle
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {types.map((type, i) => (
          <div key={i} className="bg-white dark:bg-white/5 p-8 rounded-[2.5rem] border border-slate-100 dark:border-white/10 shadow-sm hover:shadow-xl transition-all group relative">
             {type.isLegalLocked && <ShieldCheck className="absolute top-6 right-6 w-4 h-4 text-indigo-500" />}
             <div className="w-12 h-12 rounded-2xl mb-6 shadow-lg" style={{ backgroundColor: type.color || '#4f46e5' }} />
             <h4 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tighter italic mb-2">{type.name}</h4>
             <div className="flex items-center gap-4 text-[10px] font-black uppercase italic text-slate-400">
                <span>{type.maxDaysPerYear || "Sınırsız"} Gün</span>
                <span className={type.isActive ? "text-emerald-500" : "text-rose-500"}>{type.isActive ? "Aktif" : "Pasif"}</span>
             </div>
             <div className="mt-8 pt-6 border-t border-slate-50 dark:border-white/5 flex gap-2">
                <button onClick={() => onAdd(type)} className="flex-1 py-3 bg-slate-50 dark:bg-white/5 text-slate-600 dark:text-slate-400 rounded-xl text-[10px] font-black uppercase italic hover:bg-slate-100 transition-all">Düzenle</button>
                <button 
                  onClick={async () => {
                    if (confirm("Bu izin türünü arşivlemek istediğinize emin misiniz?")) {
                      await fetch("/api/leave/types", { method: "PATCH", body: JSON.stringify({ id: type.id, status: "ARCHIVED" }) });
                      onRefresh();
                    }
                  }}
                  className="p-3 bg-rose-50 dark:bg-rose-500/10 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all"
                >
                  <History className="w-4 h-4" />
                </button>
             </div>
          </div>
        ))}
      </div>
    </div>
  );
}
