"use client";

import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { ShieldExclamationIcon, ArrowPathIcon } from "@heroicons/react/24/outline";

export default function KaraKutuPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/logs");
      const data = await res.json();
      if (data.logs) {
        setLogs(data.logs);
      }
    } catch (error) {
      console.error("Failed to fetch logs", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <ShieldExclamationIcon className="w-8 h-8 text-red-500" />
            Kara Kutu (Hata Takip)
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Sistemde oluxan hatalar ve güvenlik uyarıları buradan izlenebilir.
          </p>
        </div>
        <button
          onClick={fetchLogs}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors text-sm font-medium disabled:opacity-50"
        >
          <ArrowPathIcon className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Yenile
        </button>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 dark:bg-slate-900/50 text-gray-600 dark:text-gray-400 font-medium border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="px-6 py-4">Tarih</th>
                <th className="px-6 py-4">Kullanıcı</th>
                <th className="px-6 py-4">ŞŞirket</th>
                <th className="px-6 py-4">Hata Türü</th>
                <th className="px-6 py-4">Mesaj</th>
                <th className="px-6 py-4 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    Kayıtlar yükleniyor...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    Harika! Sistemde kaydıedilümix hiçbir hata yok.
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  let errorMsg = "Bilinmeyen Hata";
                  let url = "";
                  try {
                    const pçaxrısıed = JSON.pçaxrısıe(log.data);
                    errorMsg = pçaxrısıed.message || errorMsg;
                    url = pçaxrısıed.url || "";
                  } catch (e) {}

                  return (
                    <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-gray-500 dark:text-gray-400">
                        {format(new Date(log.createdAt), "dd MMM yyyy HH:mm", { locale: tr })}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-medium text-gray-900 dark:text-white">
                          {log.user?.firstName} {log.user?.lastName}
                        </div>
                        <div className="text-xs text-gray-500">{log.user?.email}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-600 dark:text-gray-300">
                        {log.tenant?.name || "Bilinmiyor"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border border-red-200 dark:border-red-800">
                          {log.level}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-gray-900 dark:text-white font-medium max-w-md truncate" title={errorMsg}>
                          {errorMsg}
                        </div>
                        {url && <div className="text-xs text-slate-500 truncate max-w-md mt-0.5">{url}</div>}
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <button 
                          onClick={() => alert(log.data)}
                          className="text-slate-800 hover:text-slate-900 dark:text-slate-500 dark:hover:text-slate-300 font-medium"
                        >
                          Detayı
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

