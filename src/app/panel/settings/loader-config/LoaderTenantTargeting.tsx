"use client";

import { clsx } from "clsx";
import { Building2, CheckSquare, Square, Users } from "lucide-react";
import TenantSelector from "@/components/TenantSelector";

export type LoaderApplyMode = "single" | "selected" | "all";

type TenantRow = { id: string; name: string };

export default function LoaderTenantTargeting({
  tenants,
  applyMode,
  onApplyModeChange,
  selectedTenantId,
  onSelectedTenantIdChange,
  selectedTenantIds,
  onToggleTenant,
  onSelectAll,
  onClearSelection,
}: {
  tenants: TenantRow[];
  applyMode: LoaderApplyMode;
  onApplyModeChange: (mode: LoaderApplyMode) => void;
  selectedTenantId: string;
  onSelectedTenantIdChange: (id: string) => void;
  selectedTenantIds: string[];
  onToggleTenant: (id: string) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
}) {
  const modes: { id: LoaderApplyMode; label: string; desc: string }[] = [
    { id: "single", label: "Tek Şirket", desc: "Seçili şirketin ayarlarını düzenle" },
    { id: "selected", label: "Seçili Şirketler", desc: "Birden fazla şirkete aynı ayarı uygula" },
    { id: "all", label: "Tüm Şirketler", desc: "Kayıtlı tüm şirketlere uygula" },
  ];

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-100 dark:border-white/5 shadow-sm space-y-4">
      <div className="flex items-center gap-2">
        <Users className="w-4 h-4 text-indigo-600" />
        <h3 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-wide">
          Hedef Şirketler
        </h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
        {modes.map((mode) => (
          <button
            key={mode.id}
            type="button"
            onClick={() => onApplyModeChange(mode.id)}
            className={clsx(
              "text-left p-3 rounded-2xl border transition-all",
              applyMode === mode.id
                ? "border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/20 shadow-sm"
                : "border-slate-100 dark:border-white/5 hover:border-slate-200"
            )}
          >
            <p className="text-xs font-black text-slate-800 dark:text-white">{mode.label}</p>
            <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">{mode.desc}</p>
          </button>
        ))}
      </div>

      {applyMode === "single" && (
        <div className="space-y-2">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
            Şirket
          </label>
          <TenantSelector
            variant="dark"
            tenants={tenants}
            selectedTenantId={selectedTenantId || null}
            onSelect={(id) => onSelectedTenantIdChange(id || "")}
            showAllOption={false}
            placeholder="Şirket seçin..."
            fullWidth
          />
        </div>
      )}

      {applyMode === "selected" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold text-slate-500">
              {selectedTenantIds.length} / {tenants.length} şirket seçili
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onSelectAll}
                className="text-[10px] font-black uppercase text-indigo-600 hover:underline"
              >
                Tümünü Seç
              </button>
              <button
                type="button"
                onClick={onClearSelection}
                className="text-[10px] font-black uppercase text-slate-400 hover:underline"
              >
                Temizle
              </button>
            </div>
          </div>
          <div className="max-h-48 overflow-y-auto custom-scrollbar space-y-1.5 border border-slate-100 dark:border-white/5 rounded-2xl p-2">
            {tenants.map((t) => {
              const checked = selectedTenantIds.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onToggleTenant(t.id)}
                  className={clsx(
                    "w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left transition-colors",
                    checked
                      ? "bg-indigo-50 dark:bg-indigo-950/30"
                      : "hover:bg-slate-50 dark:hover:bg-white/[0.03]"
                  )}
                >
                  {checked ? (
                    <CheckSquare className="w-4 h-4 text-indigo-600 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-300 shrink-0" />
                  )}
                  <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                    {t.name}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-[10px] text-amber-600 dark:text-amber-400 leading-relaxed">
            Çoklu modda mevcut ayarlar yüklenmez; ekrandaki tasarım seçili şirketlere aynen uygulanır.
          </p>
        </div>
      )}

      {applyMode === "all" && (
        <p className="text-[11px] text-slate-500 bg-slate-50 dark:bg-white/[0.02] rounded-xl p-3 border border-slate-100 dark:border-white/5">
          Kaydettiğiniz yükleyici ayarları veritabanındaki <strong>tüm şirketlere</strong>,{" "}
          <strong>sistem varsayılanlarına (SYSTEM)</strong> ve süper admin oturumuna uygulanır.
        </p>
      )}
    </div>
  );
}
