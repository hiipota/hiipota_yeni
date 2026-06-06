"use client";

import { useState, useEffect } from "react";
import { 
  Bot, X, CheckCircle2, AlertTriangle, 
  Settings2, Key, Play, Loader2, Save
} from "lucide-react";
import { toast } from "react-hot-toast";
import { clsx } from "clsx";

interface TenantAISetting {
  id: string;
  name: string;
  aiAssistantEnabled: boolean;
  aiApiKey: string | null;
  allowGlobalAi: boolean;
}

export default function AiAssistantControlModal({ onClose }: { onClose: () => void }) {
  const [tenants, setTenants] = useState<TenantAISetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingKeys, setEditingKeys] = useState<Record<string, string>>({});
  const [testingKey, setTestingKey] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [testPassedId, setTestPassedId] = useState<string | null>(null);

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/admin/ai-settings");
      const data = await res.json();
      setTenants(data);
    } catch (err) {
      toast.error("Ayarlar yüklenemedi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleToggle = async (id: string, enabled: boolean) => {
    setTenants(prev => prev.map(t => t.id === id ? { ...t, aiAssistantEnabled: enabled } : t));
    
    if (!enabled) {
      try {
        await fetch("/api/admin/ai-settings", {
          method: "PATCH",
          body: JSON.stringify({ tenantId: id, enabled: false })
        });
        toast.success("AI Assistant devre dışı bırakıldı");
        setTestPassedId(null);
      } catch (err) {
        toast.error("Güncelleme başarısız");
      }
    } else {
      toast("Lütfen aktivasyon için API anahtarını doğrulayıp kaydediniz.", { icon: "ℹ️" });
    }
  };

  const handleGlobalToggle = async (id: string, allow: boolean) => {
    setTenants(prev => prev.map(t => t.id === id ? { ...t, allowGlobalAi: allow } : t));
    try {
      await fetch("/api/admin/ai-settings", {
        method: "PATCH",
        body: JSON.stringify({ tenantId: id, allowGlobalAi: allow })
      });
      toast.success(allow ? "Global AI yetkisi verildi" : "Global AI yetkisi kaldırıldı");
    } catch (err) {
      toast.error("Güncelleme başarısız");
    }
  };

  const handleSaveKey = async (id: string) => {
    const key = editingKeys[id];
    if (key === undefined) return;
    
    if (!testPassedId || testPassedId !== id) {
      toast.error("Lütfen önce API bağlantısını test ediniz.");
      return;
    }
    
    setSavingId(id);
    try {
      const res = await fetch("/api/admin/ai-settings", {
        method: "PATCH",
        body: JSON.stringify({ tenantId: id, apiKey: key, enabled: true })
      });
      if (res.ok) {
        toast.success("API Anahtarı kaydedildi");
        setTenants(prev => prev.map(t => t.id === id ? { ...t, aiApiKey: key, aiAssistantEnabled: true } : t));
        const newEditing = { ...editingKeys };
        delete newEditing[id];
        setEditingKeys(newEditing);
      }
    } catch (err) {
      toast.error("Kaydedilemedi");
    } finally {
      setSavingId(null);
    }
  };

  const testApi = async (id: string) => {
    const key = editingKeys[id] || tenants.find(t => t.id === id)?.aiApiKey;
    if (!key) {
        toast.error("Önce bir anahtar giriniz");
        return;
    }

    setTestingKey(id);
    setTestResult(null);
    try {
      const res = await fetch("/api/admin/ai-settings", {
        method: "POST",
        body: JSON.stringify({ apiKey: key })
      });
      const data = await res.json();
      setTestResult(data);
      if (data.success) {
        setTestPassedId(id);
        toast.success("Bağlantı doğrulandı, artık kaydedebilirsiniz.");
      } else {
        setTestPassedId(null);
      }
    } catch (err) {
      setTestResult({ success: false, message: "Test sırasında hata oluştu." });
    } finally {
      setTestingKey(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white w-full max-w-[1200px] max-h-[90vh] rounded-[3rem] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-300 border border-indigo-100">
        {/* Header */}
        <div className="p-8 bg-gradient-to-r from-indigo-600 to-violet-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md shadow-xl border border-white/10">
              <Bot className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-2xl font-black italic uppercase tracking-tight">Hiipota AI Assistant Kontrol Paneli</h2>
              <p className="text-indigo-100 text-sm font-medium opacity-80">Şirket bazlı yapay zeka servis yönetimi ve API yapılandırması</p>
            </div>
          </div>
          <button onClick={onClose} className="p-3 bg-white/10 hover:bg-white/20 rounded-full transition-all border border-white/10">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8 bg-slate-50/50">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
              <p className="text-slate-500 font-black uppercase text-[10px] tracking-widest italic">Veriler Hazırlanıyor...</p>
            </div>
          ) : (
            <div className="space-y-6">
               <div className="bg-white rounded-[2rem] border border-slate-200 overflow-hidden shadow-sm">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100">
                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] italic">Şirket Adı</th>
                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] italic text-center">Global AI Yetkisi</th>
                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] italic text-center">Kendi AI'sı</th>
                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] italic">API Yapılandırması</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {tenants.map((t) => (
                        <tr key={t.id} className="hover:bg-slate-50/50 transition-colors group">
                          <td className="px-8 py-6">
                             <div className="flex items-center gap-3">
                                <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-[10px] font-black transition-all ${t.aiAssistantEnabled ? "bg-indigo-600 text-white shadow-lg shadow-indigo-100" : "bg-slate-200 text-slate-400"}`}>
                                   {t.name[0]}
                                </div>
                                <span className="font-black text-slate-800 italic uppercase">{t.name}</span>
                             </div>
                          </td>
                          <td className="px-8 py-6 text-center">
                             <div className="flex flex-col items-center gap-2">
                                <button 
                                  onClick={() => handleGlobalToggle(t.id, !t.allowGlobalAi)}
                                  className={clsx(
                                    "relative inline-flex h-6 w-11 items-center rounded-full transition-all focus:outline-none",
                                    t.allowGlobalAi ? "bg-emerald-500" : "bg-slate-300"
                                  )}
                                >
                                  <span className={clsx(
                                    "inline-block h-4 w-4 transform rounded-full bg-white transition-all shadow-sm",
                                    t.allowGlobalAi ? "translate-x-6" : "translate-x-1"
                                  )} />
                                </button>
                                <span className="text-[9px] font-black text-slate-400 uppercase italic">{t.allowGlobalAi ? "İZİN VERİLDİ" : "YASAKLI"}</span>
                             </div>
                          </td>
                          <td className="px-8 py-6 text-center">
                             <div className="flex items-center justify-center gap-4">
                               <div className="flex flex-col items-center gap-1">
                                  <input 
                                    type="radio" 
                                    name={`ai-${t.id}`} 
                                    checked={t.aiAssistantEnabled} 
                                    onChange={() => handleToggle(t.id, true)}
                                    className="w-5 h-5 text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer"
                                  />
                                  <span className="text-[8px] font-bold text-indigo-600">AKTİF</span>
                               </div>
                               <div className="flex flex-col items-center gap-1">
                                  <input 
                                    type="radio" 
                                    name={`ai-${t.id}`} 
                                    checked={!t.aiAssistantEnabled} 
                                    onChange={() => handleToggle(t.id, false)}
                                    className="w-5 h-5 text-slate-400 border-slate-300 focus:ring-slate-500 cursor-pointer"
                                  />
                                  <span className="text-[8px] font-bold text-slate-400">PASİF</span>
                               </div>
                             </div>
                          </td>
                          <td className="px-8 py-6">
                             {t.aiAssistantEnabled ? (
                               <div className="flex flex-col gap-3 animate-in slide-in-from-left-4 duration-300">
                                  <div className="flex gap-2">
                                     <div className="relative flex-1">
                                        <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                                        <input 
                                          type="password" 
                                          placeholder="API Key giriniz..." 
                                          value={editingKeys[t.id] !== undefined ? editingKeys[t.id] : (t.aiApiKey || "")}
                                          onChange={(e) => setEditingKeys(prev => ({ ...prev, [t.id]: e.target.value }))}
                                          className="w-full pl-9 pr-4 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold focus:bg-white focus:ring-2 focus:ring-indigo-500 transition-all"
                                        />
                                     </div>
                                     <div className="flex gap-2">
                                        <button 
                                          onClick={() => testApi(t.id)}
                                          className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase italic hover:bg-indigo-700 transition-all flex items-center gap-2"
                                        >
                                           {testingKey === t.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
                                           TEST
                                        </button>
                                        {editingKeys[t.id] !== undefined && (
                                           <button 
                                             onClick={() => handleSaveKey(t.id)}
                                             disabled={testPassedId !== t.id}
                                             className={`px-4 py-2 text-white rounded-xl text-[10px] font-black uppercase italic transition-all flex items-center gap-2 ${testPassedId === t.id ? "bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-100" : "bg-slate-300 cursor-not-allowed"}`}
                                           >
                                              {savingId === t.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                                              KAYDET
                                           </button>
                                        )}
                                     </div>
                                  </div>
                                  
                                   {/* Corporate Warning / Info */}
                                   {!testPassedId && editingKeys[t.id] !== undefined && (
                                     <div className="bg-amber-50 border border-amber-100 p-3 rounded-xl flex items-start gap-3 mt-1">
                                        <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                                        <p className="text-[10px] font-bold text-amber-800 leading-relaxed italic">
                                          Güvenlik protokolleri gereği, yapay zeka servislerini aktif hale getirmeden önce API bağlantısının doğrulanması zorunludur. "Aç" seçeneği işaretlenmiş olsa dahi, doğrulama ve kayıt işlemi tamamlanana kadar sistem "Kapalı" kalacaktır.
                                        </p>
                                     </div>
                                   )}

                                   {/* Test Result Message */}
                                   {t.aiApiKey && !editingKeys[t.id] && (
                                      <div className="flex items-center gap-2">
                                         <p className="text-[9px] font-bold text-slate-400 italic">Durum: </p>
                                         <span className="text-[9px] font-black text-emerald-600 uppercase italic">Bağlantı Hazır & Doğrulanmış</span>
                                      </div>
                                   )}
                                </div>
                             ) : (
                               <div className="flex flex-col gap-1">
                                  <span className="text-[10px] font-bold text-slate-400 uppercase italic tracking-widest opacity-50">Sistem Devre Dışı</span>
                                  <p className="text-[9px] text-slate-400 italic">Yapay zeka asistanı şu an bu şirket için aktif değildir.</p>
                               </div>
                             )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
               </div>

               {/* Test Result Info (Floating/Bottom) */}
               {testResult && (
                  <div className={`p-6 rounded-[2rem] border animate-in slide-in-from-bottom-4 duration-300 flex items-center justify-between ${testResult.success ? "bg-emerald-50 border-emerald-100 text-emerald-800" : "bg-rose-50 border-rose-100 text-rose-800"}`}>
                     <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${testResult.success ? "bg-emerald-500 text-white" : "bg-rose-500 text-white"}`}>
                           {testResult.success ? <CheckCircle2 className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
                        </div>
                        <div>
                           <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Test Sonucu</p>
                           <p className="text-sm font-black italic">{testResult.message}</p>
                        </div>
                     </div>
                     <button onClick={() => setTestResult(null)} className="p-2 hover:bg-black/5 rounded-full">
                        <X className="w-5 h-5" />
                     </button>
                  </div>
               )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-8 bg-slate-100 border-t border-slate-200 flex justify-between items-center">
           <div className="flex items-center gap-3 text-slate-500">
              <Settings2 className="w-5 h-5" />
              <p className="text-[10px] font-bold uppercase tracking-widest italic">Yapay zeka modelleri <b>GPT-4</b> ve <b>Claude 3</b> ile uyumludur.</p>
           </div>
           <button 
             onClick={onClose}
             className="px-10 py-4 bg-slate-900 text-white rounded-[1.5rem] font-black uppercase italic text-xs tracking-widest hover:bg-slate-800 transition-all shadow-xl"
           >
              PANELİ KAPAT
           </button>
        </div>
      </div>
    </div>
  );
}
