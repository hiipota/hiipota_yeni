"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown, Filter, History, Loader2, RefreshCw, Search, User, X } from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import {
  getSettingsAreaLabel,
  parseAuditDetails,
} from "@/lib/settings-audit-labels";

type AuditRow = {
  id: string;
  area: string;
  details: string;
  createdAt: string;
  tenantName?: string;
  user?: { id?: string; firstName?: string; lastName?: string; email?: string } | null;
};

type FilterMeta = {
  areas: { id: string; label: string }[];
  actors: { id: string; name: string }[];
};

function getActorName(log: AuditRow): string {
  if (!log.user) return "Sistem";
  const name = `${log.user.firstName || ""} ${log.user.lastName || ""}`.trim();
  return name || log.user.email || "Bilinmeyen";
}

export default function SettingsAuditPanel() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [filterMeta, setFilterMeta] = useState<FilterMeta>({ areas: [], actors: [] });
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [area, setArea] = useState("");
  const [userId, setUserId] = useState("");
  const [q, setQ] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: "20" });
    if (area) params.set("area", area);
    if (userId) params.set("userId", userId);
    if (q.trim()) params.set("q", q.trim());
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);

    fetch(`/api/admin/settings-audit-logs?${params}`)
      .then((r) => (r.ok ? r.json() : { logs: [], filters: {} }))
      .then((d) => {
        setLogs(d.logs || []);
        if (d.filters) setFilterMeta(d.filters);
      })
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  }, [area, userId, q, dateFrom, dateTo]);

  useEffect(() => {
    load();
  }, [load]);

  const clearFilters = () => {
    setArea("");
    setUserId("");
    setQ("");
    setDateFrom("");
    setDateTo("");
  };

  const hasFilters = !!(area || userId || q || dateFrom || dateTo);

  return (
    <section className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <History className="w-4 h-4 text-indigo-600 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-sm font-black text-slate-800 uppercase tracking-wide">
              Son Ayar Değişiklikleri
            </h2>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Ayrıntı için satıra çift tıklayın
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`p-2 rounded-lg transition-colors ${
              showFilters || hasFilters
                ? "text-indigo-600 bg-indigo-50"
                : "text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
            }`}
            title="Filtrele"
          >
            <Filter className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={load}
            className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
            title="Yenile"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/80 space-y-3">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Metin ara…"
              className="flex-1 text-xs rounded-lg border border-slate-200 px-3 py-2 bg-white"
            />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <select
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="text-xs rounded-lg border border-slate-200 px-2 py-2 bg-white"
            >
              <option value="">Tüm alanlar</option>
              {filterMeta.areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
            <select
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="text-xs rounded-lg border border-slate-200 px-2 py-2 bg-white"
            >
              <option value="">Tüm kullanıcılar</option>
              {filterMeta.actors.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="text-xs rounded-lg border border-slate-200 px-2 py-2 bg-white"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="text-xs rounded-lg border border-slate-200 px-2 py-2 bg-white"
            />
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-[10px] font-bold text-slate-500 hover:text-indigo-600 flex items-center gap-1"
            >
              <X className="w-3 h-3" /> Filtreleri temizle
            </button>
          )}
        </div>
      )}

      {loading && logs.length === 0 ? (
        <div className="flex items-center justify-center py-10 text-slate-400 gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-sm">Yükleniyor...</span>
        </div>
      ) : logs.length === 0 ? (
        <p className="text-sm text-slate-400 px-5 py-8">
          {hasFilters ? "Filtreye uygun kayıt yok." : "Henüz kayıtlı ayar değişikliği yok."}
        </p>
      ) : (
        <div className="max-h-80 overflow-y-auto custom-scrollbar">
          <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,1fr)_auto] gap-2 px-4 py-2 bg-slate-50 border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-400">
            <span>Kim</span>
            <span>Ne Zaman</span>
            <span>Alan</span>
            <span className="text-right">Değişiklik</span>
          </div>

          <ul className="divide-y divide-slate-50">
            {logs.map((log) => {
              const who = getActorName(log);
              const when = format(new Date(log.createdAt), "d MMM yyyy, HH:mm", { locale: tr });
              const areaLabel = getSettingsAreaLabel(log.area);
              const { summary, items } = parseAuditDetails(log.area, log.details);
              const changeCount = items.length > 0 ? items.length : summary ? 1 : 0;
              const isExpanded = expandedId === log.id;

              return (
                <li key={log.id}>
                  <button
                    type="button"
                    onDoubleClick={() => toggleExpand(log.id)}
                    className={`w-full grid grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,1fr)_auto] gap-2 items-center px-4 py-2.5 text-left transition-colors select-none ${
                      isExpanded ? "bg-indigo-50/80" : "hover:bg-slate-50/80"
                    }`}
                    title="Ayrıntı için çift tıklayın"
                  >
                    <span className="text-sm font-semibold text-slate-800 truncate flex items-center gap-1.5 min-w-0">
                      <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{who}</span>
                    </span>
                    <time className="text-xs text-slate-600 truncate">{when}</time>
                    <span className="text-xs font-bold text-indigo-600 truncate">{areaLabel}</span>
                    <span className="flex items-center justify-end gap-1 text-xs font-black text-slate-700 whitespace-nowrap">
                      {changeCount} ayar
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4 pt-1 bg-indigo-50/50 border-t border-indigo-100/60">
                      <div className="rounded-xl bg-white border border-slate-100 p-4 shadow-sm space-y-3">
                        {summary && (
                          <p className="text-sm text-slate-700 font-medium">{summary}</p>
                        )}
                        {items.length > 0 && (
                          <ul className="space-y-1 border-t border-slate-100 pt-3">
                            {items.map((item, i) => (
                              <li
                                key={i}
                                className="text-xs text-slate-600 flex items-start gap-2"
                              >
                                <span className="text-indigo-400 font-bold shrink-0">{i + 1}.</span>
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                        {log.tenantName && (
                          <p className="text-[11px] text-slate-400 pt-1">
                            Kapsam: {log.tenantName}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );

  function toggleExpand(id: string) {
    setExpandedId((prev) => (prev === id ? null : id));
  }
}
