"use client";

import { useState, useEffect } from "react";
import { X, Save, Loader2, Package, Tag, Hash, Plus, AlertCircle } from "lucide-react";

interface Employee { id: string; firstName: string; lastName: string; }
interface Tenant { id: string; name: string; }

const CATEGORIES = ["Laptop", "Telefon", "Tablet", "Monitör", "Aksesuar", "Mobilya", "Araç", "Diğer"];

export function AddAssetModal({ onClose, onSuccess, isSuperAdmin }: { onClose: () => void, onSuccess: () => void, isSuperAdmin: boolean }) {
  const [form, setForm] = useState({ 
    name: "", brand: "", model: "", category: "Laptop", serialNumber: "", tenantId: "", 
    condition: "Sıfır", images: [] as string[],
    employeeId: "", assignedAt: new Date().toISOString().split('T')[0],
    purchasePrice: 0,
    warrantyExpiry: "", nextMaintenance: "", costCenter: "",
    specifications: "{}"
  });
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showCustomCatInput, setShowCustomCatInput] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [isInstantAssign, setIsInstantAssign] = useState(false);

  useEffect(() => {
    if (isSuperAdmin) {
      fetch("/api/admin/tenants").then(r => r.json()).then(d => setTenants(d.tenants ?? []));
    }
    fetch("/api/assets").then(r => r.json()).then(d => setCustomCategories(d.customCategories ?? []));
  }, [isSuperAdmin]);

  useEffect(() => {
    const tid = isSuperAdmin ? form.tenantId : "";
    if (isInstantAssign) {
      fetch(`/api/employees?tenantId=${tid}&limit=1000`)
        .then(r => r.json())
        .then(d => setEmployees(d.employees ?? []));
    }
  }, [isInstantAssign, form.tenantId, isSuperAdmin]);

  const handleAddCategory = async () => {
    if (!newCatName) return;
    const res = await fetch("/api/assets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ADD_CUSTOM_CATEGORY", categoryName: newCatName, tenantId: form.tenantId })
    });
    if (res.ok) {
      setCustomCategories([...customCategories, newCatName]);
      setForm({ ...form, category: newCatName });
      setShowCustomCatInput(false);
      setNewCatName("");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && form.images.length < 3) {
      const fakeUrl = URL.createObjectURL(file);
      setForm({ ...form, images: [...form.images, fakeUrl] });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/assets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        employeeId: isInstantAssign ? form.employeeId : "",
        assignedAt: isInstantAssign ? form.assignedAt : null
      })
    });
    const d = await res.json();
    setLoading(false);
    if (d.success) onSuccess(); else setError(d.error);
  };

  const allCategories = [...new Set([...CATEGORIES, ...customCategories])];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300 border border-white/20">
        <div className="bg-indigo-600 p-8 text-white flex justify-between items-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl"></div>
          <div className="flex items-center gap-3 relative z-10">
            <div className="w-10 h-10 bg-white/20 rounded-2xl flex items-center justify-center">
              <Package className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-black text-xl">Yeni Zimmet Kaydı</h2>
              <p className="text-indigo-100 text-[10px] font-bold uppercase tracking-widest">Envanter Girişi</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-2xl transition-all relative z-10"><X className="w-6 h-6" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-10 space-y-6 max-h-[80vh] overflow-y-auto custom-scrollbar">
          {error && <div className="p-4 bg-red-50 border-2 border-red-100 text-red-600 text-xs rounded-2xl font-black flex items-center gap-2">
            <AlertCircle className="w-4 h-4" /> {error}
          </div>}
          
          {isSuperAdmin && (
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Şirket</label>
              <select required value={form.tenantId} onChange={e => setForm({...form, tenantId: e.target.value})}
                className="w-full border-2 border-slate-100 rounded-2xl px-5 py-4 text-sm focus:border-indigo-500 outline-none transition-all bg-slate-50 font-bold">
                <option value="">Şirket seçin...</option>
                {tenants.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Varlık Temel Bilgileri</label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative">
                <Tag className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input required type="text" placeholder="Varlık Adı (Örn: Macbook Pro)" value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                  className="w-full pl-12 pr-5 py-4 border-2 border-slate-100 rounded-2xl text-sm focus:border-indigo-500 outline-none transition-all bg-slate-50 font-bold" />
              </div>
              <div className="relative">
                <Hash className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input type="text" placeholder="Seri Numarası" value={form.serialNumber} onChange={e => setForm({...form, serialNumber: e.target.value})}
                  className="w-full pl-12 pr-5 py-4 border-2 border-slate-100 rounded-2xl text-sm font-mono focus:border-indigo-500 outline-none transition-all bg-slate-50" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input type="text" placeholder="Marka" value={form.brand} onChange={e => setForm({...form, brand: e.target.value})}
                className="w-full px-5 py-4 border-2 border-slate-100 rounded-2xl text-sm focus:border-indigo-500 outline-none transition-all bg-slate-50 font-bold" />
              <input type="text" placeholder="Model" value={form.model} onChange={e => setForm({...form, model: e.target.value})}
                className="w-full px-5 py-4 border-2 border-slate-100 rounded-2xl text-sm focus:border-indigo-500 outline-none transition-all bg-slate-50 font-bold" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Kategori</label>
              {showCustomCatInput ? (
                <div className="flex gap-2">
                  <input type="text" placeholder="Yeni Kategori..." value={newCatName} onChange={e => setNewCatName(e.target.value)}
                    className="flex-1 border-2 border-indigo-100 rounded-2xl px-4 py-3 text-sm outline-none font-bold" />
                  <button type="button" onClick={handleAddCategory} className="bg-indigo-600 text-white px-4 rounded-2xl font-bold text-xs italic">Ekle</button>
                </div>
              ) : (
                <div className="relative">
                  <select required value={form.category} onChange={e => setForm({...form, category: e.target.value})}
                    className="w-full border-2 border-slate-100 rounded-2xl px-5 py-4 text-sm focus:border-indigo-500 outline-none transition-all bg-slate-50 font-bold">
                    {allCategories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <button type="button" onClick={() => setShowCustomCatInput(true)} className="absolute right-10 top-1/2 -translate-y-1/2 text-indigo-600"><Plus className="w-4 h-4" /></button>
                </div>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Alış Fiyatı (₺)</label>
              <input type="number" value={form.purchasePrice} onChange={e => setForm({...form, purchasePrice: parseFloat(e.target.value) || 0})}
                className="w-full px-5 py-4 border-2 border-slate-100 rounded-2xl text-sm focus:border-indigo-500 outline-none transition-all bg-slate-50 font-bold" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Garanti & Bakım & Maliyet</label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
               <div className="space-y-1">
                 <span className="text-[8px] font-black text-slate-400 ml-1">GARANTİ BİTİŞ</span>
                 <input type="date" value={form.warrantyExpiry} onChange={e => setForm({...form, warrantyExpiry: e.target.value})}
                  className="w-full px-4 py-3 border-2 border-slate-100 rounded-2xl text-xs outline-none bg-slate-50 font-bold" />
               </div>
               <div className="space-y-1">
                 <span className="text-[8px] font-black text-slate-400 ml-1">PERİYODİK BAKIM</span>
                 <input type="date" value={form.nextMaintenance} onChange={e => setForm({...form, nextMaintenance: e.target.value})}
                  className="w-full px-4 py-3 border-2 border-slate-100 rounded-2xl text-xs outline-none bg-slate-50 font-bold" />
               </div>
               <div className="space-y-1">
                 <span className="text-[8px] font-black text-slate-400 ml-1">MALİYET MERKEZİ</span>
                 <input type="text" placeholder="Örn: Ar-Ge" value={form.costCenter} onChange={e => setForm({...form, costCenter: e.target.value})}
                  className="w-full px-4 py-3 border-2 border-slate-100 rounded-2xl text-xs outline-none bg-slate-50 font-bold" />
               </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Teknik Özellikler (JSON)</label>
            <textarea 
              placeholder='{"RAM": "32GB", "CPU": "M2"}'
              value={form.specifications}
              onChange={e => setForm({...form, specifications: e.target.value})}
              className="w-full border-2 border-slate-100 rounded-2xl px-5 py-4 text-xs font-mono focus:border-indigo-500 outline-none transition-all bg-slate-50 min-h-[60px]"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Cihaz Durumu (Açıklama)</label>
            <textarea 
              placeholder="Kondisyon açıklaması..."
              value={form.condition}
              onChange={e => setForm({...form, condition: e.target.value})}
              className="w-full border-2 border-slate-100 rounded-2xl px-5 py-4 text-sm focus:border-indigo-500 outline-none transition-all bg-slate-50 min-h-[80px] font-medium"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Fotoğraflar (Maks 3)</label>
            <div className="flex gap-4">
              {form.images.map((img, i) => (
                <div key={i} className="relative w-20 h-20 rounded-2xl overflow-hidden border-2 border-slate-100 shadow-sm">
                  <img src={img} className="w-full h-full object-cover" />
                  <button type="button" onClick={() => setForm({...form, images: form.images.filter((_, idx) => idx !== i)})}
                    className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-0.5"><X className="w-3 h-3" /></button>
                </div>
              ))}
              {form.images.length < 3 && (
                <label className="w-20 h-20 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50 transition-all text-slate-400">
                  <Plus className="w-5 h-5 mb-1" />
                  <span className="text-[8px] font-black">EKLE</span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                </label>
              )}
            </div>
          </div>

          <button type="submit" disabled={loading} className="w-full py-5 bg-indigo-600 text-white rounded-[2rem] font-black text-sm hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200 mt-4 flex items-center justify-center gap-3">
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
            Zimmeti Kaydet
          </button>
        </form>
      </div>
    </div>
  );
}
