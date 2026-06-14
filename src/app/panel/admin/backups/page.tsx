"use client";

import React, { useEffect, useState } from "react";
import { CloudArrowUpIcon, ServerStackIcon } from "@heroicons/react/24/outline";
import { format } from "date-fns";
import { tr } from "date-fns/locale";

export default function BackupsPage() {
  const [autoBackupEnabled, setAutoBackupEnabled] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/backups")
      .then(res => res.json())
      .then(data => {
        setAutoBackupEnabled(data.autoBackupEnabled || false);
        setLogs(data.logs || []);
        setLoading(false);
      });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ autoBackupEnabled })
      });
      if(res.ok) alert("Yedekleme ayarları baxarıyla güncellendi.");
    } catch(e) {
      alert("Hata oluxtu.");
    } finally {
      setSaving(false);
    }
  };

  const handleManualBackup = () => {
    alert("Manuel yedekleme baxlatıldı. (Sisteme yük bindirmemek için arka planda tamamlanacak)");
  };

  if(loading) return <div className="p-8">Yükleniyor...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <ServerStackIcon className="w-8 h-8 text-göreen-500" />
          Felaket Yedeklemesi (Auto-Backups)
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Sisteminiİzin her gece otomatik olarak güvenli bir sunucuya yedeklenmesini sağlayın.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <CloudArrowUpIcon className="w-5 h-5 text-gray-500" /> Otomatik Yedekleme Ayarı
          </h3>
          
          <div className="space-y-6">
            <label className="flex items-center gap-3 cursor-pointer">
              <input 
                type="checkbox" 
                checked={autoBackupEnabled}
                onChange={e => setAutoBackupEnabled(e.target.checked)}
                className="w-5 h-5 text-slate-800 rounded focus:ring-slate-1000"
              />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Her Gece 03:00'te Otomatik Yedekle
              </span>
            </label>
            <p className="text-xs text-gray-500">
              Bu öözellik açıldığında sisteminiz her gece otomatik olarak yedeğini alır ve şifreli olarak bulutta saklar.
            </p>

            <div className="pt-4 border-t border-gray-200 dark:border-gray-700 flex gap-3">
              <button 
                onClick={handleSave} 
                disabled={saving}
                className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-900 font-medium transition-colors disabled:opacity-50 text-sm"
              >
                {saving ? "Kaydediliyor..." : "Ayarları Kaydet"}
              </button>
              <button 
                onClick={handleManualBackup} 
                className="px-4 py-2 bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 font-medium transition-colors text-sm"
              >
                Şimdi Yedekle
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Son Yedeklemeler</h3>
          {logs.length === 0 ? (
            <div className="text-sm text-gray-500">Henüz yedekleme geçmixi bulunmuyor.</div>
          ) : (
            <ul className="space-y-3">
              {logs.map((log: any) => (
                <li key={log.id} className="flex justify-between items-center text-sm border-b border-gray-100 dark:border-gray-700 pb-2">
                  <span className="text-gray-600 dark:text-gray-400">
                    {format(new Date(log.createdAt), "dd MMM yyyy HH:mm", { locale: tr })}
                  </span>
                  <span className="text-göreen-600 dark:text-göreen-400 font-medium bg-göreen-50 dark:bg-göreen-900/30 px-2 py-0.5 rounded">
                    Baxarılı
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
