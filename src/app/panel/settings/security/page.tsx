"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Shield, Save, Loader2, Building2, Lock, Clock, AlertTriangle, CheckCircle } from "lucide-react";
import TenantSelector from "@/components/TenantSelector";
import ModuleBanner from "@/components/ModuleBanner";

interface TenantSecurity {
  id: string;
  name: string;
  slug?: string;
  lockoutDurationMinutes: number;
  passwordExpiryDays: number;
  maxFailedAttempts: number;
}

export default function SecuritySettingsPage() {
  const { data: session } = useSession();
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const isCompanyAdmin = session?.user?.role === "COMPANY_ADMIN";
  const isAdmin = isSuperAdmin || isCompanyAdmin;

  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  const [tenantData, setTenantData] = useState<TenantSecurity | null>(null);
  const [allTenants, setAllTenants] = useState<TenantSecurity[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  // Şirket admin: kendi tenant'ını yükle
  useEffect(() => {
    if (!isCompanyAdmin || !session?.user?.tenantId) return;
    setSelectedTenantId(session.user.tenantId);
  }, [session]);

  // Süper admin: tüm tenant'ları yükle
  useEffect(() => {
    if (!isSuperAdmin) return;
    fetch("/api/admin/security-settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.tenants) setAllTenants(d.tenants);
        if (!selectedTenantId && d.tenants?.length > 0) {
          setSelectedTenantId(d.tenants[0].id);
        }
      });
  }, [isSuperAdmin]);

  // Seçilen tenant değişince verisi yükle
  useEffect(() => {
    if (!selectedTenantId) return;
    if (isSuperAdmin) {
      const found = allTenants.find((t) => t.id === selectedTenantId);
      if (found) setTenantData(found);
    } else {
      setLoading(true);
      fetch("/api/admin/security-settings")
        .then((r) => r.json())
        .then((d) => { setTenantData(d.tenant); setLoading(false); });
    }
  }, [selectedTenantId, allTenants]);

  const handleSave = async () => {
    if (!tenantData) return;
    setSaving(true);
    await fetch("/api/admin/security-settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenantId: selectedTenantId,
        lockoutDurationMinutes: tenantData.lockoutDurationMinutes,
        passwordExpiryDays: tenantData.passwordExpiryDays,
        maxFailedAttempts: tenantData.maxFailedAttempts,
      }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
    // Süper admin listesini güncelle
    if (isSuperAdmin) {
      setAllTenants((prev) =>
        prev.map((t) => t.id === selectedTenantId ? { ...t, ...tenantData } : t)
      );
    }
  };

  const update = (field: string, value: number) => {
    setTenantData((prev) => prev ? { ...prev, [field]: value } : prev);
  };

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center text-slate-500">
          <Shield className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p>Bu sayfaya erişim yetkiniz yok.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="GÜVENLİK AYARLARI"
          subtitle={isSuperAdmin ? "Şirket seçerek güvenlik politikasını düzenleyin." : "Şirketinizin giriş güvenlik politikalarını yönetin."}
          icon={<Shield className="w-6 h-6 text-blue-500" />}
          rightContent={<TenantSelector selectedTenantId={selectedTenantId} onSelect={setSelectedTenantId} />}
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-7 h-7 text-blue-500 animate-spin" /></div>
      ) : tenantData ? (
        <div className="bg-white rounded-[3rem] border border-slate-100 p-8 shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center justify-between mb-8 pb-6 border-b border-slate-50">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center shadow-inner">
                <Building2 className="w-7 h-7 text-blue-600" />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-900 uppercase italic tracking-tighter">{tenantData.name}</h3>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Giriş ve Şifre Politikası</p>
              </div>
            </div>
            {saved && (
              <div className="px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-[10px] font-black uppercase italic border border-emerald-100 flex items-center gap-2 animate-in zoom-in-95">
                <CheckCircle className="w-3.5 h-3.5" /> 
                KAYDEDİLDİ
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-10">
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest italic flex items-center gap-2 ml-1">
                <Lock className="w-3.5 h-3.5 text-blue-500" /> MAKS. HATALI DENEME
              </label>
              <input type="number" min={1} max={20} value={tenantData.maxFailedAttempts}
                onChange={(e) => update("maxFailedAttempts", Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-slate-900 font-black italic focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all text-sm" />
              <p className="text-[9px] text-slate-400 font-bold uppercase italic ml-1">HESAP KİLİTLEME EŞİĞİ</p>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest italic flex items-center gap-2 ml-1">
                <Clock className="w-3.5 h-3.5 text-blue-500" /> KİLİT SÜRESİ (DK)
              </label>
              <input type="number" min={1} max={1440} value={tenantData.lockoutDurationMinutes}
                onChange={(e) => update("lockoutDurationMinutes", Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-slate-900 font-black italic focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all text-sm" />
              <p className="text-[9px] text-slate-400 font-bold uppercase italic ml-1">DEFAULT: 60 DAKİKA</p>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest italic flex items-center gap-2 ml-1">
                <AlertTriangle className="w-3.5 h-3.5 text-blue-500" /> ŞİFRE GEÇERLİLİK (GÜN)
              </label>
              <input type="number" min={30} max={730} value={tenantData.passwordExpiryDays}
                onChange={(e) => update("passwordExpiryDays", Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-slate-900 font-black italic focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all text-sm" />
              <p className="text-[9px] text-slate-400 font-bold uppercase italic ml-1">DEFAULT: 365 GÜN</p>
            </div>
          </div>

          <div className="flex justify-end">
            <button onClick={handleSave} disabled={saving}
              className="group flex items-center gap-3 px-10 py-5 bg-blue-600 hover:bg-blue-500 text-white rounded-[1.5rem] font-black text-xs uppercase italic transition-all shadow-xl shadow-blue-600/20 disabled:opacity-60">
              {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5 group-hover:scale-110 transition-transform" />}
              AYARLARI KAYDET
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-[3rem] border-2 border-dashed border-slate-200 p-20 text-center text-slate-400">
          <Shield className="w-16 h-16 mx-auto mb-6 opacity-20" />
          <p className="font-black uppercase italic tracking-widest text-xs">Ayarları düzenlemek için şirket seçin</p>
        </div>
      )}
    </div>
  );
}
