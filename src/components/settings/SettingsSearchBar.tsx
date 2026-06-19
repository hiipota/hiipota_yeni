"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { SETTINGS_CATALOG, filterSettingsCatalog } from "@/lib/settings-catalog";
import { SETTINGS_ICON_MAP } from "@/app/panel/settings/settings-icons";
import { Settings } from "lucide-react";

type Props = {
  role: string;
  activeModules: string[];
  isSuperAdmin: boolean;
};

export default function SettingsSearchBar({ role, activeModules, isSuperAdmin }: Props) {
  const [query, setQuery] = useState("");

  const items = useMemo(
    () =>
      filterSettingsCatalog(SETTINGS_CATALOG, role, activeModules, isSuperAdmin, {
        excludeOverview: true,
      }),
    [role, activeModules, isSuperAdmin]
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        (item.navLabel || "").toLowerCase().includes(q)
    );
  }, [query, items]);

  return (
    <div className="relative">
      <div className="flex items-center gap-2 bg-white rounded-2xl border border-slate-100 shadow-sm px-4 py-3">
        <Search className="w-4 h-4 text-slate-400 shrink-0" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ayar ara… (ör. SMTP, yükleyici, güvenlik)"
          className="flex-1 text-sm bg-transparent outline-none text-slate-700 placeholder:text-slate-400"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {query.trim() && (
        <div className="absolute z-20 left-0 right-0 mt-2 bg-white rounded-2xl border border-slate-100 shadow-xl max-h-64 overflow-y-auto custom-scrollbar">
          {results.length === 0 ? (
            <p className="text-sm text-slate-400 px-4 py-6 text-center">
              &quot;{query}&quot; için sonuç bulunamadı
            </p>
          ) : (
            <ul className="divide-y divide-slate-50 py-1">
              {results.map((item) => {
                const Icon = SETTINGS_ICON_MAP[item.iconKey] ?? Settings;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setQuery("")}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-indigo-50/60 transition-colors"
                    >
                      <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-800">{item.title}</p>
                        <p className="text-xs text-slate-500 truncate">{item.desc}</p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
