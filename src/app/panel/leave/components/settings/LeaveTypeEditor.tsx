"use client";

import React, { useState, useEffect } from "react";
import { X, Save, AlertCircle } from "lucide-react";

export default function LeaveTypeEditor({ tenantParam, editingType, onClose, onSaved }: any) {
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    color: "#4f46e5",
    isPaid: true,
    deductsFromBalance: true,
    requiresApproval: true,
    allowHalfDay: false,
    countsWeekends: false,
    maxDaysPerYear: "",
    minNoticeDays: 0,
    enforceMinNotice: false,
    reasonFieldLabel: "Açıklama",
    reasonFieldPlaceholder: "",
    reasonFieldRequired: true,
    gender: ""
  });

  const COLORS = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#64748b"];

  useEffect(() => {
    if (editingType) {
      setFormData({
        name: editingType.name,
        code: editingType.code,
        color: editingType.color || "#4f46e5",
        isPaid: editingType.isPaid,
        deductsFromBalance: editingType.deductsFromBalance,
        requiresApproval: editingType.requiresApproval,
        allowHalfDay: editingType.allowHalfDay,
        countsWeekends: editingType.countsWeekends,
        maxDaysPerYear: editingType.maxDaysPerYear || "",
        minNoticeDays: editingType.minNoticeDays ?? 0,
        enforceMinNotice: editingType.enforceMinNotice ?? false,
        reasonFieldLabel: editingType.reasonFieldLabel || "Açıklama",
        reasonFieldPlaceholder: editingType.reasonFieldPlaceholder || "",
        reasonFieldRequired: editingType.reasonFieldRequired ?? true,
        gender: editingType.gender || ""
      });
    }
  }, [editingType]);

  const handleNameChange = (val: string) => {
    if (editingType?.isLegalLocked) {
      setFormData(prev => ({ ...prev, name: val }));
      return;
    }
    // Auto generate code from name (Turkish to ASCII)
    const charMap: any = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'Ç': 'C', 'Ğ': 'G', 'İ': 'I', 'Ö': 'O', 'Ş': 'S', 'Ü': 'U' };
    const code = val.replace(/[çğıöşüÇĞİÖŞÜ]/g, m => charMap[m] || m).toUpperCase().replace(/[^A-Z0-9]/g, '_').replace(/_+/g, '_');
    setFormData(prev => ({ ...prev, name: val, code }));
  };

  const handleSave = async () => {
    const payload = {
      ...formData,
      maxDaysPerYear: formData.maxDaysPerYear ? parseInt(formData.maxDaysPerYear as string) : null,
      id: editingType?.id
    };

    const method = editingType ? "PATCH" : "POST";
    await fetch(`/api/leave/types${tenantParam}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    
    onSaved();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex justify-end animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full overflow-y-auto flex flex-col animate-in slide-in-from-right duration-300">
        <div className="flex justify-between items-center p-6 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-white">
            {editingType ? 'İzin Türünü Düzenle' : 'Yeni İzin Türü'}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1">
          {editingType?.isLegalLocked && (
            <div className="bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 p-4 rounded-xl flex gap-3 items-start text-sm">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <p>Bu yasal/zorunlu bir izin türüdür. Kod değeri ve silinme durumu değiştirilemez.</p>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">İzin Adı</label>
              <input 
                type="text" 
                value={formData.name}
                onChange={e => handleNameChange(e.target.value)}
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                placeholder="Örn: Yıllık İzin"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Kod</label>
              <input 
                type="text" 
                value={formData.code}
                onChange={e => setFormData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                disabled={editingType?.isLegalLocked}
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none disabled:opacity-50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Renk</label>
              <div className="flex flex-wrap gap-2">
                {COLORS.map(c => (
                  <button 
                    key={c}
                    onClick={() => setFormData(prev => ({ ...prev, color: c }))}
                    className={`w-8 h-8 rounded-full border-2 transition-all ${formData.color === c ? 'border-slate-800 dark:border-white scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4">
              <Toggle label="Bakiyeden Düşer" checked={formData.deductsFromBalance} onChange={v => setFormData(prev => ({ ...prev, deductsFromBalance: v }))} highlight={formData.deductsFromBalance} />
              <Toggle label="Ücretli İzin" checked={formData.isPaid} onChange={v => setFormData(prev => ({ ...prev, isPaid: v }))} />
              <Toggle label="Onay Gerektirir" checked={formData.requiresApproval} onChange={v => setFormData(prev => ({ ...prev, requiresApproval: v }))} />
              <Toggle label="Yarım Gün Kullanılabilir" checked={formData.allowHalfDay} onChange={v => setFormData(prev => ({ ...prev, allowHalfDay: v }))} />
              <Toggle label="Hafta Sonu Sayılır" checked={formData.countsWeekends} onChange={v => setFormData(prev => ({ ...prev, countsWeekends: v }))} />
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Max Gün/Yıl</label>
                <input 
                  type="number" 
                  value={formData.maxDaysPerYear}
                  onChange={e => setFormData(prev => ({ ...prev, maxDaysPerYear: e.target.value }))}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
                  placeholder="Sınırsız"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Min Bildirim (Gün)</label>
                <input 
                  type="number" 
                  value={formData.minNoticeDays}
                  disabled={!formData.enforceMinNotice}
                  onChange={e => setFormData(prev => ({ ...prev, minNoticeDays: parseInt(e.target.value) || 0 }))}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 disabled:opacity-40"
                />
              </div>
            </div>

            <div className="pt-2">
              <Toggle
                label="Önceden Bildirim Zorunlu"
                checked={formData.enforceMinNotice}
                onChange={v => setFormData(prev => ({ ...prev, enforceMinNotice: v }))}
              />
              <p className="text-[11px] text-slate-500 mt-1.5">
                Kapalıyken minimum bildirim süresi uygulanmaz. Açıkken yukarıdaki gün sayısı geçerlidir.
              </p>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Form Açıklama Alanı</h3>
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Alan Etiketi</label>
                <input
                  type="text"
                  value={formData.reasonFieldLabel}
                  onChange={e => setFormData(prev => ({ ...prev, reasonFieldLabel: e.target.value }))}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
                  placeholder="Örn: İzin sırasında bulunulacak adres"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Yardımcı Metin (Placeholder)</label>
                <textarea
                  value={formData.reasonFieldPlaceholder}
                  onChange={e => setFormData(prev => ({ ...prev, reasonFieldPlaceholder: e.target.value }))}
                  rows={2}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 resize-none"
                  placeholder="Kullanıcıya gösterilecek örnek metin…"
                />
              </div>
              <Toggle
                label="Alan Zorunlu"
                checked={formData.reasonFieldRequired}
                onChange={v => setFormData(prev => ({ ...prev, reasonFieldRequired: v }))}
              />
            </div>

            <div className="pt-2">
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Cinsiyet Kısıtı</label>
              <select 
                value={formData.gender}
                onChange={e => setFormData(prev => ({ ...prev, gender: e.target.value }))}
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Kısıt Yok</option>
                <option value="FEMALE">Sadece Kadın</option>
                <option value="MALE">Sadece Erkek</option>
              </select>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <button 
            onClick={handleSave}
            disabled={!formData.name || !formData.code}
            className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-medium transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {editingType ? 'Değişiklikleri Kaydet' : 'Oluştur'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Toggle({ label, checked, onChange, highlight = false }: { label: string, checked: boolean, onChange: (v: boolean) => void, highlight?: boolean }) {
  return (
    <div className={`flex flex-col justify-between p-3 rounded-xl border transition-colors cursor-pointer ${checked ? (highlight ? 'bg-rose-50 border-rose-200 dark:bg-rose-900/10 dark:border-rose-900/50' : 'bg-indigo-50 border-indigo-200 dark:bg-indigo-900/10 dark:border-indigo-900/50') : 'bg-white border-slate-200 dark:bg-slate-800 dark:border-slate-700'}`} onClick={() => onChange(!checked)}>
      <span className={`text-xs font-medium mb-3 ${checked ? (highlight ? 'text-rose-700 dark:text-rose-400' : 'text-indigo-700 dark:text-indigo-400') : 'text-slate-600 dark:text-slate-400'}`}>{label}</span>
      <div className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${checked ? (highlight ? 'bg-rose-500' : 'bg-indigo-500') : 'bg-slate-200 dark:bg-slate-700'}`}>
        <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${checked ? 'translate-x-4' : 'translate-x-1'}`} />
      </div>
    </div>
  );
}
