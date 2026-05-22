"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import {
  Clock, Save, Loader2, Building2, CheckCircle, Users,
  AlertTriangle, ChevronRight, Timer, User
} from "lucide-react";
import { clsx } from "clsx";
import { formatDistanceToNow } from "date-fns";
import { tr } from "date-fns/locale";

interface TenantTimeout {
  id: string;
  name: string;
  slug?: string;
  idleTimeoutMinutes: number;
  idleTimeoutChangedBy?: string | null;
  idleTimeoutChangedAt?: string | null;
}

const PRESET_OPTIONS = [5, 10, 15, 20, 30, 45, 60, 90, 120];

export default function IdleTimeoutSettingsPage() {
  const { data: session } = useSession();
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const isCompanyAdmin = session?.user?.role === "COMPANY_ADMIN";
  const isAdmin = isSuperAdmin || isCompanyAdmin;

  const [tenants, setTenants] = useState<TenantTimeout[]>([]);
  const [myTenant, setMyTenant] = useState<TenantTimeout | null>(null);
  const [loading, setLoading] = useState(true);

  // Toplu uygulama için
  const [bulkMinutes, setBulkMinutes] = useState(15);
  const [applyingBulk, setApplyingBulk] = useState(false);
  const [bulkSuccess, setBulkSuccess] = useState(false);

  // Kaydetme durumları (tenantId → loading)
  const [savingMap, setSavingMap] = useState<Record<string, boolean>>({});
  const [savedMap, setSavedMap] = useState<Record<string, boolean>>({});

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/idle-timeout");
      const data = await res.json();
      if (isSuperAdmin && data.tenants) {
        setTenants(data.tenants);
      } else if (data.tenant) {
        setMyTenant(data.tenant);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  }, [isSuperAdmin]);

  useEffect(() => {
    if (isAdmin) fetchData();
  }, [isAdmin, fetchData]);

  // Süper Admin: belirli bir tenant'ı güncelle
  const handleSaveTenant = async (tenantId: string, minutes: number) => {
    setSavingMap((p) => ({ ...p, [tenantId]: true }));
    try {
      await fetch("/api/admin/idle-timeout", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId, minutes }),
      });
      setTenants((prev) =>
        prev.map((t) =>
          t.id === tenantId
            ? { ...t, idleTimeoutMinutes: minutes, idleTimeoutChangedBy: (session?.user as any)?.name, idleTimeoutChangedAt: new Date().toISOString() }
            : t
        )
      );
      setSavedMap((p) => ({ ...p, [tenantId]: true }));
      setTimeout(() => setSavedMap((p) => ({ ...p, [tenantId]: false })), 2500);
    } catch (e) {}
    setSavingMap((p) => ({ ...p, [tenantId]: false }));
  };

  // CompanyAdmin: kendi şirketini güncelle
  const handleSaveMyTenant = async () => {
    if (!myTenant) return;
    setSavingMap((p) => ({ ...p, [myTenant.id]: true }));
    try {
      await fetch("/api/admin/idle-timeout", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ minutes: myTenant.idleTimeoutMinutes }),
      });
      setSavedMap((p) => ({ ...p, [myTenant.id]: true }));
      setTimeout(() => setSavedMap((p) => ({ ...p, [myTenant.id]: false })), 2500);
    } catch (e) {}
    setSavingMap((p) => ({ ...p, [myTenant.id]: false }));
  };

  // SuperAdmin: tüm şirketlere uygula
  const handleBulkApply = async () => {
    setApplyingBulk(true);
    try {
      await fetch("/api/admin/idle-timeout", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ minutes: bulkMinutes, applyToAll: true }),
      });
      setTenants((prev) =>
        prev.map((t) => ({
          ...t,
          idleTimeoutMinutes: bulkMinutes,
          idleTimeoutChangedBy: (session?.user as any)?.name,
          idleTimeoutChangedAt: new Date().toISOString(),
        }))
      );
      setBulkSuccess(true);
      setTimeout(() => setBulkSuccess(false), 3000);
    } catch (e) {}
    setApplyingBulk(false);
  };

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center text-slate-400">
          <Clock className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">Bu sayfaya erişim yetkiniz yok.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Başlık */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2.5">
          <Timer className="w-7 h-7 text-indigo-600" />
          Oturum Zaman Aşımı
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          {isSuperAdmin
            ? "Şirket bazlı hareketsizlik süresi yönetimi. Kullanıcı bu süre içinde işlem yapmazsa otomatik çıkış yapar."
            : "Şirketiniz için hareketsizlik süresi. Bu süre dolduğunda kullanıcılar otomatik oturumdan çıkar."}
        </p>
      </div>

      {/* Bilgi Kutusu */}
      <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-4 flex gap-3">
        <AlertTriangle className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
        <div className="text-sm text-indigo-700">
          <p className="font-bold mb-0.5">Nasıl çalışır?</p>
          <p className="font-medium leading-relaxed">
            Kullanıcı belirtilen süre boyunca fare hareket ettirmez veya klavyeye basmaz ise
            otomatik olarak oturumu kapatılır ve giriş ekranına yönlendirilir.
            Değişiklikler <strong>yeniden giriş</strong> yapıldıktan sonra geçerli olur.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
        </div>
      ) : (
        <>
          {/* SÜPER ADMİN: Toplu Uygulama */}
          {isSuperAdmin && (
            <div className="bg-gradient-to-r from-slate-900 to-indigo-900 rounded-2xl p-6 text-white">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-black text-sm uppercase tracking-widest">Tüm Şirketlere Uygula</h2>
                  <p className="text-white/60 text-xs mt-0.5">Aşağıda belirlediğiniz süre tüm şirketlere uygulanır</p>
                </div>
              </div>

              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex gap-2 flex-wrap">
                  {PRESET_OPTIONS.map((min) => (
                    <button
                      key={min}
                      onClick={() => setBulkMinutes(min)}
                      className={clsx(
                        "px-3 py-1.5 rounded-lg text-xs font-black transition-all",
                        bulkMinutes === min
                          ? "bg-white text-slate-900"
                          : "bg-white/10 text-white/70 hover:bg-white/20"
                      )}
                    >
                      {min} dk
                    </button>
                  ))}
                  <div className="flex items-center gap-1.5 bg-white/10 rounded-lg px-3 py-1">
                    <input
                      type="number"
                      min={1}
                      max={480}
                      value={bulkMinutes}
                      onChange={(e) => setBulkMinutes(Number(e.target.value))}
                      className="w-12 bg-transparent text-white text-xs font-black focus:outline-none text-center"
                    />
                    <span className="text-white/50 text-xs">dk</span>
                  </div>
                </div>

                <button
                  onClick={handleBulkApply}
                  disabled={applyingBulk}
                  className={clsx(
                    "flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-widest transition-all",
                    bulkSuccess
                      ? "bg-emerald-500 text-white"
                      : "bg-white text-slate-900 hover:bg-indigo-100"
                  )}
                >
                  {applyingBulk ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : bulkSuccess ? (
                    <CheckCircle className="w-4 h-4" />
                  ) : (
                    <Users className="w-4 h-4" />
                  )}
                  {bulkSuccess ? "Uygulandı!" : "Tümüne Uygula"}
                </button>
              </div>
            </div>
          )}

          {/* SÜPER ADMİN: Şirket Listesi */}
          {isSuperAdmin && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-50 bg-slate-50/50">
                <h2 className="font-black text-slate-800 text-sm uppercase tracking-widest flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-indigo-600" />
                  Şirket Bazlı Ayarlar ({tenants.length} şirket)
                </h2>
              </div>

              <div className="divide-y divide-gray-50">
                {tenants.map((tenant) => {
                  const isSaving = savingMap[tenant.id];
                  const isSaved = savedMap[tenant.id];

                  return (
                    <div key={tenant.id} className="px-6 py-4 flex items-center gap-4 hover:bg-slate-50/50 transition-colors group">
                      {/* Sol: Şirket Adı */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-indigo-50 rounded-lg flex items-center justify-center shrink-0">
                            <span className="text-xs font-black text-indigo-600 uppercase">
                              {tenant.name.charAt(0)}
                            </span>
                          </div>
                          <div>
                            <p className="font-bold text-slate-800 text-sm">{tenant.name}</p>
                            {tenant.idleTimeoutChangedBy && (
                              <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-0.5">
                                <User className="w-2.5 h-2.5" />
                                <span>{tenant.idleTimeoutChangedBy}</span>
                                {tenant.idleTimeoutChangedAt && (
                                  <span>· {formatDistanceToNow(new Date(tenant.idleTimeoutChangedAt), { addSuffix: true, locale: tr })}</span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Sağ: Süre Seçici + Kaydet */}
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1">
                          {PRESET_OPTIONS.slice(0, 6).map((min) => (
                            <button
                              key={min}
                              onClick={() =>
                                setTenants((prev) =>
                                  prev.map((t) =>
                                    t.id === tenant.id ? { ...t, idleTimeoutMinutes: min } : t
                                  )
                                )
                              }
                              className={clsx(
                                "px-2 py-1 rounded-lg text-[10px] font-black transition-all",
                                tenant.idleTimeoutMinutes === min
                                  ? "bg-indigo-600 text-white shadow-sm"
                                  : "text-slate-500 hover:text-slate-900 hover:bg-white"
                              )}
                            >
                              {min}dk
                            </button>
                          ))}
                          <div className="flex items-center gap-1 px-2 py-1">
                            <input
                              type="number"
                              min={1}
                              max={480}
                              value={tenant.idleTimeoutMinutes}
                              onChange={(e) =>
                                setTenants((prev) =>
                                  prev.map((t) =>
                                    t.id === tenant.id
                                      ? { ...t, idleTimeoutMinutes: Number(e.target.value) }
                                      : t
                                  )
                                )
                              }
                              className="w-10 bg-transparent text-slate-800 text-[10px] font-black focus:outline-none text-center border-b border-slate-300"
                            />
                            <span className="text-slate-400 text-[9px]">dk</span>
                          </div>
                        </div>

                        <button
                          onClick={() => handleSaveTenant(tenant.id, tenant.idleTimeoutMinutes)}
                          disabled={isSaving}
                          className={clsx(
                            "flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-black transition-all",
                            isSaved
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm"
                          )}
                        >
                          {isSaving ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isSaved ? (
                            <CheckCircle className="w-3.5 h-3.5" />
                          ) : (
                            <Save className="w-3.5 h-3.5" />
                          )}
                          {isSaved ? "Kaydedildi" : "Kaydet"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ŞİRKET ADMİN: Kendi Şirketi */}
          {isCompanyAdmin && myTenant && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center">
                  <Building2 className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                  <h3 className="font-black text-slate-800">{myTenant.name}</h3>
                  {myTenant.idleTimeoutChangedBy && (
                    <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-0.5">
                      <User className="w-2.5 h-2.5" />
                      <span>Son değiştiren: {myTenant.idleTimeoutChangedBy}</span>
                      {myTenant.idleTimeoutChangedAt && (
                        <span>· {formatDistanceToNow(new Date(myTenant.idleTimeoutChangedAt), { addSuffix: true, locale: tr })}</span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-black text-slate-600 uppercase tracking-widest mb-3 block flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Hareketsizlik Süresi
                  </label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {PRESET_OPTIONS.map((min) => (
                      <button
                        key={min}
                        onClick={() => setMyTenant((p) => p ? { ...p, idleTimeoutMinutes: min } : p)}
                        className={clsx(
                          "px-4 py-2.5 rounded-xl text-sm font-black transition-all border",
                          myTenant.idleTimeoutMinutes === min
                            ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-600"
                        )}
                      >
                        {min} dakika
                      </button>
                    ))}
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <span className="text-xs text-slate-500 font-medium">Özel süre:</span>
                    <input
                      type="number"
                      min={1}
                      max={480}
                      value={myTenant.idleTimeoutMinutes}
                      onChange={(e) => setMyTenant((p) => p ? { ...p, idleTimeoutMinutes: Number(e.target.value) } : p)}
                      className="w-20 border border-gray-200 rounded-lg px-3 py-1.5 text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <span className="text-xs text-slate-500">dakika (maks. 480)</span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={handleSaveMyTenant}
                    disabled={savingMap[myTenant.id]}
                    className={clsx(
                      "flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-sm transition-all",
                      savedMap[myTenant.id]
                        ? "bg-emerald-500 text-white"
                        : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
                    )}
                  >
                    {savingMap[myTenant.id] ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : savedMap[myTenant.id] ? (
                      <CheckCircle className="w-4 h-4" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    {savedMap[myTenant.id] ? "Kaydedildi!" : "Kaydet"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
