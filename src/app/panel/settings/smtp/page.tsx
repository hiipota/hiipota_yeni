"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Mail, Save, Loader2, Server, Globe, CheckCircle, ShieldCheck, Eye, EyeOff, Building2, AtSign, Key, Plug } from "lucide-react";
import ModuleBanner from "@/components/ModuleBanner";
import { clsx } from "clsx";

interface SmtpSettings {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  fromName: string;
  fromEmail: string;
}

interface TenantData {
  id: string;
  name: string;
  smtpSettings: SmtpSettings;
}

export default function SmtpSettingsPage() {
  const { data: session } = useSession();
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const [tenants, setTenants] = useState<TenantData[]>([]);
  const [localSettings, setLocalSettings] = useState<Record<string, SmtpSettings>>({});
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<Record<string, { ok: boolean; message: string }>>({});
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (session) loadSettings();
  }, [session]);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const url = isSuperAdmin ? "/api/admin/smtp-settings" : `/api/admin/smtp-settings?tenantId=${session?.user?.tenantId}`;
      const res = await fetch(url);
      const data = await res.json();
      
      if (isSuperAdmin) {
        setTenants(data.tenants || []);
        const settings: Record<string, SmtpSettings> = {};
        data.tenants?.forEach((t: any) => {
          settings[t.id] = {
            host: t.smtpSettings.host || "",
            port: t.smtpSettings.port || 587,
            secure: t.smtpSettings.secure || false,
            user: t.smtpSettings.user || "",
            password: t.smtpSettings.password ? "        " : "",
            fromName: t.smtpSettings.fromName || "",
            fromEmail: t.smtpSettings.fromEmail || "",
          };
        });
        setLocalSettings(settings);
      } else {
        const tId = session?.user?.tenantId!;
        setTenants([{ id: tId, name: data.tenantName, smtpSettings: data.smtpSettings }]);
        setLocalSettings({
          [tId]: {
            host: data.smtpSettings.host || "",
            port: data.smtpSettings.port || 587,
            secure: data.smtpSettings.secure || false,
            user: data.smtpSettings.user || "",
            password: data.smtpSettings.password ? "        " : "",
            fromName: data.smtpSettings.fromName || "",
            fromEmail: data.smtpSettings.fromEmail || "",
          }
        });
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
      const res = await fetch("/api/admin/smtp-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId,
          smtpSettings: localSettings[tenantId],
        }),
      });
      if (res.ok) {
        // Success state already handled by updatingId timeout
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
      const res = await fetch("/api/admin/smtp-settings/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId,
          smtpSettings: localSettings[tenantId],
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

  const updateField = (tenantId: string, field: keyof SmtpSettings, value: any) => {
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
          title="SMTP YAPILANDIRMASI"
          subtitle={isSuperAdmin ? "Tüm şirketlerin e-posta sunucu ayarlarını tek ekrandan yönetin." : "Şirketinizin e-posta sunucu ayarlarını düzenleyin."}
          icon={<Mail className="w-6 h-6 text-indigo-500" />}
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-indigo-500 animate-spin" /></div>
      ) : (
        <div className="bg-white dark:bg-white/5 rounded-[2.5rem] border border-slate-100 dark:border-white/5 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse table-fixed min-w-[900px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-white/5 border-b border-slate-100 dark:border-white/5">
                  <th className="w-[180px] px-6 py-4 text-[10px] font-black text-slate-400 uppercase italic tracking-widest">Şirket</th>
                  <th className="w-[200px] px-4 py-4 text-[10px] font-black text-slate-400 uppercase italic tracking-widest">Sunucu & Port</th>
                  <th className="w-[220px] px-4 py-4 text-[10px] font-black text-slate-400 uppercase italic tracking-widest">Kullanıcı & Şifre</th>
                  <th className="w-[220px] px-4 py-4 text-[10px] font-black text-slate-400 uppercase italic tracking-widest">Gönderen Bilgisi</th>
                  <th className="w-[140px] px-6 py-4 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                {tenants.map(tenant => {
                  const settings = localSettings[tenant.id];
                  if (!settings) return null;
                  const isUpdating = updatingId === tenant.id;

                  return (
                    <tr key={tenant.id} className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-indigo-50 dark:bg-indigo-500/10 rounded-xl flex items-center justify-center text-indigo-600 font-black text-xs shadow-inner">
                            {tenant.name.charAt(0)}
                          </div>
                          <span className="text-[11px] font-black text-slate-700 dark:text-slate-200 uppercase truncate" title={tenant.name}>{tenant.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-col gap-1.5">
                          <div className="relative">
                            <Server className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
                            <input 
                                type="text" 
                                value={settings.host} 
                                onChange={e => updateField(tenant.id, 'host', e.target.value)}
                                placeholder="Host"
                                className="w-full pl-8 pr-3 py-1.5 bg-slate-100 dark:bg-white/5 border-none rounded-lg text-[10px] font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                            />
                          </div>
                          <div className="flex items-center gap-1">
                             <input 
                                type="number" 
                                value={settings.port} 
                                onChange={e => updateField(tenant.id, 'port', parseInt(e.target.value))}
                                className="w-16 px-3 py-1.5 bg-slate-100 dark:bg-white/5 border-none rounded-lg text-[10px] font-bold outline-none"
                             />
                             <select 
                                value={String(settings.secure)} 
                                onChange={e => updateField(tenant.id, 'secure', e.target.value === 'true')}
                                className="flex-1 px-2 py-1.5 bg-slate-100 dark:bg-white/5 border-none rounded-lg text-[10px] font-bold outline-none cursor-pointer"
                             >
                                <option value="false">STARTTLS</option>
                                <option value="true">SSL/TLS</option>
                             </select>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-col gap-1.5">
                          <div className="relative">
                            <AtSign className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
                            <input 
                                type="text" 
                                value={settings.user} 
                                onChange={e => updateField(tenant.id, 'user', e.target.value)}
                                placeholder="Kullanıcı"
                                className="w-full pl-8 pr-3 py-1.5 bg-slate-100 dark:bg-white/5 border-none rounded-lg text-[10px] font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                            />
                          </div>
                          <div className="relative">
                            <Key className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
                            <input 
                                type={showPasswords[tenant.id] ? "text" : "password"}
                                value={settings.password} 
                                onChange={e => updateField(tenant.id, 'password', e.target.value)}
                                placeholder="Şifre"
                                className="w-full pl-8 pr-8 py-1.5 bg-slate-100 dark:bg-white/5 border-none rounded-lg text-[10px] font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                            />
                            <button 
                                onClick={() => setShowPasswords(prev => ({ ...prev, [tenant.id]: !prev[tenant.id] }))}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-500"
                            >
                                {showPasswords[tenant.id] ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-col gap-1.5">
                          <input 
                            type="text" 
                            value={settings.fromName} 
                            onChange={e => updateField(tenant.id, 'fromName', e.target.value)}
                            placeholder="Görünen Ad"
                            className="w-full px-3 py-1.5 bg-slate-100 dark:bg-white/5 border-none rounded-lg text-[10px] font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                          />
                          <input 
                            type="email" 
                            value={settings.fromEmail} 
                            onChange={e => updateField(tenant.id, 'fromEmail', e.target.value)}
                            placeholder="E-posta"
                            className="w-full px-3 py-1.5 bg-slate-100 dark:bg-white/5 border-none rounded-lg text-[10px] font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                          />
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
                                  : "border-indigo-200 text-indigo-600 hover:bg-indigo-50"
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
                                isUpdating ? "bg-emerald-500 text-white" : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20 active:scale-95"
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
