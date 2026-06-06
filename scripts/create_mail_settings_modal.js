const fs = require('fs');
const path = require('path');

const targetPath = path.join(__dirname, '..', 'src', 'app', 'panel', 'training-needs', 'components', 'MailSettingsModal.tsx');

const modalContent = `"use client";

import { useState, useEffect } from "react";
import { 
  X, Mail, Save, Loader2, Sparkles, AlertCircle, 
  Settings2, ChevronRight, Globe, Building2 
} from "lucide-react";
import { toast } from "sonner";

interface MailSettingsModalProps {
  onClose: () => void;
  tenantId: string | null;
  isSuperAdmin: boolean;
}

export default function MailSettingsModal({ onClose, tenantId, isSuperAdmin }: MailSettingsModalProps) {
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("INVITATION");

  const fetchSettings = async () => {
    try {
      const res = await fetch(\`/api/training-needs/settings?tenantId=\${tenantId || ""}\`);
      if (res.ok) {
        const data = await res.json();
        setTemplates(data);
      }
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
      const res = await fetch("/api/training-needs/settings", {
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
    <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md text-xs text-slate-600">
      <div className="bg-white w-full max-w-4xl rounded-[2.5rem] shadow-2xl max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-200 overflow-hidden border border-slate-100">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
           <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-100">
                <Settings2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-black text-slate-900 uppercase italic tracking-tighter">Hatırlatma & İletişim Ayarları</h2>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Süreç Mailleri & Otomatik Hatırlatma Şablonları</p>
              </div>
           </div>
           <button onClick={onClose} className="p-2.5 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 flex overflow-hidden min-h-0">
           {/* Sidebar */}
           <div className="w-64 border-r border-slate-100 bg-slate-50/50 p-6 space-y-4 flex flex-col justify-between shrink-0">
              <div className="space-y-4">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Mail Tipleri</p>
                <div className="space-y-1">
                   {[
                     { id: "INVITATION", label: "Analiz Başlangıç Maili", icon: Mail },
                     { id: "REMINDER", label: "Hatırlatma Maili", icon: AlertCircle },
                     { id: "APPROVAL", label: "Amir Onay Maili", icon: Sparkles }
                   ].map(tab => (
                     <button 
                       key={tab.id}
                       onClick={() => setActiveTab(tab.id)}
                       className={\`w-full flex items-center justify-between p-3.5 rounded-xl font-bold transition-all \${activeTab === tab.id ? 'bg-white text-indigo-600 shadow-md border border-slate-100' : 'text-slate-500 hover:bg-slate-100'}\`}
                     >
                       <div className="flex items-center gap-3">
                          <tab.icon className="w-4 h-4" />
                          {tab.label}
                       </div>
                       <ChevronRight className={\`w-4 h-4 transition-transform \${activeTab === tab.id ? 'translate-x-0' : '-translate-x-2 opacity-0'}\`} />
                     </button>
                   ))}
                </div>
              </div>

              <div className="space-y-4">
                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Şablon Kapsamı</p>
                 <div className={\`p-4 rounded-2xl border flex items-center gap-3 \${isSuperAdmin ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-indigo-50 border-indigo-200 text-indigo-900'}\`}>
                    {isSuperAdmin ? <Globe className="w-5 h-5" /> : <Building2 className="w-5 h-5" />}
                    <div className="text-[10px] font-black uppercase">
                       {isSuperAdmin ? 'Global Varsayılan' : 'Şirkete Özel'}
                    </div>
                 </div>
              </div>
           </div>

           {/* Editor */}
           <div className="flex-1 p-8 space-y-6 overflow-y-auto min-h-0">
              <div className="space-y-4">
                 <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Konu Satırı</label>
                    <input 
                      value={currentTemplate.subject || ""} 
                      onChange={e => updateTemplate(activeTab, "subject", e.target.value)}
                      placeholder="Mail konusu..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3.5 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all text-slate-800" 
                    />
                 </div>

                 <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">İçerik (HTML Desteklenir)</label>
                    <textarea 
                      value={currentTemplate.body || ""} 
                      onChange={e => updateTemplate(activeTab, "body", e.target.value)}
                      rows={10}
                      placeholder="Mail içeriği..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all text-slate-700 leading-relaxed"
                    />
                 </div>

                 {/* Değişkenler Tablosu */}
                 <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
                    <strong className="text-[10px] font-bold text-slate-700 uppercase block">Kullanılabilir Şablon Değişkenleri:</strong>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-[10px]">
                      <div><code className="bg-white border border-slate-200 px-1.5 py-0.5 rounded text-indigo-600 font-bold">{{Ad Soyad}}</code> <span className="text-slate-400 font-bold">- Personel Ad Soyad</span></div>
                      {activeTab === "INVITATION" && (
                        <>
                          <div><code className="bg-white border border-slate-200 px-1.5 py-0.5 rounded text-indigo-600 font-bold">{{Dönem Adı}}</code> <span className="text-slate-400 font-bold">- Dönem Adı</span></div>
                          <div><code className="bg-white border border-slate-200 px-1.5 py-0.5 rounded text-indigo-600 font-bold">{{Bitiş Tarihi}}</code> <span className="text-slate-400 font-bold">- Son Katılım Tarihi</span></div>
                          <div><code className="bg-white border border-slate-200 px-1.5 py-0.5 rounded text-indigo-600 font-bold">{{Sistem Linki}}</code> <span className="text-slate-400 font-bold">- Giriş Linki</span></div>
                        </>
                      )}
                      {activeTab === "APPROVAL" && (
                        <div><code className="bg-white border border-slate-200 px-1.5 py-0.5 rounded text-indigo-600 font-bold">{{Amir Ad Soyad}}</code> <span className="text-slate-400 font-bold">- Amir Ad Soyad</span></div>
                      )}
                    </div>
                 </div>

                 <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                    <button 
                      type="button" 
                      onClick={onClose}
                      className="px-6 py-2.5 border border-slate-200 hover:border-slate-300 rounded-xl font-bold bg-white text-xs"
                    >
                      Kapat
                    </button>
                    <button 
                      type="button"
                      disabled={!!saving}
                      onClick={() => handleSave(activeTab)}
                      className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition-all flex items-center gap-2 shadow-xl shadow-indigo-100 text-xs"
                    >
                      {saving === activeTab ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      Şablonu Kaydet
                    </button>
                 </div>
              </div>
           </div>
        </div>

      </div>
    </div>
  );
}
`;

fs.writeFileSync(targetPath, modalContent);
console.log('MailSettingsModal.tsx successfully created!');
