"use client";

import { useState, useEffect } from "react";
import { X, Save, Loader2, Edit2 } from "lucide-react";

interface Employee { id: string; firstName: string; lastName: string; }

export function EditAssetModal({ asset, onClose, onSuccess }: { asset: any, onClose: () => void, onSuccess: () => void }) {
  const [form, setForm] = useState({ ...asset, employeeId: asset.employeeId || "", purchasePrice: asset.purchasePrice || 0 });
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`/api/employees?tenantId=${asset.tenantId}&limit=1000`)
      .then(r => r.json())
      .then(d => setEmployees(d.employees ?? []));
  }, [asset.tenantId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await fetch(`/api/assets/${asset.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        status: form.employeeId ? "ASSIGNED" : (form.status === "ASSIGNED" ? "AVAILABLE" : form.status)
      })
    });
    setLoading(false);
    if (res.ok) onSuccess();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-lg rounded-[3rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
        <div className="bg-indigo-600 p-8 text-white flex justify-between items-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl"></div>
          <div className="flex items-center gap-3 relative z-10">
            <Edit2 className="w-8 h-8" />
            <h2 className="font-black text-xl">Zimmet Düzenle</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-2xl transition-all relative z-10"><X className="w-6 h-6" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-10 space-y-6 max-h-[80vh] overflow-y-auto custom-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Varlık Adı</label>
              <input required type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                className="w-full px-5 py-4 border-2 border-slate-100 rounded-2xl text-sm focus:border-indigo-500 outline-none transition-all bg-slate-50 font-bold" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Seri Numarası</label>
              <input type="text" value={form.serialNumber || ""} onChange={e => setForm({...form, serialNumber: e.target.value})}
                className="w-full px-5 py-4 border-2 border-slate-100 rounded-2xl text-sm font-mono focus:border-indigo-500 outline-none transition-all bg-slate-50" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Marka</label>
              <input type="text" value={form.brand || ""} onChange={e => setForm({...form, brand: e.target.value})}
                className="w-full px-5 py-4 border-2 border-slate-100 rounded-2xl text-sm focus:border-indigo-500 outline-none transition-all bg-slate-50 font-bold" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Model</label>
              <input type="text" value={form.model || ""} onChange={e => setForm({...form, model: e.target.value})}
                className="w-full px-5 py-4 border-2 border-slate-100 rounded-2xl text-sm focus:border-indigo-500 outline-none transition-all bg-slate-50 font-bold" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <span className="text-[8px] font-black text-slate-400 ml-1">GARANTİ BİTİŞ</span>
              <input type="date" value={form.warrantyExpiry ? new Date(form.warrantyExpiry).toISOString().split('T')[0] : ""} onChange={e => setForm({...form, warrantyExpiry: e.target.value})}
               className="w-full px-4 py-3 border-2 border-slate-100 rounded-2xl text-xs outline-none bg-slate-50 font-bold" />
            </div>
            <div className="space-y-1">
              <span className="text-[8px] font-black text-slate-400 ml-1">PERİYODİK BAKIM</span>
              <input type="date" value={form.nextMaintenance ? new Date(form.nextMaintenance).toISOString().split('T')[0] : ""} onChange={e => setForm({...form, nextMaintenance: e.target.value})}
               className="w-full px-4 py-3 border-2 border-slate-100 rounded-2xl text-xs outline-none bg-slate-50 font-bold" />
            </div>
            <div className="space-y-1">
              <span className="text-[8px] font-black text-slate-400 ml-1">MALİYET MERKEZİ</span>
              <input type="text" value={form.costCenter || ""} onChange={e => setForm({...form, costCenter: e.target.value})}
               className="w-full px-4 py-3 border-2 border-slate-100 rounded-2xl text-xs outline-none bg-slate-50 font-bold" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Kondisyon</label>
              <select value={form.condition || "Sıfır"} onChange={e => setForm({...form, condition: e.target.value})}
                className="w-full border-2 border-slate-100 rounded-2xl px-5 py-4 text-sm focus:border-indigo-500 outline-none transition-all bg-slate-50 font-bold">
                <option value="Sıfır">Sıfır</option>
                <option value="İyi">İyi</option>
                <option value="Kullanılmış">Kullanılmış</option>
                <option value="Eski">Eski</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Alış Fiyatı (₺)</label>
              <input type="number" value={form.purchasePrice} onChange={e => setForm({...form, purchasePrice: parseFloat(e.target.value) || 0})}
                className="w-full px-5 py-4 border-2 border-slate-100 rounded-2xl text-sm focus:border-indigo-500 outline-none transition-all bg-slate-50 font-bold" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Teknik Özellikler (JSON)</label>
            <textarea 
              value={form.specifications || "{}"}
              onChange={e => setForm({...form, specifications: e.target.value})}
              className="w-full border-2 border-slate-100 rounded-2xl px-5 py-4 text-xs font-mono focus:border-indigo-500 outline-none transition-all bg-slate-50 min-h-[60px]"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Zimmetli Personel</label>
            <select 
              value={form.employeeId} 
              onChange={e => setForm({...form, employeeId: e.target.value})}
              className="w-full border-2 border-slate-100 rounded-2xl px-5 py-4 text-sm focus:border-indigo-500 outline-none transition-all bg-slate-50 font-black"
            >
              <option value="">IT Envanteri (Boşta)</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.firstName} {e.lastName}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Durum / Açıklama</label>
            <textarea value={form.condition || ""} onChange={e => setForm({...form, condition: e.target.value})}
              className="w-full px-5 py-4 border-2 border-slate-100 rounded-2xl text-sm focus:border-indigo-500 outline-none transition-all bg-slate-50 min-h-[100px] font-medium" />
          </div>
          <button type="submit" disabled={loading} className="w-full py-5 bg-indigo-600 text-white rounded-[2rem] font-black text-sm hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200">
            {loading ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : "Değişiklikleri Kaydet"}
          </button>
        </form>
      </div>
    </div>
  );
}
