"use client";

import { useState, useEffect } from "react";
import { 
  Settings, Save, Shield, Mail, AlertTriangle, 
  Trash2, Plus, Info, Receipt, Wallet, 
  Clock, CheckCircle2, X, Sparkles
} from "lucide-react";
import { useSession } from "next-auth/react";
import ModuleBanner from "@/components/ModuleBanner";
import { clsx } from "clsx";

const PERIODS = [
  { id: "DAILY", label: "Günlük" },
  { id: "WEEKLY", label: "Haftalık" },
  { id: "MONTHLY", label: "Aylık" }
];

const CATEGORIES = [
  { id: "YEMEK", label: "Yemek & İkram" },
  { id: "ULASIM", label: "Ulaşım & Taksi" },
  { id: "KONAKLAMA", label: "Konaklama" },
  { id: "OFIS", label: "Ofis Malzemesi" },
  { id: "DIGER", label: "Diğer" },
];

export default function ExpenseSettingsPage() {
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState("LIMITS");
  const [limits, setLimits] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setIsLoading(true);
    try {
      const [limitRes, tempRes] = await Promise.all([
        fetch("/api/expenses/settings/limits"),
        fetch("/api/expenses/settings/templates")
      ]);
      
      if (limitRes.ok) setLimits(await limitRes.json());
      if (tempRes.ok) setTemplates(await tempRes.json());
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveLimit = async (limit: any) => {
    setSaving(true);
    try {
      const res = await fetch("/api/expenses/settings/limits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(limit)
      });
      if (res.ok) await fetchSettings();
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTemplate = async (template: any) => {
    setSaving(true);
    try {
      const res = await fetch("/api/expenses/settings/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(template)
      });
      if (res.ok) await fetchSettings();
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const deleteLimit = async (id: string) => {
    if (!confirm("Bu limiti silmek istediğinize emin misiniz?")) return;
    try {
      await fetch(`/api/expenses/settings/limits/${id}`, { method: "DELETE" });
      await fetchSettings();
    } catch (e) {}
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="MASRAF AYARLARI"
          subtitle="Limit yönetimi, onay akışları ve kurumsal iletişim şablonlarını buradan yönetin."
          icon={<Settings className="w-6 h-6 text-indigo-500" />}
        />
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Navigation Sidebar */}
        <div className="lg:w-72 shrink-0">
          <div className="bg-white p-6 rounded-[3rem] border border-slate-100 shadow-xl space-y-2 sticky top-24">
            {[
              { id: "LIMITS", label: "Limit Yönetimi", icon: Wallet, color: "text-emerald-600 bg-emerald-50" },
              { id: "TEMPLATES", label: "Mail Şablonları", icon: Mail, color: "text-blue-600 bg-blue-50" },
              { id: "INTEGRATION", label: "Entegrasyon", icon: Shield, color: "text-purple-600 bg-purple-50" }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={clsx(
                  "w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all font-black text-[10px] uppercase tracking-widest",
                  activeTab === tab.id ? `${tab.color} shadow-lg shadow-slate-100 scale-105` : "text-slate-400 hover:bg-slate-50"
                )}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 min-w-0">
          {activeTab === "LIMITS" && (
            <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-8">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-black text-slate-900 tracking-tight">Kategori Limitleri</h3>
                  <p className="text-slate-400 text-sm font-medium">Harcama türlerine göre personel üst limitlerini belirleyin.</p>
                </div>
                <button 
                  onClick={() => handleSaveLimit({ category: "YEMEK", limitAmount: 0, period: "MONTHLY" })}
                  className="flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase italic hover:bg-emerald-500 transition-all shadow-lg shadow-emerald-100"
                >
                  <Plus className="w-4 h-4" />
                  YENİ LİMİT
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {limits.map((limit, idx) => (
                  <div key={limit.id || idx} className="p-8 bg-slate-50 rounded-[2.5rem] border-2 border-transparent hover:border-emerald-200 transition-all group relative">
                    <button 
                      onClick={() => deleteLimit(limit.id)}
                      className="absolute top-6 right-6 p-2 text-slate-300 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <div className="space-y-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm">
                          <Receipt className="w-6 h-6 text-emerald-600" />
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">KATEGORİ</p>
                          <select 
                            value={limit.category}
                            onChange={(e) => {
                              const newLimits = [...limits];
                              newLimits[idx].category = e.target.value;
                              setLimits(newLimits);
                            }}
                            className="bg-transparent font-black text-slate-900 outline-none appearance-none cursor-pointer"
                          >
                            {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">PERİYOT</label>
                          <select 
                            value={limit.period}
                            onChange={(e) => {
                              const newLimits = [...limits];
                              newLimits[idx].period = e.target.value;
                              setLimits(newLimits);
                            }}
                            className="w-full px-4 py-3 bg-white rounded-xl border border-slate-100 font-bold text-xs"
                          >
                            {PERIODS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">LİMİT (₺)</label>
                          <input 
                            type="number"
                            value={limit.limitAmount}
                            onChange={(e) => {
                              const newLimits = [...limits];
                              newLimits[idx].limitAmount = parseFloat(e.target.value);
                              setLimits(newLimits);
                            }}
                            className="w-full px-4 py-3 bg-white rounded-xl border border-slate-100 font-black text-xs"
                          />
                        </div>
                      </div>
                      <button 
                        onClick={() => handleSaveLimit(limit)}
                        className="w-full py-3 bg-white text-emerald-600 border border-emerald-100 rounded-2xl font-black text-[10px] uppercase hover:bg-emerald-600 hover:text-white transition-all"
                      >
                        GÜNCELLE
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "TEMPLATES" && (
            <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-8">
              <div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">Kurumsal Bildirim Şablonları</h3>
                <p className="text-slate-400 text-sm font-medium">Süreçlerdeki otomatik maillerin dilini ve içeriğini özelleştirin.</p>
              </div>

              <div className="space-y-6">
                {templates.map((temp, idx) => (
                  <div key={temp.id || idx} className="p-8 bg-slate-50 rounded-[2.5rem] border-2 border-transparent hover:border-blue-200 transition-all space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm">
                          <Mail className="w-6 h-6 text-blue-600" />
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">İŞLEM TÜRÜ</p>
                          <p className="font-black text-slate-900">{temp.type.replace('_', ' ')}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={clsx("px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest", temp.tenantId ? "bg-blue-100 text-blue-700" : "bg-slate-200 text-slate-600")}>
                          {temp.tenantId ? "ÖZEL ŞABLON" : "VARSAYILAN"}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">MAİL KONUSU</label>
                        <input 
                          type="text"
                          value={temp.subject}
                          onChange={(e) => {
                            const newTemps = [...templates];
                            newTemps[idx].subject = e.target.value;
                            setTemplates(newTemps);
                          }}
                          className="w-full px-6 py-4 bg-white rounded-2xl border border-slate-100 font-bold text-slate-700 outline-none focus:border-blue-500 transition-all"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">MAİL İÇERİĞİ</label>
                        <textarea 
                          rows={4}
                          value={temp.body}
                          onChange={(e) => {
                            const newTemps = [...templates];
                            newTemps[idx].body = e.target.value;
                            setTemplates(newTemps);
                          }}
                          className="w-full px-6 py-4 bg-white rounded-2xl border border-slate-100 font-medium text-slate-600 text-sm outline-none focus:border-blue-500 transition-all resize-none"
                        />
                      </div>
                      <div className="flex items-center justify-between">
                         <div className="flex items-center gap-2 text-[10px] font-black text-slate-400">
                           <Info className="w-4 h-4" />
                           Değişkenler: [TITLE], [AMOUNT], [EMPLOYEE_NAME], [MANAGER_NAME]
                         </div>
                         <button 
                          onClick={() => handleSaveTemplate(temp)}
                          className="px-8 py-3 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase hover:bg-slate-900 transition-all shadow-lg shadow-blue-100"
                        >
                          ŞABLONU KAYDET
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "INTEGRATION" && (
            <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-xl text-center space-y-8 py-20 relative overflow-hidden">
              <Sparkles className="absolute top-10 right-10 w-20 h-20 text-slate-50" />
              <div className="w-24 h-24 bg-purple-50 rounded-[2.5rem] flex items-center justify-center mx-auto mb-8">
                <Shield className="w-12 h-12 text-purple-600" />
              </div>
              <div className="max-w-md mx-auto space-y-4">
                <h3 className="text-3xl font-black text-slate-900 tracking-tight">Muhasebe & ERP Entegrasyonu</h3>
                <p className="text-slate-500 font-medium leading-relaxed">
                  Onaylanan masrafları SAP, Logo veya Mikro gibi sistemlerinize otomatik aktarmak için API servislerini bağlayın.
                </p>
                <div className="pt-8">
                  <button className="px-12 py-5 bg-slate-900 text-white rounded-[2rem] font-black text-xs uppercase tracking-widest hover:scale-105 transition-all shadow-2xl">
                    BAĞLANTIYI YAPILANDIR
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
