"use client";

import React, { useState, useEffect } from "react";
import { Save, AlertCircle } from "lucide-react";

export default function GeneralRulesPanel({ tenantParam }: { tenantParam: string }) {
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/leave/config${tenantParam}`)
      .then(res => res.json())
      .then(data => {
        setConfig(data);
        setLoading(false);
      });
  }, [tenantParam]);

  const handleSave = async () => {
    setSaving(true);
    await fetch(`/api/leave/config${tenantParam}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config)
    });
    setSaving(false);
    alert("Ayarlar başarıyla kaydedildi.");
  };

  if (loading) return <div className="text-center py-12 text-slate-500">Yükleniyor...</div>;
  if (!config) return null;

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      <div className="p-6 border-b border-slate-100 dark:border-slate-700/50">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-white">Genel İzin Kuralları</h3>
        <p className="text-sm text-slate-500 mt-1">Sistem genelindeki izin işleyişini belirleyen kurallar.</p>
      </div>

      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-slate-800 dark:text-white uppercase tracking-wider">İşleyiş & Onay</h4>
            
            <ToggleRow 
              label="E-posta ile Onay" 
              desc="Yöneticiler e-posta üzerinden izin onaylayabilir"
              checked={config.emailApprovalEnabled} 
              onChange={v => setConfig({...config, emailApprovalEnabled: v})} 
            />
            
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Onay Süresi (Saat)</label>
              <input 
                type="number" 
                value={config.approvalExpiryHours}
                onChange={e => setConfig({...config, approvalExpiryHours: parseInt(e.target.value) || 48})}
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
              />
              <p className="text-xs text-slate-500 mt-1">Bu süre içinde onaylanmayan talepler zaman aşımına uğrar.</p>
            </div>

            <ToggleRow 
              label="Geçmiş Ay Kilidi" 
              desc="Geçmiş aya ait izin girişini/iptalini engeller (Ayın kapanışı)"
              checked={config.pastMonthLock} 
              onChange={v => setConfig({...config, pastMonthLock: v})} 
            />
            
            <ToggleRow 
              label="Geçmiş İzin İptali" 
              desc="Kullanılmış geçmiş izinlerin iptal edilmesine izin ver"
              checked={config.allowPastLeaveCancellation} 
              onChange={v => setConfig({...config, allowPastLeaveCancellation: v})} 
            />
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-slate-800 dark:text-white uppercase tracking-wider">Ekip & Yedekleme</h4>
            
            <ToggleRow 
              label="Yedek Personel Zorunlu" 
              desc="İzin talebinde yedek personel seçimi zorunludur"
              checked={config.backupRequired} 
              onChange={v => setConfig({...config, backupRequired: v})} 
            />
            
            <ToggleRow 
              label="Yedek Ön Onayı" 
              desc="Yöneticiye gitmeden önce yedek personelin onaylaması gerekir"
              checked={config.notifyBackupBeforeApproval} 
              onChange={v => setConfig({...config, notifyBackupBeforeApproval: v})} 
              disabled={!config.backupRequired}
            />

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Max Ekip Kapasitesi (%)</label>
              <div className="flex items-center gap-4">
                <input 
                  type="range" 
                  min="0" max="100" 
                  value={config.maxTeamAbsencePercent}
                  onChange={e => setConfig({...config, maxTeamAbsencePercent: parseInt(e.target.value)})}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700"
                />
                <span className="text-sm font-bold w-12 text-center">% {config.maxTeamAbsencePercent}</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">Aynı anda aynı departmandan izinli olabilecek max. kişi oranı.</p>
            </div>
            
            <ToggleRow 
              label="Cumartesi İş Günü" 
              desc="Cumartesi günleri iş günü olarak sayılır (Yıllık izin vb. için)"
              checked={config.workOnSaturday} 
              onChange={v => setConfig({...config, workOnSaturday: v})} 
            />

          </div>
        </div>
      </div>

      <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-700/50 flex justify-end">
        <button 
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-medium transition-colors disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? "Kaydediliyor..." : "Kuralları Kaydet"}
        </button>
      </div>
    </div>
  );
}

function ToggleRow({ label, desc, checked, onChange, disabled = false }: { label: string, desc: string, checked: boolean, onChange: (v: boolean) => void, disabled?: boolean }) {
  return (
    <div className={`flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700 ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-50 dark:hover:bg-slate-800/80 cursor-pointer'} transition-colors`} onClick={() => !disabled && onChange(!checked)}>
      <div className="pr-4">
        <div className="text-sm font-medium text-slate-800 dark:text-white">{label}</div>
        <div className="text-xs text-slate-500 mt-0.5">{desc}</div>
      </div>
      <div className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0 ${checked ? 'bg-indigo-500' : 'bg-slate-200 dark:bg-slate-700'}`}>
        <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
      </div>
    </div>
  );
}
