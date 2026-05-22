"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Bot, Save, Loader2, Building2, Zap, AlertCircle, CheckCircle, Key, Cpu, Globe } from "lucide-react";
import { toast } from "react-hot-toast";
import ModuleBanner from "@/components/ModuleBanner";
import { clsx } from "clsx";

interface TenantAISettings {
  id: string;
  name: string;
  aiAssistantEnabled: boolean;
  allowGlobalAi: boolean;
  useCompanyAi: boolean;
  companyAiProvider: string | null;
  companyAiApiKey: string | null;
  companyAiModel: string | null;
}

export default function CompanyAISettingsPage() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState<TenantAISettings | null>(null);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/admin/ai-settings");
      const d = await res.json();
      if (d && d.length > 0) {
        setData(d[0]);
      }
    } catch (err) {
      toast.error("Ayarlar yüklenemedi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSave = async () => {
    if (!data) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/ai-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: data.id,
          enabled: data.aiAssistantEnabled,
          useCompanyAi: data.useCompanyAi,
          companyAiProvider: data.companyAiProvider,
          companyAiApiKey: data.companyAiApiKey,
          companyAiModel: data.companyAiModel,
        }),
      });
      if (res.ok) {
        toast.success("Ayarlar başarıyla kaydedildi");
      } else {
        toast.error("Kaydedilemedi");
      }
    } catch (err) {
      toast.error("Bir hata oluştu");
    } finally {
      setSaving(false);
    }
  };

  const update = (field: keyof TenantAISettings, value: any) => {
    setData((prev) => prev ? { ...prev, [field]: value } : prev);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-20 text-center text-slate-400">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 opacity-20" />
        <p className="font-black uppercase italic">Ayarlar Yüklenemedi</p>
      </div>
    );
  }

  const isUsingGlobal = data.aiAssistantEnabled && !data.useCompanyAi && data.allowGlobalAi;
  const isUsingCompany = data.aiAssistantEnabled && data.useCompanyAi && data.companyAiApiKey;
  const isAiDisabled = !data.aiAssistantEnabled || (!isUsingCompany && !data.allowGlobalAi);

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-20">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="YAPAY ZEKA (AI) AYARLARI"
          subtitle="Şirketinize özel yapay zeka modelini yapılandırın veya sistemin ortak yapay zekasını kullanın."
          icon={<Bot className="w-6 h-6 text-indigo-500" />}
        />
      </div>

      {/* Master Switch & Status */}
      <div className={clsx(
        "p-10 rounded-[3rem] border transition-all space-y-8",
        data.aiAssistantEnabled ? "bg-white border-indigo-100 shadow-2xl shadow-indigo-100/20" : "bg-slate-50 border-slate-200"
      )}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className={clsx(
              "w-16 h-16 rounded-2xl flex items-center justify-center transition-all",
              data.aiAssistantEnabled ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200" : "bg-slate-200 text-slate-400"
            )}>
              <Bot className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900 uppercase italic">Yapay Zeka Asistanı</h3>
              <p className="text-xs font-bold text-slate-400 uppercase italic">Sistem genelinde yapay zeka özelliklerini açın veya kapatın.</p>
            </div>
          </div>
          <button 
            onClick={() => update("aiAssistantEnabled", !data.aiAssistantEnabled)}
            className={clsx(
              "relative inline-flex h-9 w-16 items-center rounded-full transition-all focus:outline-none ring-offset-4 focus:ring-2 focus:ring-indigo-500",
              data.aiAssistantEnabled ? "bg-indigo-600" : "bg-slate-300"
            )}
          >
            <span className={clsx(
              "inline-block h-7 w-7 transform rounded-full bg-white transition-all shadow-md",
              data.aiAssistantEnabled ? "translate-x-8" : "translate-x-1"
            )} />
          </button>
        </div>

        {/* Status Badges */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
           <div className={clsx(
             "p-4 rounded-2xl border flex flex-col gap-1",
             isUsingCompany ? "bg-emerald-50 border-emerald-100" : "bg-slate-50 border-slate-100 opacity-50"
           )}>
              <span className="text-[10px] font-black uppercase italic text-slate-400">Özel AI Durumu</span>
              <span className={clsx("text-xs font-black uppercase italic", isUsingCompany ? "text-emerald-600" : "text-slate-400")}>
                {isUsingCompany ? "AKTİF (Öncelikli)" : "PASİF"}
              </span>
           </div>
           <div className={clsx(
             "p-4 rounded-2xl border flex flex-col gap-1",
             isUsingGlobal ? "bg-blue-50 border-blue-100" : "bg-slate-50 border-slate-100 opacity-50"
           )}>
              <span className="text-[10px] font-black uppercase italic text-slate-400">Global AI Durumu</span>
              <span className={clsx("text-xs font-black uppercase italic", isUsingGlobal ? "text-blue-600" : "text-slate-400")}>
                {isUsingGlobal ? "AKTİF (Yedek)" : "PASİF / YETKİ YOK"}
              </span>
           </div>
           <div className={clsx(
             "p-4 rounded-2xl border flex flex-col gap-1",
             isAiDisabled ? "bg-rose-50 border-rose-100" : "bg-slate-50 border-slate-100 opacity-50"
           )}>
              <span className="text-[10px] font-black uppercase italic text-slate-400">Genel Servis Durumu</span>
              <span className={clsx("text-xs font-black uppercase italic", isAiDisabled ? "text-rose-600" : "text-emerald-600")}>
                {isAiDisabled ? "HİZMET DIŞI" : "HİZMETE HAZIR"}
              </span>
           </div>
        </div>

        {!data.aiAssistantEnabled && (
          <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
            <AlertCircle className="w-5 h-5 text-rose-500" />
            <p className="text-xs font-bold text-rose-800 italic uppercase">
              Yapay zeka asistanı şu an kapalı. Hiçbir modül yapay zeka desteği sağlamayacaktır.
            </p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-[3rem] border border-slate-100 p-10 shadow-2xl shadow-indigo-100/20 space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex items-center justify-between pb-6 border-b border-slate-50">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 shadow-inner">
               <Cpu className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900 uppercase italic tracking-tighter">Özel AI Yapılandırması</h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Kendi API anahtarlarınızı kullanarak bağımsız bir sistem kurun.</p>
            </div>
          </div>
          
          <button 
            onClick={() => update("useCompanyAi", !data.useCompanyAi)}
            className={clsx(
              "relative inline-flex h-8 w-14 items-center rounded-full transition-all focus:outline-none ring-offset-4 focus:ring-2 focus:ring-indigo-500 shadow-sm",
              data.useCompanyAi ? "bg-indigo-600" : "bg-slate-200"
            )}
          >
            <span className={clsx(
              "inline-block h-6 w-6 transform rounded-full bg-white transition-all shadow-md",
              data.useCompanyAi ? "translate-x-7" : "translate-x-1"
            )} />
          </button>
        </div>

        {data.useCompanyAi ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in slide-in-from-top-4 duration-500">
             <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest italic flex items-center gap-2 ml-1">
                  <Zap className="w-3.5 h-3.5 text-indigo-500" /> Servis Sağlayıcı
                </label>
                <select 
                  value={data.companyAiProvider || ""}
                  onChange={(e) => update("companyAiProvider", e.target.value)}
                  className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-slate-900 font-black italic focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all text-sm uppercase"
                >
                  <option value="">Seçiniz</option>
                  <option value="openai">OpenAI (ChatGPT)</option>
                  <option value="anthropic">Anthropic (Claude)</option>
                  <option value="google">Google (Gemini)</option>
                </select>
             </div>

             <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest italic flex items-center gap-2 ml-1">
                  <Cpu className="w-3.5 h-3.5 text-indigo-500" /> Model İsmi
                </label>
                <input 
                  type="text" 
                  value={data.companyAiModel || ""}
                  onChange={(e) => update("companyAiModel", e.target.value)}
                  placeholder="gpt-4o, claude-3-5-sonnet vb."
                  className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-slate-900 font-black italic focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all text-sm"
                />
             </div>

             <div className="md:col-span-2 space-y-3">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest italic flex items-center gap-2 ml-1">
                  <Key className="w-3.5 h-3.5 text-indigo-500" /> API Anahtarı (API Key)
                </label>
                <input 
                  type="password" 
                  value={data.companyAiApiKey || ""}
                  onChange={(e) => update("companyAiApiKey", e.target.value)}
                  placeholder="sk-..."
                  className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-slate-900 font-black italic focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all text-sm"
                />
                <div className="flex items-start gap-2 mt-2 px-1">
                   <AlertCircle className="w-3 h-3 text-amber-500 mt-0.5" />
                   <p className="text-[9px] font-bold text-slate-400 uppercase italic">
                      API anahtarınız güvenli bir şekilde şifrelenerek saklanır. Hiipota personeli dahil hiç kimse bu anahtara erişemez.
                   </p>
                </div>
             </div>
          </div>
        ) : (
          <div className="py-12 bg-slate-50 rounded-[2rem] border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-center px-10">
             <Bot className="w-12 h-12 text-slate-300 mb-4 opacity-40" />
             <h4 className="text-sm font-black text-slate-400 uppercase italic">Şirket Özel AI Kapalı</h4>
             <p className="text-[11px] text-slate-400 mt-2 italic font-medium max-w-sm">
                Kendi yapay zekanızı kullanmak için yukarıdaki anahtarı açın. 
                Kapalı durumdayken, eğer izin verilmişse sistemin ortak yapay zekası (Global AI) kullanılacaktır.
             </p>
          </div>
        )}

        <div className="flex justify-end pt-6 border-t border-slate-50">
          <button 
            onClick={handleSave} 
            disabled={saving}
            className="group flex items-center gap-3 px-12 py-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[2rem] font-black text-xs uppercase italic transition-all shadow-xl shadow-indigo-100 disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5 group-hover:scale-110 transition-transform" />}
            DEĞİŞİKLİKLERİ KAYDET
          </button>
        </div>
      </div>
    </div>
  );
}
