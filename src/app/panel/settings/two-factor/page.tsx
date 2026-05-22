"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { ShieldCheck, Save, Loader2, CheckCircle, Info, MessageSquare, Mail, Zap } from "lucide-react";
import TenantSelector from "@/components/TenantSelector";


type TwoFactorMode = "NONE" | "EMAIL" | "SMS" | "BOTH";

interface TwoFactorOption {
  value: TwoFactorMode;
  label: string;
  desc: string;
  icon: typeof MessageSquare;
  color: string;
}

const OPTIONS: TwoFactorOption[] = [
  { value: "NONE", label: "Kapalı", desc: "İki faktörlü doğrulama aktif değil", icon: ShieldCheck, color: "slate" },
  { value: "EMAIL", label: "E-posta ile", desc: "Kullanıcı e-posta adresine 6 haneli kod gönderilir", icon: Mail, color: "blue" },
  { value: "SMS", label: "SMS ile", desc: "Kullanıcının telefon numarasına 6 haneli kod gönderilir", icon: MessageSquare, color: "green" },
  { value: "BOTH", label: "SMS ve E-posta", desc: "Her iki kanala da gönderilir, hangisine gelirse o kod ile giriş yapılır", icon: Zap, color: "purple" },
];

const colorMap: Record<string, string> = {
  slate: "border-slate-200 bg-slate-50 text-slate-700",
  blue: "border-blue-300 bg-blue-50 text-blue-700",
  green: "border-green-300 bg-green-50 text-green-700",
  purple: "border-purple-300 bg-purple-50 text-purple-700",
};

export default function TwoFactorPage() {
  const { data: session } = useSession();
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  const [mode, setMode] = useState<TwoFactorMode>("NONE");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [tenantName, setTenantName] = useState("");

  useEffect(() => {
    if (!isSuperAdmin && session?.user?.tenantId) {
      setSelectedTenantId(session.user.tenantId);
    }
  }, [session]);

  useEffect(() => {
    const tid = selectedTenantId ?? (!isSuperAdmin ? session?.user?.tenantId : null);
    if (!tid) return;
    setLoading(true);
    fetch(`/api/admin/two-factor?tenantId=${tid}`)
      .then((r) => r.json())
      .then((d) => {
        setMode(d.twoFactorMode ?? "NONE");
        setTenantName(d.tenantName ?? "");
        setLoading(false);
      });
  }, [selectedTenantId]);

  const handleSave = async () => {
    const tid = selectedTenantId ?? session?.user?.tenantId;
    if (!tid) return;
    setSaving(true);
    await fetch("/api/admin/two-factor", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenantId: tid, twoFactorMode: mode }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-blue-500 animate-spin" /></div>;

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-indigo-600" />
            İki Faktörlü Doğrulama (2FA)
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            {tenantName ? `${tenantName} şirketi için 2FA ayarları` : "Şirket seçerek 2FA ayarını düzenleyin"}
          </p>
        </div>
        <TenantSelector selectedTenantId={selectedTenantId} onSelect={setSelectedTenantId} />
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex gap-3">
        <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="text-blue-800 text-sm">
          <p>2FA aktif olduğunda kullanıcılar giriş yaptıktan sonra <strong>600 saniyelik geçerli tek kullanımlık kod</strong> girmek zorundadır.</p>
          <p className="mt-1">SMS seçeneği için <a href="/panel/settings/sms" className="underline font-medium">SMS Ayarları</a>, e-posta seçeneği için <a href="/panel/settings/smtp" className="underline font-medium">SMTP Ayarları</a> yapılandırılmış olmalıdır.</p>
        </div>
      </div>

      <div className="space-y-3">
        {OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const isSelected = mode === opt.value;
          const colorClass = colorMap[opt.color];
          return (
            <button
              key={opt.value}
              onClick={() => setMode(opt.value)}
              className={`w-full flex items-center gap-4 p-5 rounded-2xl border-2 text-left transition-all ${
                isSelected ? colorClass : "border-gray-100 bg-white hover:border-gray-200"
              }`}
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                isSelected ? "bg-white/60" : "bg-slate-100"
              }`}>
                <Icon className={`w-6 h-6 ${isSelected ? "" : "text-slate-400"}`} />
              </div>
              <div className="flex-1">
                <p className={`font-bold text-sm ${isSelected ? "" : "text-slate-700"}`}>{opt.label}</p>
                <p className={`text-xs mt-0.5 ${isSelected ? "opacity-70" : "text-slate-500"}`}>{opt.desc}</p>
              </div>
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                isSelected ? "border-current bg-white/60" : "border-slate-300"
              }`}>
                {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-current" />}
              </div>
            </button>
          );
        })}
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm transition-colors disabled:opacity-60"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
        {saved ? "Kaydedildi!" : "Kaydet"}
      </button>
    </div>
  );
}
