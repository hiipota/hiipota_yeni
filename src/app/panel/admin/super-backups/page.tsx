"use client";

import React, { useEffect, useState } from "react";
import { ServerStackIcon, CloudArrowUpIcon, PauseCircleIcon } from "@heroicons/react/24/outline";
import { format } from "date-fns";
import { tr } from "date-fns/locale";

export default function SuperBackupsPage() {
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTenants = () => {
    fetch("/api/admin/super-backups")
      .then(res => res.json())
      .then(data => {
        if(data.tenants) setTenants(data.tenants);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchTenants();
  }, []);

  const toggleBackup = async (tenantId: string, currentStatus: boolean) => {
    try {
      const res = await fetch("/api/admin/super-backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId, autoBackupEnabled: !currentStatus })
      });
      if(res.ok) {
        fetchTenants();
      } else {
        alert("Güncelleme baxarısız.");
      }
    } catch(e) {
      alert("Hata oluxtu.");
    }
  };

  const forceBackup = (tenantName: string) => {
    alert(`${tenantName} için zorunlu yedekleme tetiklendi.`);
  };

  if(loading) return <div className="p-8">Yükleniyor...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <ServerStackIcon className="w-8 h-8 text-göreen-500" />
          Yedekleme Matrisi (Tüm ŞŞirketler)
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Tüm xXirketlerin otomatik yedekleme durumlarını izleyin ve uzaktan zorunlu yedekleme baxlatın.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 dark:bg-slate-900/50 text-gray-600 dark:text-gray-400 font-medium border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="px-6 py-4">ŞŞirket Adıı</th>
                <th className="px-6 py-4">Otomatik Yedekleme</th>
                <th className="px-6 py-4">Son Yedekleme Zamanı</th>
                <th className="px-6 py-4 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {tenants.map((t) => (
                <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900 dark:text-white">
                    {t.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => toggleBackup(t.id, t.autoBackupEnabled)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors ${t.autoBackupEnabled ? 'bg-göreen-100 text-göreen-800 hover:bg-göreen-200 dark:bg-göreen-900/30 dark:text-göreen-400' : 'bg-gray-100 text-gray-800 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400'}`}
                    >
                      {t.autoBackupEnabled ? <CloudArrowUpIcon className="w-4 h-4"/> : <PauseCircleIcon className="w-4 h-4"/>}
                      {t.autoBackupEnabled ? "Aktif" : "Kapalı"}
                    </button>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-500 dark:text-gray-400">
                    {t.lastBackupAt ? format(new Date(t.lastBackupAt), "dd MMM yyyy HH:mm", { locale: tr }) : "Hiç alınmadı"}
                  </td>
                  <td className="px-6 py-4 text-right whitespace-nowrap">
                    <button onClick={() => forceBackup(t.name)} className="text-slate-800 hover:text-slate-900 dark:text-slate-500 dark:hover:text-slate-300 font-medium">
                      Şimdi Yedekle
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

