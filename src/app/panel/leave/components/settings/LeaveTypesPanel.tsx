"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Plus, Edit2, ShieldAlert, Check, X, ShieldCheck } from "lucide-react";
import LeaveTypeEditor from "./LeaveTypeEditor";

export default function LeaveTypesPanel({ tenantParam }: { tenantParam: string }) {
  const [types, setTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingType, setEditingType] = useState<any | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  const fetchTypes = useCallback(() => {
    setLoading(true);
    fetch(`/api/leave/types${tenantParam}`)
      .then(res => res.json())
      .then(data => {
        const list = Array.isArray(data) ? data : (data.leaveTypes ?? []);
        setTypes(list);
        setLoading(false);
      });
  }, [tenantParam]);

  useEffect(() => {
    fetchTypes();
  }, [fetchTypes]);

  const handleToggleActive = async (id: string, currentStatus: boolean) => {
    await fetch(`/api/leave/types${tenantParam}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isActive: !currentStatus })
    });
    fetchTypes();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button 
          onClick={() => { setEditingType(null); setIsEditorOpen(true); }}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Yeni İzin Türü
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-500">Yükleniyor...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {types.map(t => (
            <div key={t.id} className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-all group">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold" style={{ backgroundColor: t.color }}>
                    {t.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-800 dark:text-white flex items-center gap-2">
                      {t.name}
                      {t.isLegalLocked && <ShieldCheck className="w-4 h-4 text-emerald-500" title="Yasal Zorunlu Tür" />}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium tracking-wide">{t.code}</p>
                  </div>
                </div>
                
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" checked={t.isActive} onChange={() => handleToggleActive(t.id, t.isActive)} />
                  <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                </label>
              </div>

              <div className="flex flex-wrap gap-2 mb-6">
                <span className={`px-2.5 py-1 rounded-md text-[10px] font-semibold uppercase tracking-wider ${t.deductsFromBalance ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'}`}>
                  {t.deductsFromBalance ? 'Bakiyeden Düşer' : 'Bakiyeden Düşmez'}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-semibold uppercase tracking-wider">
                  {t.isPaid ? 'Ücretli' : 'Ücretsiz'}
                </span>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 dark:border-slate-700/50 pt-4">
                <button 
                  onClick={() => { setEditingType(t); setIsEditorOpen(true); }}
                  className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors"
                  title="Düzenle"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                {!t.isLegalLocked && (
                  <button 
                    onClick={async () => {
                      if(confirm("Silmek istediğinize emin misiniz?")) {
                        await fetch(`/api/leave/types${tenantParam}&id=${t.id}`, { method: "DELETE" });
                        fetchTypes();
                      }
                    }}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-colors"
                    title="Sil"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {isEditorOpen && (
        <LeaveTypeEditor 
          tenantParam={tenantParam}
          editingType={editingType}
          onClose={() => setIsEditorOpen(false)}
          onSaved={fetchTypes}
        />
      )}
    </div>
  );
}
