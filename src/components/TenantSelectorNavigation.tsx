"use client";

import { Building2, ChevronDown } from "lucide-react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";

interface Props {
  tenants: { id: string, name: string }[];
  currentTenantId?: string | null;
}

export default function TenantSelectorNavigation({ tenants, currentTenantId }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);

  const handleSelect = (id: string | null) => {
    const params = new URLSearchParams(searchParams);
    if (id) {
      params.set("tenantId", id);
    } else {
      params.delete("tenantId");
    }
    router.push(`${pathname}?${params.toString()}`);
    setOpen(false);
  };

  const selected = (Array.isArray(tenants) ? tenants : []).find((t) => t.id === currentTenantId);

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="flex items-center gap-3 px-4 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-xl border border-white/20 rounded-3xl text-sm font-black text-white transition-all shadow-2xl min-w-[200px] group"
      >
        <Building2 className="w-4 h-4 text-indigo-400 shrink-0 group-hover:scale-110 transition-transform" />
        <span className="flex-1 text-left truncate italic uppercase tracking-wider text-xs">
          {selected ? selected.name : "TÜM ŞİRKETLER"}
        </span>
        <ChevronDown className={`w-3 h-3 text-indigo-300 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-3 z-[100] bg-slate-900 border border-slate-800 rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden min-w-[300px] animate-in fade-in zoom-in-95 duration-200">
          <button
            type="button"
            onClick={() => handleSelect(null)}
            className={`w-full flex items-center gap-3 px-6 py-2 text-xs text-left hover:bg-white/5 transition-colors border-b border-white/5 ${
              !currentTenantId ? "bg-indigo-600 text-white font-black" : "text-slate-400 font-bold"
            }`}
          >
            TÜM ŞİRKETLERİ GÖR
          </button>
          
          <div className="max-h-[300px] overflow-y-auto">
            {tenants.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelect(t.id)}
                className={`w-full flex items-center gap-3 px-6 py-1 text-xs text-left hover:bg-white/5 transition-colors ${
                  t.id === currentTenantId ? "bg-white/10 text-indigo-400 font-black" : "text-slate-300 font-bold"
                }`}
              >
                <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-[8px] font-black shrink-0 shadow-lg">
                  {t.name[0]}
                </div>
                <div>
                  <p className="leading-tight uppercase italic">{t.name}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
