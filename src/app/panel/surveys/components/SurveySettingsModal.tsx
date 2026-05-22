"use client";

import { useState, useEffect } from "react";
import { 
  X, Mail, Save, Loader2, Sparkles, AlertCircle, 
  Settings2, ChevronRight, Globe, Building2 
} from "lucide-react";
import { toast } from "sonner";

interface SurveySettingsModalProps {
  onClose: () => void;
  tenantId: string | null;
  isSuperAdmin: boolean;
}

export function SurveySettingsModal({ onClose, tenantId, isSuperAdmin }: SurveySettingsModalProps) {
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("INVITATION");

  const fetchSettings = async () => {
    try {
      const res = await fetch(`/api/surveys/settings?tenantId=${tenantId || ""}`);
      const data = await res.json();
      setTemplates(data.templates);
    } catch (err) {
      toast.error("Ayarlar yüklenemedi.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSettings(); }, []);

  const handleSave = async (type: string) => {
    const template = templates.find(t => t.type === type);
    if (!template) return;

    setSaving(type);
    try {
      const res = await fetch("/api/surveys/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: isSuperAdmin ? null : tenantId, // Super admin edits global defaults
          type,
          subject: template.subject,
          body: template.body
        })
      });

      if (res.ok) {
        toast.success("Mail şablonu başarıyla kaydedildi.");
        fetchSettings();
      } else {
        throw new Error();
      }
    } catch (err) {
      toast.error("Kaydetme sırasında bir hata oluştu.");
    } finally {
      setSaving(null);
    }
  };

  const updateTemplate = (type: string, key: string, val: string) => {
    setTemplates(prev => prev.map(t => t.type === type ? { ...t, [key]: val } : t));
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-900/60 backdrop-blur-md">
        <Loader2 className="w-12 h-12 text-white animate-spin" />
      </div>
    );
  }

  const currentTemplate = templates.find(t => t.type === activeTab) || { subject: "", body: "" };

  return (
    <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-4xl rounded-[2.5rem] shadow-2xl max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-200 overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
           <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-100">
                <Settings2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-black text-slate-900 uppercase italic tracking-tighter">Modül Ayarları</h2>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Kurumsal İletişim & Mail Şablonları</p>
              </div>
           </div>
           <button onClick={onClose} className="w-10 h-10 hover:bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 transition-all">✕</button>
        </div>

        <div className="flex-1 flex overflow-hidden">
           {/* Sidebar */}
           <div className="w-64 border-r border-slate-100 bg-slate-50/50 p-6 space-y-4">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Mail Tipleri</p>
              <div className="space-y-1">
                 {[
                   { id: "INVITATION", label: "Davet Maili", icon: Mail },
                   { id: "REMINDER", label: "Hatırlatma Maili", icon: AlertCircle },
                   { id: "COMPLETION", label: "Teşekkür Maili", icon: Sparkles }
                 ].map(tab => (
                   <button 
                     key={tab.id}
                     onClick={() => setActiveTab(tab.id)}
                     className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-black transition-all ${activeTab === tab.id ? 'bg-white text-indigo-600 shadow-md border border-slate-100' : 'text-slate-500 hover:bg-slate-100'}`}
                   >
                     <div className="flex items-center gap-3">
                        <tab.icon className="w-4 h-4" />
                        {tab.label}
                     </div>
                     <ChevronRight className={`w-4 h-4 transition-transform ${activeTab === tab.id ? 'translate-x-0' : '-translate-x-2 opacity-0'}`} />
                   </button>
                 ))}
              </div>

              <div className="pt-8 space-y-4">
                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Kapsam</p>
                 <div className={`p-4 rounded-2xl border flex items-center gap-3 ${isSuperAdmin ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-indigo-50 border-indigo-200 text-indigo-900'}`}>
                    {isSuperAdmin ? <Globe className="w-5 h-5" /> : <Building2 className="w-5 h-5" />}
                    <div className="text-[10px] font-black uppercase">
                       {isSuperAdmin ? 'Global Varsayılan' : 'Şirket Özel'}
                    </div>
                 </div>
              </div>
           </div>

           {/* Editor */}
           <div className="flex-1 p-10 space-y-8 overflow-y-auto custom-scrollbar">
              <div className="space-y-6">
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Konu Satırı</label>
                    <input 
                      value={currentTemplate.subject || ""} 
                      onChange={e => updateTemplate(activeTab, "subject", e.target.value)}
                      placeholder="Mail konusu..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all" 
                    />
                 </div>

                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">İçerik (HTML Desteklenir)</label>
                    <textarea 
                      value={currentTemplate.body || ""} 
                      onChange={e => updateTemplate(activeTab, "body", e.target.value)}
                      rows={12}
                      placeholder="Mail içeriği..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-[2rem] px-6 py-6 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all resize-none custom-scrollbar" 
                    />
                 </div>

                 <div className="bg-indigo-50 rounded-2xl p-6 border border-indigo-100 space-y-3">
                    <p className="text-[10px] font-black text-indigo-900 uppercase tracking-widest">Kullanılabilir Değişkenler</p>
                    <div className="flex flex-wrap gap-2">
                       {["{employee_name}", "{survey_title}", "{survey_link}", "{company_name}", "{end_date}"].map(v => (
                         <code key={v} className="bg-white px-2 py-1 rounded-lg border border-indigo-200 text-[10px] font-bold text-indigo-600">{v}</code>
                       ))}
                    </div>
                 </div>
              </div>

              <div className="flex justify-end pt-4">
                 <button 
                   onClick={() => handleSave(activeTab)}
                   disabled={saving === activeTab}
                   className="px-10 py-4 bg-indigo-600 text-white rounded-2xl text-sm font-black hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 flex items-center gap-3 disabled:opacity-50"
                 >
                   {saving === activeTab ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                   Değişiklikleri Kaydet
                 </button>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
