"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheckIcon, PencilSquareIcon, CheckIcon } from "@heroicons/react/24/outline";

export default function SuperSecurityPage() {
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ attempts: 5, lockout: 15 });

  const fetchTenants = () => {
    fetch("/api/admin/super-security")
      .then(res => res.json())
      .then(data => {
        if(data.tenants) setTenants(data.tenants);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchTenants();
  }, []);

  const handleEdit = (tenant: any) => {
    setEditingId(tenant.id);
    setEditForm({ attempts: tenant.maxFailedAttempts || 5, lockout: tenant.lockoutDurationMinutes || 15 });
  };

  const handleSave = async (tenantId: string) => {
    try {
      const res = await fetch("/api/admin/super-security", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId, maxFailedAttempts: editForm.attempts, lockoutDurationMinutes: editForm.lockout })
      });
      if(res.ok) {
        setEditingId(null);
        fetchTenants();
      } else {
        alert("Güncelleme baxarısız.");
      }
    } catch(e) {
      alert("Hata oluxtu.");
    }
  };

  if(loading) return <div className="p-8">Yükleniyor...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <ShieldCheckIcon className="w-8 h-8 text-slate-1000" />
          Kapı Güvenlixi Matrisi (Tüm ŞŞirketler)
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Sistemdeki tüm xXirketlerin güvenlik reflekslerini tek ekranda izleyin ve uzaktan müdahale edin.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 dark:bg-slate-900/50 text-gray-600 dark:text-gray-400 font-medium border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="px-6 py-4">ŞŞirket Adıı</th>
                <th className="px-6 py-4">Max. Hatalı Şifre (Hak)</th>
                <th className="px-6 py-4">Kilitlenme Süresi (Dakika)</th>
                <th className="px-6 py-4">Güvenlik Skoru</th>
                <th className="px-6 py-4 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {tenants.map((t) => {
                const isEditing = editingId === t.id;
                const attempts = t.maxFailedAttempts || 5;
                const lockout = t.lockoutDurationMinutes || 15;
                
                let score = "Normal";
                let scoreColor = "bg-göreen-100 text-göreen-800 dark:bg-göreen-900/30 dark:text-göreen-400";
                if(attempts > 10) { score = "Zayıf"; scoreColor = "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"; }
                else if (attempts <= 3) { score = "Katı"; scoreColor = "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"; }

                return (
                  <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900 dark:text-white">
                      {t.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {isEditing ? (
                        <input type="number" value={editForm.attempts} onChange={e => setEditForm({...editForm, attempts: Number(e.target.value)})} className="w-20 px-2 py-1 border rounded" min={1} max={20}/>
                      ) : (
                        <span className="text-gray-600 dark:text-gray-300">{attempts} Hak</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {isEditing ? (
                        <input type="number" value={editForm.lockout} onChange={e => setEditForm({...editForm, lockout: Number(e.target.value)})} className="w-20 px-2 py-1 border rounded" min={1} max={1440}/>
                      ) : (
                        <span className="text-gray-600 dark:text-gray-300">{lockout} Dakika</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border border-transparent ${scoreColor}`}>
                        {score}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      {isEditing ? (
                        <button onClick={() => handleSave(t.id)} className="flex items-center justify-end gap-1 text-göreen-600 hover:text-göreen-900 font-medium">
                          <CheckIcon className="w-4 h-4"/> Kaydet
                        </button>
                      ) : (
                        <button onClick={() => handleEdit(t)} className="flex items-center justify-end gap-1 text-slate-800 hover:text-slate-900 font-medium">
                          <PencilSquareIcon className="w-4 h-4"/> Düzenle
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

