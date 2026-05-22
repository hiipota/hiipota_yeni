"use client";

import { useState, useEffect } from "react";
import { X, Save, Loader2, Mail, Info, Globe, Building2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

export function AssetSettingsModal({ onClose, tenantId, isSuperAdmin }: { onClose: () => void, tenantId: string | null, isSuperAdmin: boolean }) {
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"ASSIGNMENT" | "RETURN" | "MAINTENANCE_REMINDER" | "CRITICAL_STOCK">("ASSIGNMENT");

  const [form, setForm] = useState({
    subject: "",
    body: ""
  });

  useEffect(() => {
    fetchTemplates();
  }, [tenantId]);

  const fetchTemplates = async () => {
    setLoading(true);
    const res = await fetch(`/api/assets/settings?tenantId=${tenantId || ""}`);
    const data = await res.json();
    setTemplates(data.templates || []);
    setLoading(false);
  };

  useEffect(() => {
    // Current tenant template has priority, otherwise use global (null)
    const currentTemplate = templates.find(t => t.type === activeTab && t.tenantId === (isSuperAdmin ? (tenantId || null) : tenantId)) 
                        || templates.find(t => t.type === activeTab && t.tenantId === null);
    
    if (currentTemplate) {
      setForm({ subject: currentTemplate.subject, body: currentTemplate.body });
    } else {
      setForm({ subject: "", body: "" });
    }
  }, [activeTab, templates]);

  const handleSave = async () => {
    setSaving(true);
    const res = await fetch("/api/assets/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: activeTab,
        subject: form.subject,
        body: form.body,
        tenantId: isSuperAdmin ? (tenantId || null) : tenantId
      })
    });

    if (res.ok) {
      toast.success("Şablon başarıyla kaydedildi.");
      fetchTemplates();
    } else {
      toast.error("Kaydedilirken bir hata oluştu.");
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-3xl rounded-[3rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
        <div className="bg-slate-800 p-8 text-white flex justify-between items-center relative overflow-hidden">
          <div className="flex items-center gap-3 relative z-10">
            <div className="w-10 h-10 bg-white/10 rounded-2xl flex items-center justify-center">
              <Mail className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-black text-xl">Zimmet Modülü Ayarları</h2>
              <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                {isSuperAdmin && !tenantId ? "Global Şablon Yönetimi" : "Şirket Özel Şablonları"}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-2xl transition-all relative z-10"><X className="w-6 h-6" /></button>
        </div>

        <div className="flex h-[500px]">
          {/* Sidebar Tabs */}
          <div className="w-64 bg-slate-50 border-r border-slate-100 p-4 space-y-2">
             <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-4 mb-4 italic">E-Posta Şablonları</p>
             {[
               { id: "ASSIGNMENT", label: "Yeni Atama", icon: <Building2 className="w-4 h-4" /> },
               { id: "RETURN", label: "İade Onayı", icon: <X className="w-4 h-4" /> },
               { id: "MAINTENANCE_REMINDER", label: "Bakım Hatırlatıcı", icon: <Info className="w-4 h-4" /> },
               { id: "CRITICAL_STOCK", label: "Kritik Stok", icon: <AlertTriangle className="w-4 h-4" /> }
             ].map(tab => (
               <button
                 key={tab.id}
                 onClick={() => setActiveTab(tab.id as any)}
                 className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-[11px] font-black uppercase italic transition-all ${activeTab === tab.id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'text-slate-500 hover:bg-slate-100'}`}
               >
                 {tab.icon}
                 {tab.label}
               </button>
             ))}
          </div>

          {/* Content */}
          <div className="flex-1 p-8 overflow-y-auto custom-scrollbar space-y-6">
             {loading ? (
               <div className="h-full flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>
             ) : activeTab === "CRITICAL_STOCK" ? (
                <div className="space-y-6 animate-in slide-in-from-right-4">
                   <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                         <p className="text-[10px] font-black text-indigo-900 uppercase">Kritik Stok Bildirimi</p>
                         <p className="text-[10px] text-indigo-700 font-medium">Belirlenen kategorilerde envanter sayısı bu değerin altına düştüğünde sistem otomatik bildirim üretir.</p>
                      </div>
                   </div>
                   
                   <div className="space-y-4">
                      {["Laptop", "Telefon", "Tablet", "Monitör"].map(cat => (
                        <div key={cat} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                           <span className="text-xs font-black text-slate-700 uppercase italic">{cat}</span>
                           <div className="flex items-center gap-2">
                              <span className="text-[10px] font-bold text-slate-400">Limit:</span>
                              <input 
                                type="number" 
                                placeholder="0"
                                className="w-20 px-3 py-2 border-2 border-white rounded-xl text-center font-black text-sm outline-none focus:border-indigo-500"
                              />
                           </div>
                        </div>
                      ))}
                   </div>
                   
                   <div className="flex justify-end gap-3 pt-4">
                      <button 
                        onClick={() => toast.info("Stok limitleri kaydedildi (Simülasyon)")}
                        className="px-8 py-4 bg-indigo-600 text-white rounded-[2rem] font-black text-xs uppercase italic flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100"
                      >
                        <Save className="w-4 h-4" /> Limitleri Kaydet
                      </button>
                   </div>
                </div>
             ) : (
               <>
                 <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex items-start gap-3">
                    <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                       <p className="text-[10px] font-black text-amber-900 uppercase">Dinamik Alanlar</p>
                       <p className="text-[10px] text-amber-700 font-medium">Şablonda şu etiketleri kullanabilirsiniz: <code className="bg-white/50 px-1 rounded">{"{{employeeName}}"}</code>, <code className="bg-white/50 px-1 rounded">{"{{assetName}}"}</code>, <code className="bg-white/50 px-1 rounded">{"{{serialNumber}}"}</code>, <code className="bg-white/50 px-1 rounded">{"{{brand}}"}</code>, <code className="bg-white/50 px-1 rounded">{"{{model}}"}</code></p>
                    </div>
                 </div>

                 <div className="space-y-4">
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">E-Posta Konusu</label>
                       <input 
                         type="text" 
                         value={form.subject}
                         onChange={e => setForm({...form, subject: e.target.value})}
                         className="w-full px-5 py-4 border-2 border-slate-100 rounded-2xl text-sm focus:border-indigo-500 outline-none transition-all bg-slate-50 font-bold"
                       />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Mesaj İçeriği</label>
                       <textarea 
                         value={form.body}
                         onChange={e => setForm({...form, body: e.target.value})}
                         className="w-full px-5 py-4 border-2 border-slate-100 rounded-2xl text-sm focus:border-indigo-500 outline-none transition-all bg-slate-50 min-h-[200px] font-medium"
                       />
                    </div>
                 </div>

                 <div className="flex justify-end gap-3 pt-4">
                    <button 
                      onClick={handleSave}
                      disabled={saving}
                      className="px-8 py-4 bg-indigo-600 text-white rounded-[2rem] font-black text-xs uppercase italic flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100"
                    >
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      Ayarları Kaydet
                    </button>
                 </div>
               </>
             )}
          </div>
        </div>
      </div>
    </div>
  );
}
