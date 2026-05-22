"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Gift, Save, Loader2, CheckCircle, AlertTriangle, Mail, MessageSquare, Settings, ExternalLink } from "lucide-react";
import TenantSelector from "@/components/TenantSelector";
import Link from "next/link";

interface NotifySettings {
  emailEnabled: boolean;
  smsEnabled: boolean;
  emailSubject: string;
  emailBody: string;
  smsBody: string;
  notifyBirthday: boolean;
  notifyAnniversary: boolean;
}

const defaults: NotifySettings = {
  emailEnabled: false,
  smsEnabled: false,
  emailSubject: "Doğum Günün Kutlu Olsun! 🎂",
  emailBody: "Sevgili {AD},\n\nDoğum gününüzü en içten dileklerimizle kutluyoruz! Nice mutlu ve sağlıklı yıllara.\n\nSaygılarımızla,\n{ŞİRKET}",
  smsBody: "Doğum gününüz kutlu olsun {AD}! Nice güzel yıllara. - {ŞİRKET}",
  notifyBirthday: true,
  notifyAnniversary: true,
};

export default function BirthdayNotificationsPage() {
  const { data: session } = useSession();
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(
    isSuperAdmin ? null : session?.user?.tenantId ?? null
  );
  const [form, setForm] = useState<NotifySettings>(defaults);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [smtpReady, setSmtpReady] = useState(false);
  const [smsReady, setSmsReady] = useState(false);

  useEffect(() => {
    if (!isSuperAdmin && session?.user?.tenantId) setSelectedTenantId(session.user.tenantId);
  }, [session]);

  useEffect(() => {
    const tid = selectedTenantId;
    if (!tid) return;
    setLoading(true);

    Promise.all([
      fetch(`/api/settings/birthday-notifications?tenantId=${tid}`).then(r => r.json()),
      fetch(`/api/admin/smtp-settings?tenantId=${tid}`).then(r => r.json()).catch(() => ({})),
      fetch(`/api/admin/sms-settings?tenantId=${tid}`).then(r => r.json()).catch(() => ({})),
    ]).then(([notifyData, smtpData, smsData]) => {
      if (notifyData.settings) setForm({ ...defaults, ...notifyData.settings });
      setSmtpReady(!!(smtpData.smtpSettings?.host || smtpData.smtpSettings?.apiKey));
      setSmsReady(!!(smsData.smsSettings?.apiKey || smsData.smsSettings?.accountSid));
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [selectedTenantId]);

  const handleSave = async () => {
    const tid = selectedTenantId;
    if (!tid) return;
    setSaving(true);
    await fetch("/api/settings/birthday-notifications", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenantId: tid, settings: form }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <Gift className="w-7 h-7 text-purple-600" />
            Doğum Günü & Yıldönümü Bildirimleri
          </h1>
          <p className="text-slate-500 text-sm mt-1">Personelin doğum günü ve işe başlama yıldönümü için otomatik bildirim ayarları</p>
        </div>
        {isSuperAdmin && <TenantSelector selectedTenantId={selectedTenantId} onSelect={setSelectedTenantId} />}
      </div>

      {/* Alt Yapı Durumu */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className={`rounded-2xl border p-5 flex items-center justify-between ${smtpReady ? "bg-emerald-50 border-emerald-100" : "bg-amber-50 border-amber-100"}`}>
          <div className="flex items-center gap-3">
            <Mail className={`w-5 h-5 ${smtpReady ? "text-emerald-600" : "text-amber-600"}`} />
            <div>
              <p className="text-xs font-black uppercase">{smtpReady ? "E-posta Altyapısı Hazır" : "E-posta Altyapısı Kurulu Değil"}</p>
              <p className="text-[10px] text-slate-500">SMTP yapılandırması</p>
            </div>
          </div>
          {!smtpReady && (
            <Link href="/panel/settings/smtp" className="flex items-center gap-1 text-[10px] font-black text-amber-700 bg-amber-100 px-3 py-1.5 rounded-lg hover:bg-amber-200 transition-colors">
              <Settings className="w-3.5 h-3.5" /> AYARLA <ExternalLink className="w-3 h-3" />
            </Link>
          )}
        </div>
        <div className={`rounded-2xl border p-5 flex items-center justify-between ${smsReady ? "bg-emerald-50 border-emerald-100" : "bg-amber-50 border-amber-100"}`}>
          <div className="flex items-center gap-3">
            <MessageSquare className={`w-5 h-5 ${smsReady ? "text-emerald-600" : "text-amber-600"}`} />
            <div>
              <p className="text-xs font-black uppercase">{smsReady ? "SMS Altyapısı Hazır" : "SMS Altyapısı Kurulu Değil"}</p>
              <p className="text-[10px] text-slate-500">SMS gateway yapılandırması</p>
            </div>
          </div>
          {!smsReady && (
            <Link href="/panel/settings/sms" className="flex items-center gap-1 text-[10px] font-black text-amber-700 bg-amber-100 px-3 py-1.5 rounded-lg hover:bg-amber-200 transition-colors">
              <Settings className="w-3.5 h-3.5" /> AYARLA <ExternalLink className="w-3 h-3" />
            </Link>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-7 h-7 text-purple-500 animate-spin" /></div>
      ) : (
        <div className="space-y-6">
          {/* Toggle'lar */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-5">
            <h3 className="text-sm font-black text-slate-800 uppercase">Bildirim Türleri</h3>
            
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
              <div><p className="text-sm font-bold text-slate-700">Doğum Günü Bildirimi</p><p className="text-xs text-slate-400">Personelin doğum gününde otomatik bildirim</p></div>
              <button onClick={() => setForm(f => ({ ...f, notifyBirthday: !f.notifyBirthday }))}
                className={`w-12 h-7 rounded-full transition-all ${form.notifyBirthday ? "bg-purple-600" : "bg-slate-300"}`}>
                <div className={`w-5 h-5 bg-white rounded-full shadow transition-all ${form.notifyBirthday ? "translate-x-6" : "translate-x-1"}`} />
              </button>
            </div>

            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
              <div><p className="text-sm font-bold text-slate-700">İşe Başlama Yıldönümü</p><p className="text-xs text-slate-400">Yıldönümlerinde otomatik bildirim</p></div>
              <button onClick={() => setForm(f => ({ ...f, notifyAnniversary: !f.notifyAnniversary }))}
                className={`w-12 h-7 rounded-full transition-all ${form.notifyAnniversary ? "bg-purple-600" : "bg-slate-300"}`}>
                <div className={`w-5 h-5 bg-white rounded-full shadow transition-all ${form.notifyAnniversary ? "translate-x-6" : "translate-x-1"}`} />
              </button>
            </div>

            <h3 className="text-sm font-black text-slate-800 uppercase pt-4">Gönderim Kanalları</h3>

            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
              <div><p className="text-sm font-bold text-slate-700">E-posta ile Gönder</p></div>
              <button onClick={() => smtpReady && setForm(f => ({ ...f, emailEnabled: !f.emailEnabled }))}
                disabled={!smtpReady}
                className={`w-12 h-7 rounded-full transition-all ${!smtpReady ? "bg-slate-200 cursor-not-allowed" : form.emailEnabled ? "bg-purple-600" : "bg-slate-300"}`}>
                <div className={`w-5 h-5 bg-white rounded-full shadow transition-all ${form.emailEnabled && smtpReady ? "translate-x-6" : "translate-x-1"}`} />
              </button>
            </div>

            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
              <div><p className="text-sm font-bold text-slate-700">SMS ile Gönder</p></div>
              <button onClick={() => smsReady && setForm(f => ({ ...f, smsEnabled: !f.smsEnabled }))}
                disabled={!smsReady}
                className={`w-12 h-7 rounded-full transition-all ${!smsReady ? "bg-slate-200 cursor-not-allowed" : form.smsEnabled ? "bg-purple-600" : "bg-slate-300"}`}>
                <div className={`w-5 h-5 bg-white rounded-full shadow transition-all ${form.smsEnabled && smsReady ? "translate-x-6" : "translate-x-1"}`} />
              </button>
            </div>
          </div>

          {/* E-posta İçeriği */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-black text-slate-800 uppercase flex items-center gap-2">
              <Mail className="w-4 h-4 text-purple-600" /> E-posta Şablonu
            </h3>
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1.5 block uppercase tracking-wide">Konu</label>
              <input value={form.emailSubject} onChange={e => setForm(f => ({ ...f, emailSubject: e.target.value }))}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1.5 block uppercase tracking-wide">İçerik</label>
              <textarea value={form.emailBody} onChange={e => setForm(f => ({ ...f, emailBody: e.target.value }))} rows={5}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none" />
              <p className="text-[10px] text-slate-400 mt-1">Değişkenler: {"{AD}"}, {"{SOYAD}"}, {"{ŞİRKET}"}, {"{TARİH}"}</p>
            </div>
          </div>

          {/* SMS İçeriği */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-black text-slate-800 uppercase flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-purple-600" /> SMS Şablonu
            </h3>
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1.5 block uppercase tracking-wide">SMS İçeriği</label>
              <textarea value={form.smsBody} onChange={e => setForm(f => ({ ...f, smsBody: e.target.value }))} rows={3}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none" />
              <p className="text-[10px] text-slate-400 mt-1">Değişkenler: {"{AD}"}, {"{SOYAD}"}, {"{ŞİRKET}"} | Max 160 karakter önerilir</p>
            </div>
          </div>

          <button onClick={handleSave} disabled={saving || (!selectedTenantId && isSuperAdmin)}
            className="flex items-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-medium text-sm transition-colors disabled:opacity-60">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saved ? "Kaydedildi!" : "Kaydet"}
          </button>
        </div>
      )}
    </div>
  );
}
