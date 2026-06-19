"use client";

import { useEffect, useState } from "react";
import { ShieldAlert, Activity, Server, AlertTriangle } from "lucide-react";

export default function SecurityDashboard() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/security/audit-logs")
      .then(res => res.json())
      .then(data => {
        setLogs(Array.isArray(data) ? data : []);
        setLoading(false);
      });
  }, []);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between bg-slate-900 text-white p-6 rounded-3xl shadow-xl relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-900/40 via-transparent to-transparent" />
        <div className="relative z-10">
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
            <ShieldAlert className="w-8 h-8 text-rose-500 animate-pulse" />
            KARA KUTU
          </h1>
          <p className="text-slate-400 mt-1">Sistemdeki tüm kritik ve hassas işlemlerin denetim günlüğü.</p>
        </div>
        <div className="relative z-10 flex gap-4">
          <div className="bg-slate-800/80 backdrop-blur-md px-6 py-3 rounded-2xl border border-slate-700">
            <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Toplam Log</span>
            <span className="text-2xl font-black text-indigo-400">{logs.length}</span>
          </div>
        </div>
      </div>

      <div className="premium-table-container">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
              <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-wider">Zaman</th>
              <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-wider">Modül</th>
              <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-wider">Aksiyon</th>
              <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-wider">Detay</th>
              <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-wider">IP / Kaynak</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-500">Loglar taranıyor...</td></tr>
            ) : logs.map((log) => (
              <tr key={log.id} className="premium-table-row">
                <td className="px-6 py-4">
                  <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    {new Date(log.createdAt).toLocaleString('tr-TR')}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="px-2 py-1 bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400 text-[10px] font-black uppercase rounded-md">
                    {log.module}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {log.action}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {log.details}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className="text-xs font-mono text-slate-400">
                    {log.ipAddress || 'Sistem'}
                  </span>
                </td>
              </tr>
            ))}
            {logs.length === 0 && !loading && (
               <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-500">Kayıtlı log bulunamadı.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
