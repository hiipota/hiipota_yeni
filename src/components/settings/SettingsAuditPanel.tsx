"use client";

import { useEffect, useState } from "react";
import { History, Loader2, RefreshCw } from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";

type AuditRow = {
  id: string;
  area: string;
  details: string;
  createdAt: string;
  tenantName?: string;
  user?: { firstName?: string; lastName?: string; email?: string } | null;
};

export default function SettingsAuditPanel() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    fetch("/api/admin/settings-audit-logs?limit=12")
      .then((r) => (r.ok ? r.json() : { logs: [] }))
      .then((d) => setLogs(d.logs || []))
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <section className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-indigo-600" />
          <h2 className="text-sm font-black text-slate-800 uppercase tracking-wide">
            Son Ayar Değişiklikleri
          </h2>
        </div>
        <button
          type="button"
          onClick={load}
          className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
          title="Yenile"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {loading && logs.length === 0 ? (
        <div className="flex items-center justify-center py-10 text-slate-400 gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-sm">Yükleniyor...</span>
        </div>
      ) : logs.length === 0 ? (
        <p className="text-sm text-slate-400 px-5 py-8">Henüz kayıtlı ayar değişikliği yok.</p>
      ) : (
        <ul className="divide-y divide-slate-50 max-h-72 overflow-y-auto custom-scrollbar">
          {logs.map((log) => {
            const who = log.user
              ? `${log.user.firstName || ""} ${log.user.lastName || ""}`.trim() ||
                log.user.email
              : "Sistem";
            return (
              <li key={log.id} className="px-5 py-3 hover:bg-slate-50/80 transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-black text-indigo-600 uppercase">{log.area}</p>
                    <p className="text-sm text-slate-700 mt-0.5 line-clamp-2">{log.details}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {who}
                      {log.tenantName ? ` · ${log.tenantName}` : ""}
                    </p>
                  </div>
                  <time className="text-[10px] font-bold text-slate-400 whitespace-nowrap shrink-0">
                    {format(new Date(log.createdAt), "dd MMM HH:mm", { locale: tr })}
                  </time>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
