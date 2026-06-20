"use client";

import { clsx } from "clsx";
import { Building2, Globe2 } from "lucide-react";
import TenantSelector from "@/components/TenantSelector";
import { useMailStudioScope } from "@/components/mail/mail-studio-scope";

export default function MailStudioScopeBar() {
  const scope = useMailStudioScope();
  if (!scope?.isSuperAdmin) return null;

  const { scopeMode, setScopeMode, selectedCompanyId, setCompanyId, tenants, effectiveTenantId } =
    scope;

  return (
    <div className="bg-slate-900 rounded-2xl p-4 shadow-lg space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-indigo-300">
            Süper Admin — Yönetim Kapsamı
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            Sistem varsayılanlarını düzenleyin veya bir şirket seçerek onun adına işlem yapın.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setScopeMode("system")}
            className={clsx(
              "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all border",
              scopeMode === "system"
                ? "bg-indigo-600 text-white border-indigo-500 shadow-md"
                : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
            )}
          >
            <Globe2 className="w-4 h-4" />
            Sistem Varsayılanları
          </button>
          <button
            type="button"
            onClick={() => setScopeMode("company")}
            className={clsx(
              "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all border",
              scopeMode === "company"
                ? "bg-emerald-600 text-white border-emerald-500 shadow-md"
                : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
            )}
          >
            <Building2 className="w-4 h-4" />
            Şirket Adına Yönet
          </button>
        </div>
      </div>

      {scopeMode === "company" && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2 border-t border-white/10">
          <p className="text-xs font-semibold text-emerald-300 shrink-0">Hedef şirket:</p>
          <div className="min-w-[240px] sm:max-w-xs">
            <TenantSelector
              variant="dark"
              tenants={tenants}
              selectedTenantId={selectedCompanyId}
              onSelect={setCompanyId}
              showAllOption={false}
              placeholder="Şirket seçin…"
              fullWidth
            />
          </div>
          {!selectedCompanyId && (
            <p className="text-xs text-amber-300">Devam etmek için bir şirket seçin.</p>
          )}
        </div>
      )}

      {scopeMode === "system" && (
        <p className="text-xs text-indigo-200/80 pt-1 border-t border-white/10">
          Yeni şirketler özelleştirme yapmadıkça bu varsayılan şablon ve tetik kurallarını kullanır.
        </p>
      )}

      {scopeMode === "company" && selectedCompanyId && (
        <p className="text-xs text-emerald-200/90 pt-1 border-t border-white/10">
          <strong>{scope.selectedCompanyName}</strong> adına düzenliyorsunuz — kayıtlar yalnızca bu
          şirketi etkiler.
        </p>
      )}

      <span className="sr-only">{effectiveTenantId}</span>
    </div>
  );
}
