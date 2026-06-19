"use client";

import { useState, useEffect, useCallback } from "react";
import { Building2, ChevronDown } from "lucide-react";
import { useSession } from "next-auth/react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { isAllTenantsFilter } from "@/lib/tenant-filter";

interface Tenant {
  id: string;
  name: string;
  slug?: string;
}

interface Props {
  selectedTenantId: string | null;
  onSelect?: (tenantId: string | null) => void;
  syncToUrl?: boolean;
  urlParam?: string;
  className?: string;
  fullWidth?: boolean;
  variant?: "light" | "dark" | "banner";
  tenants?: Tenant[];
  allLabel?: string;
  showAllOption?: boolean;
  placeholder?: string;
}

export default function TenantSelector({
  selectedTenantId,
  onSelect,
  syncToUrl = false,
  urlParam = "tenantId",
  className = "",
  fullWidth = false,
  variant = "light",
  tenants: externalTenants,
  allLabel = "Tüm Şirketler",
  showAllOption = true,
  placeholder = "Şirket seçin...",
}: Props) {
  const { data: session } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [tenants, setTenants] = useState<Tenant[]>(externalTenants || []);
  const [open, setOpen] = useState(false);
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";

  useEffect(() => {
    if (externalTenants) {
      setTenants(externalTenants);
      return;
    }
    if (!isSuperAdmin) return;
    fetch("/api/admin/tenants")
      .then((r) => r.json())
      .then((d) => {
        setTenants(d.tenants ?? []);
      });
  }, [isSuperAdmin, externalTenants]);

  const pushTenantToUrl = useCallback(
    (id: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      const normalized = isAllTenantsFilter(id) ? null : id;
      if (normalized) {
        params.set(urlParam, normalized);
      } else {
        params.delete(urlParam);
      }
      const query = params.toString();
      router.push(query ? `${pathname}?${query}` : pathname);
    },
    [router, pathname, searchParams, urlParam]
  );

  const handleSelect = (id: string | null) => {
    if (syncToUrl) {
      pushTenantToUrl(id);
    }
    onSelect?.(id);
    setOpen(false);
  };

  if (!isSuperAdmin) return null;

  const normalizedId = isAllTenantsFilter(selectedTenantId) ? "" : selectedTenantId;
  const selected = isAllTenantsFilter(selectedTenantId)
    ? { name: variant === "banner" ? "TÜM ŞİRKETLER" : allLabel }
    : tenants.find((t) => t.id === normalizedId);

  const isDark = variant === "dark";
  const isBanner = variant === "banner";

  const buttonClass = isBanner
    ? "flex items-center gap-3 px-4 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-xl border border-white/20 rounded-3xl text-sm font-black text-white transition-all shadow-2xl min-w-[200px] group"
    : isDark
      ? "flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-xl text-xs font-semibold text-slate-900 dark:text-white hover:border-indigo-500/50 focus:outline-none focus:border-indigo-500 transition-all shadow-sm"
      : "flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 transition-all shadow-sm";

  const menuClass = isBanner
    ? "absolute top-full left-0 mt-3 z-[100] bg-slate-900 border border-slate-800 rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden min-w-[300px] animate-in fade-in zoom-in-95 duration-200"
    : isDark
      ? "absolute top-full left-0 mt-1 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl shadow-xl overflow-hidden"
      : "absolute top-full left-0 mt-1 z-50 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden";

  const itemClass = (active: boolean) => {
    if (isBanner) {
      return `w-full flex items-center gap-3 px-6 py-1 text-xs text-left hover:bg-white/5 transition-colors ${
        active ? "bg-white/10 text-indigo-400 font-black" : "text-slate-300 font-bold"
      }`;
    }
    if (isDark) {
      return `w-full flex items-center gap-2.5 px-4 py-3 text-xs text-left transition-colors ${
        active
          ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-semibold"
          : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5"
      }`;
    }
    return `w-full flex items-center gap-2.5 px-4 py-3 text-sm text-left hover:bg-blue-50 transition-colors ${
      active ? "bg-blue-50 text-blue-700 font-semibold" : "text-slate-700"
    }`;
  };

  const allItemClass = isBanner
    ? `w-full flex items-center gap-3 px-6 py-2 text-xs text-left hover:bg-white/5 transition-colors border-b border-white/5 ${
        isAllTenantsFilter(selectedTenantId) ? "bg-indigo-600 text-white font-black" : "text-slate-400 font-bold"
      }`
    : itemClass(isAllTenantsFilter(selectedTenantId));

  const bannerAllLabel = "TÜM ŞİRKETLERİ GÖR";

  return (
    <div className={`relative ${fullWidth ? "w-full" : isBanner ? "inline-block" : ""} ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={`${buttonClass} ${fullWidth ? "w-full" : isBanner ? "" : "min-w-[200px]"}`}
      >
        <Building2
          className={`shrink-0 ${
            isBanner
              ? "w-4 h-4 text-indigo-400 group-hover:scale-110 transition-transform"
              : `w-4 h-4 ${isDark ? "text-indigo-500" : "text-blue-500"}`
          }`}
        />
        <span
          className={`flex-1 text-left truncate ${
            isBanner ? "italic uppercase tracking-wider text-xs" : ""
          }`}
        >
          {selected ? selected.name : isBanner ? "TÜM ŞİRKETLER" : placeholder}
        </span>
        <ChevronDown
          className={`transition-transform ${open ? "rotate-180" : ""} ${
            isBanner ? "w-3 h-3 text-indigo-300" : "w-4 h-4 text-slate-400"
          }`}
        />
      </button>

      {open && (
        <div className={`${menuClass} ${fullWidth ? "w-full" : isBanner ? "" : "min-w-[240px]"}`}>
          {showAllOption && (
            <button type="button" onClick={() => handleSelect("")} className={allItemClass}>
              {isBanner ? (
                bannerAllLabel
              ) : (
                <>
                  <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-[10px] font-black shrink-0">
                    T
                  </div>
                  <div>
                    <p className="font-medium leading-tight">{allLabel}</p>
                    {!isDark && <p className="text-xs text-slate-400">Tüm şirketlerin ortak envanteri</p>}
                  </div>
                </>
              )}
            </button>
          )}

          <div className={isBanner ? "max-h-[300px] overflow-y-auto" : ""}>
            {tenants.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelect(t.id)}
                className={itemClass(t.id === normalizedId)}
              >
                <div
                  className={`rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-black shrink-0 shadow-lg ${
                    isBanner ? "w-6 h-6 text-[8px]" : "w-6 h-6 text-[10px]"
                  }`}
                >
                  {t.name[0]}
                </div>
                <div>
                  <p className={`leading-tight ${isBanner ? "uppercase italic" : "font-medium"}`}>{t.name}</p>
                  {!isBanner && t.slug && <p className="text-xs text-slate-400">{t.slug}</p>}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
