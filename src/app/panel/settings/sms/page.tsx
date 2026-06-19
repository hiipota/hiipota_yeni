"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { MessageSquare, Save, Loader2, CheckCircle, Info, Eye, EyeOff, Building2, Key, Phone, Globe, ShieldCheck, Plug } from "lucide-react";
import ModuleBanner from "@/components/ModuleBanner";
import { clsx } from "clsx";

interface SmsForm {
  provider: string;
  apiKey: string;
  apiSecret: string;
  accountSid: string;
  authToken: string;
  senderId: string;
  apiUrl: string;
}

interface TenantData {
  id: string;
  name: string;
  smsSettings: SmsForm;
}

const PROVIDERS = [
  { value: "netgsm", label: "Netgsm (TR)" },
  { value: "iletimerkezi", label: "İletimerkezi (TR)" },
  { value: "twilio", label: "Twilio (Global)" },
  { value: "vonage", label: "Vonage (Global)" },
  { value: "messagebird", label: "MessageBird" },
];

const empty: SmsForm = { provider: "netgsm", apiKey: "", apiSecret: "", accountSid: "", authToken: "", senderId: "", apiUrl: "" };

export default function SmsSettingsPage() {
  const { data: session } = useSession();
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const [tenants, setTenants] = useState<TenantData[]>([]);
  const [localSettings, setLocalSettings] = useState<Record<string, SmsForm>>({});
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<Record<string, { ok: boolean; message: string }>>({});
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (session) loadSettings();
  }, [session]);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const url = isSuperAdmin ? "/api/admin/sms-settings" : `/api/admin/sms-settings?tenantId=${session?.user?.tenantId}`;
      const res = await fetch(url);
      const data = await res.json();
      
      if (isSuperAdmin) {
        setTenants(data.tenants || []);
        const settings: Record<string, SmsForm> = {};
        data.tenants?.forEach((t: any) => {
          settings[t.id] = { ...empty, ...t.smsSettings };
        });
        setLocalSettings(settings);
      } else {
        const tId = session?.user?.tenantId!;
        setTenants([{ id: tId, name: data.tenantName, smsSettings: data.smsSettings }]);
        setLocalSettings({ [tId]: { ...empty, ...data.smsSettings } });
      }
    } catch (error) {
      console.error("Yükleme hatası:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (tenantId: string) => {
    setUpdatingId(tenantId);
    try {
      const res = await fetch("/api/admin/sms-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId,
          smsSettings: localSettings[tenantId],
        }),
      });
      if (res.ok) {
        // Success
      }
    } catch (error) {
      console.error("Kaydetme hatası:", error);
    } finally {
      setTimeout(() => setUpdatingId(null), 2000);
    }
  };

  const handleTest = async (tenantId: string) => {
    setTestingId(tenantId);
    setTestResult((prev) => {
      const next = { ...prev };
      delete next[tenantId];
      return next;
    });
    try {
      const res = await fetch("/api/admin/sms-settings/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId,
          smsSettings: localSettings[tenantId],
        }),
      });
      const data = await res.json();
      setTestResult((prev) => ({
        ...prev,
        [tenantId]: {
          ok: res.ok && data.success,
          message: data.message || data.error || "Test tamamlandı",
        },
      }));
    } catch {
      setTestResult((prev) => ({
        ...prev,
        [tenantId]: { ok: false, message: "Bağlantı testi başarısız" },
      }));
    } finally {
      setTestingId(null);
    }
  };

  const updateField = (tenantId: string, field: keyof SmsForm, value: string) => {
    setLocalSettings(prev => ({
      ...prev,
      [tenantId]: { ...prev[tenantId], [field]: value }
    }));
  };

  if (!session) return null;

  return (
    <div className="space-y-4">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="SMS YAPILANDIRMASI"
          subtitle={isSuperAdmin ? "Tüm şirketlerin SMS sağlayıcı ayarlarını tek ekrandan yönetin." : "Şirketinizin SMS sağlayıcı ayarlarını düzenleyin."}
          icon={<MessageSquare className="w-6 h-6 text-emerald-500" />}
        />
      </div>

      <div className="bg-amber-50 dark:bg-amber-500/5 border border-amber-200 dark:border-amber-500/10 rounded-2xl p-4 flex gap-3 shadow-sm">
        <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <p className="text-[11px] font-black text-amber-800 dark:text-amber-400 uppercase italic leading-relaxed">
          <strong>GELİŞTİRME MODU:</strong> SMS gateway entegrasyonu şu an simüle edilmektedir. Ayarlarınız kaydedilir ancak gerçek gönderim devre dışı olabilir.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-emerald-500 animate-spin" /></div>
      ) : (
        <div className="bg-white dark:bg-white/5 rounded-[2.5rem] border border-slate-100 dark:border-white/5 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse table-fixed min-w-[1000px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-white/5 border-b border-slate-100 dark:border-white/5">
                  <th className="w-[180px] px-6 py-4 text-[10px] font-black text-slate-400 uppercase italic tracking-widest">Şirket</th>
                  <th className="w-[180px] px-4 py-4 text-[10px] font-black text-slate-400 uppercase italic tracking-widest">Sağlayıcı</th>
                  <th className="w-[240px] px-4 py-4 text-[10px] font-black text-slate-400 uppercase italic tracking-widest">Kimlik Bilgileri</th>
                  <th className="w-[200px] px-4 py-4 text-[10px] font-black text-slate-400 uppercase italic tracking-widest">Gönderici & URL</th>
                  <th className="w-[140px] px-6 py-4 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                {tenants.map(tenant => {
                  const settings = localSettings[tenant.id];
                  if (!settings) return null;
                  const isUpdating = updatingId === tenant.id;
                  const isTwilio = settings.provider === "twilio";

                  return (
                    <tr key={tenant.id} className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-emerald-50 dark:bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-600 font-black text-xs shadow-inner">
                            {tenant.name.charAt(0)}
                          </div>
                          <span className="text-[11px] font-black text-slate-700 dark:text-slate-200 uppercase truncate" title={tenant.name}>{tenant.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <select 
                            value={settings.provider} 
                            onChange={e => updateField(tenant.id, 'provider', e.target.value)}
                            className="w-full px-3 py-2 bg-slate-100 dark:bg-white/5 border-none rounded-lg text-[10px] font-bold outline-none cursor-pointer focus:ring-2 focus:ring-emerald-500"
                        >
                            {PROVIDERS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-col gap-1.5">
                          <div className="relative">
                            <Key className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
                            <input 
                                type="text" 
                                value={isTwilio ? settings.accountSid : settings.apiKey} 
                                onChange={e => updateField(tenant.id, isTwilio ? 'accountSid' : 'apiKey', e.target.value)}
                                placeholder={isTwilio ? "Account SID" : "API Key / User Code"}
                                className="w-full pl-8 pr-3 py-1.5 bg-slate-100 dark:bg-white/5 border-none rounded-lg text-[10px] font-bold outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                            />
                          </div>
                          <div className="relative">
                            <ShieldCheck className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
                            <input 
                                type={showSecrets[tenant.id] ? "text" : "password"}
                                value={isTwilio ? settings.authToken : settings.apiSecret} 
                                onChange={e => updateField(tenant.id, isTwilio ? 'authToken' : 'apiSecret', e.target.value)}
                                placeholder={isTwilio ? "Auth Token" : "API Secret / Password"}
                                className="w-full pl-8 pr-8 py-1.5 bg-slate-100 dark:bg-white/5 border-none rounded-lg text-[10px] font-bold outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                            />
                            <button 
                                onClick={() => setShowSecrets(prev => ({ ...prev, [tenant.id]: !prev[tenant.id] }))}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-500"
                            >
                                {showSecrets[tenant.id] ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-col gap-1.5">
                          <div className="relative">
                            <Phone className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
                            <input 
                                type="text" 
                                value={settings.senderId} 
                                onChange={e => updateField(tenant.id, 'senderId', e.target.value)}
                                placeholder="Gönderici (Max 11)"
                                className="w-full pl-8 pr-3 py-1.5 bg-slate-100 dark:bg-white/5 border-none rounded-lg text-[10px] font-bold outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                            />
                          </div>
                          <div className="relative">
                            <Globe className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
                            <input 
                                type="text" 
                                value={settings.apiUrl} 
                                onChange={e => updateField(tenant.id, 'apiUrl', e.target.value)}
                                placeholder="Özel API URL (Opsiyonel)"
                                className="w-full pl-8 pr-3 py-1.5 bg-slate-100 dark:bg-white/5 border-none rounded-lg text-[10px] font-bold outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex flex-col items-end gap-2">
                          {testResult[tenant.id] && (
                            <span
                              className={clsx(
                                "text-[9px] font-bold max-w-[140px] text-right leading-tight",
                                testResult[tenant.id].ok ? "text-emerald-600" : "text-rose-500"
                              )}
                            >
                              {testResult[tenant.id].message}
                            </span>
                          )}
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleTest(tenant.id)}
                              disabled={testingId === tenant.id}
                              className={clsx(
                                "px-3 py-2.5 rounded-xl text-[10px] font-black uppercase italic transition-all flex items-center gap-2 border",
                                testingId === tenant.id
                                  ? "border-slate-200 text-slate-400"
                                  : "border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                              )}
                            >
                              {testingId === tenant.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Plug className="w-3.5 h-3.5" />
                              )}
                              TEST
                            </button>
                            <button 
                              onClick={() => handleSave(tenant.id)}
                              disabled={isUpdating}
                              className={clsx(
                                "px-4 py-2.5 rounded-xl text-[10px] font-black uppercase italic transition-all flex items-center gap-2",
                                isUpdating ? "bg-emerald-500 text-white" : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20 active:scale-95"
                              )}
                            >
                              {isUpdating ? <CheckCircle className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                              {isUpdating ? "BAŞARILI" : "KAYDET"}
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {tenants.length === 0 && (
            <div className="py-20 text-center">
                <Building2 className="w-12 h-12 mx-auto text-slate-200 mb-4" />
                <p className="text-xs font-black text-slate-400 uppercase italic">Kayıtlı şirket bulunamadı</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
