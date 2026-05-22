"use client";

import { useState, useEffect } from "react";
import { Building2, ChevronDown } from "lucide-react";
import { useSession } from "next-auth/react";

interface Tenant {
  id: string;
  name: string;
  slug: string;
}

interface Props {
  selectedTenantId: string | null;
  onSelect: (tenantId: string | null) => void;
  className?: string;
  fullWidth?: boolean;
}

export default function TenantSelector({ selectedTenantId, onSelect, className = "", fullWidth = false }: Props) {
  const { data: session } = useSession();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [open, setOpen] = useState(false);
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";

  useEffect(() => {
    if (!isSuperAdmin) return;
    fetch("/api/admin/tenants")
      .then((r) => r.json())
      .then((d) => {
        setTenants(d.tenants ?? []);
      });
  }, [isSuperAdmin]);

  if (!isSuperAdmin) return null;

  const selected = selectedTenantId === "all" ? { name: "Tüm Şirketler" } : tenants.find((t) => t.id === selectedTenantId);

  return (
    <div className={`relative ${fullWidth ? "w-full" : ""} ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={`flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 transition-all shadow-sm ${fullWidth ? "w-full" : "min-w-[200px]"}`}
      >
        <Building2 className="w-4 h-4 text-blue-500 shrink-0" />
        <span className="flex-1 text-left truncate">
          {selected ? selected.name : "Şirket seçin..."}
        </span>
        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className={`absolute top-full left-0 mt-1 z-50 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden ${fullWidth ? "w-full" : "min-w-[240px]"}`}>
          <button
            type="button"
            onClick={() => { onSelect("all"); setOpen(false); }}
            className={`w-full flex items-center gap-2.5 px-4 py-3 text-sm text-left hover:bg-blue-50 transition-colors ${
              selectedTenantId === "all" ? "bg-blue-50 text-blue-700 font-semibold" : "text-slate-700"
            }`}
          >
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-[10px] font-black shrink-0">
              T
            </div>
            <div>
              <p className="font-medium leading-tight">Tüm Şirketler</p>
              <p className="text-xs text-slate-400">Tüm şirketlerin ortak envanteri</p>
            </div>
          </button>

          {tenants.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => { onSelect(t.id); setOpen(false); }}
              className={`w-full flex items-center gap-2.5 px-4 py-3 text-sm text-left hover:bg-blue-50 transition-colors ${
                t.id === selectedTenantId ? "bg-blue-50 text-blue-700 font-semibold" : "text-slate-700"
              }`}
            >
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-[10px] font-black shrink-0">
                {t.name[0]}
              </div>
              <div>
                <p className="font-medium leading-tight">{t.name}</p>
                <p className="text-xs text-slate-400">{t.slug}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
