"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  Settings, ChevronLeft, Save, Shield, Loader2, CheckCircle2,
  Clock, AlertTriangle, Coffee, Zap, BarChart3, Repeat
} from "lucide-react";
import { clsx } from "clsx";
import { toast } from "sonner";

interface OvertimeConfig {
  maxYearlyOvertimeHours: number;
  maxDailyWorkHours: number;
  overtimeThresholdMinutes: number;
  compensationTypesAllowed: string; // JSON array string
  timeOffConversionRate: number;
  autoMealVoucherTriggerHours: number;
  allowManualOverridePreApproval: boolean;
  postApprovalRequired: boolean;
  preApprovalExpiryHours: number;
  approvalMechanismActive: boolean;
  nightShiftStart: string;
  nightShiftEnd: string;
  nightShiftBonusRate: number;
}

export default function OvertimeSettingsPage() {
  const { data: session } = useSession();
  const isAdmin = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session?.user?.role ?? "");

  const [config, setConfig] = useState<OvertimeConfig>({
    maxYearlyOvertimeHours: 270,
    maxDailyWorkHours: 11,
    overtimeThresholdMinutes: 30,
    compensationTypesAllowed: '["paid", "time_off"]',
    timeOffConversionRate: 1.5,
    autoMealVoucherTriggerHours: 2.0,
    allowManualOverridePreApproval: false,
    postApprovalRequired: true,
    preApprovalExpiryHours: 48,
    approvalMechanismActive: true,
    nightShiftStart: "22:00",
    nightShiftEnd: "06:00",
    nightShiftBonusRate: 0.2
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/overtime/config")
      .then((r) => r.json())
      .then((data) => {
        if (data.config) setConfig(data.config);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const saveConfig = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/overtime/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config }),
      });
      if (res.ok) {
        setSaved(true);
        toast.success("Ayarlar başarıyla kaydedildi.");
        setTimeout(() => setSaved(false), 3000);
      } else {
        toast.error("Ayarlar kaydedilirken bir hata oluştu.");
      }
    } catch (error) {
      toast.error("Bağlantı hatası.");
    } finally {
      setSaving(false);
    }
  };

  if (!isAdmin) return (
    <div className="text-center py-16">
      <Shield className="w-10 h-10 text-slate-300 mx-auto mb-3" />
      <p className="text-slate-500 font-semibold">Bu sayfaya erişim yetkiniz yok.</p>
      <Link href="/panel/overtime" className="mt-4 text-indigo-600 font-semibold hover:underline block">← Geri Dön</Link>
    </div>
  );

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 text-indigo-500 animate-spin" /></div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Başlık */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/panel/overtime" className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
              <Settings className="w-6 h-6 text-slate-600" />
              Fazla Mesai Ayarları
            </h1>
            <p className="text-slate-500 text-sm">Şirket geneli mesai ve onay politikası</p>
          </div>
        </div>
        <button onClick={saveConfig} disabled={saving} className={clsx("flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all shadow-sm", saved ? "bg-emerald-600 text-white" : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200")}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saving ? "Kaydediliyor..." : saved ? "Kaydedildi!" : "Kaydet"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Onay Mekanizması */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-500" />
            Onay Mekanizması
          </h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
              <div>
                <p className="text-sm font-bold text-slate-800">Onay Sistemi Aktif</p>
                <p className="text-xs text-slate-400">Mesai talepleri onay sürecinden geçsin</p>
              </div>
              <button onClick={() => setConfig(c => ({ ...c, approvalMechanismActive: !c.approvalMechanismActive }))}
                className={clsx("relative w-11 h-6 rounded-full transition-colors", config.approvalMechanismActive ? "bg-indigo-600" : "bg-slate-200")}>
                <span className={clsx("absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform", config.approvalMechanismActive ? "translate-x-5" : "")} />
              </button>
            </div>

            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
              <div>
                <p className="text-sm font-bold text-slate-800">Gerçekleşme Onayı Zorunlu</p>
                <p className="text-xs text-slate-400">Mesai bitiminde ikinci bir onay gereksin</p>
              </div>
              <button onClick={() => setConfig(c => ({ ...c, postApprovalRequired: !c.postApprovalRequired }))}
                className={clsx("relative w-11 h-6 rounded-full transition-colors", config.postApprovalRequired ? "bg-indigo-600" : "bg-slate-200")}>
                <span className={clsx("absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform", config.postApprovalRequired ? "translate-x-5" : "")} />
              </button>
            </div>

            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
              <div>
                <p className="text-sm font-bold text-slate-800">Geçmişe Dönük Manuel Giriş</p>
                <p className="text-xs text-slate-400">Yöneticiler ön onaysız mesai tanımlayabilsin</p>
              </div>
              <button onClick={() => setConfig(c => ({ ...c, allowManualOverridePreApproval: !c.allowManualOverridePreApproval }))}
                className={clsx("relative w-11 h-6 rounded-full transition-colors", config.allowManualOverridePreApproval ? "bg-indigo-600" : "bg-slate-200")}>
                <span className={clsx("absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform", config.allowManualOverridePreApproval ? "translate-x-5" : "")} />
              </button>
            </div>
          </div>
        </div>

        {/* Limitler & Eşikler */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-600" />
            Yasal Limitler & Eşikler
          </h2>
          <div className="grid grid-cols-1 gap-4">
            <div className="p-4 bg-slate-50 rounded-2xl">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Maksimum Yıllık Mesai (Saat)</label>
              <input type="number" value={config.maxYearlyOvertimeHours} onChange={e => setConfig(c => ({ ...c, maxYearlyOvertimeHours: parseInt(e.target.value) }))}
                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none" />
              <p className="text-[10px] text-amber-600 font-bold mt-1.5 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" /> Türkiye İş Kanunu'na göre yasal sınır 270 saattir.
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Maksimum Günlük Çalışma (Saat)</label>
              <input type="number" value={config.maxDailyWorkHours} onChange={e => setConfig(c => ({ ...c, maxDailyWorkHours: parseInt(e.target.value) }))}
                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Mesai Başlama Eşiği (Dakika)</label>
              <input type="number" value={config.overtimeThresholdMinutes} onChange={e => setConfig(c => ({ ...c, overtimeThresholdMinutes: parseInt(e.target.value) }))}
                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none" />
              <p className="text-[10px] text-slate-400 mt-1.5">Örn: 30dk altındaki çalışmalar mesai sayılmaz.</p>
            </div>
          </div>
        </div>

        {/* Ücret & Geri Ödeme */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Repeat className="w-5 h-5 text-emerald-500" />
            Ücret & Geri Ödeme
          </h2>
          <div className="grid grid-cols-1 gap-4">
            <div className="p-4 bg-slate-50 rounded-2xl">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Serbest Zaman Dönüşüm Oranı</label>
              <div className="flex items-center gap-3">
                <input type="number" step="0.1" value={config.timeOffConversionRate} onChange={e => setConfig(c => ({ ...c, timeOffConversionRate: parseFloat(e.target.value) }))}
                  className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none" />
                <span className="text-xs font-black text-slate-500">x Mesai Saati</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-1.5">Örn: 1 saat mesai = 1.5 saat izin.</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Yemek Çeki Tetikleyici (Saat)</label>
              <input type="number" step="0.5" value={config.autoMealVoucherTriggerHours} onChange={e => setConfig(c => ({ ...c, autoMealVoucherTriggerHours: parseFloat(e.target.value) }))}
                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none" />
              <p className="text-[10px] text-slate-400 mt-1.5">Kaç saat üzeri mesaiye yemek çeki verilsin?</p>
            </div>
          </div>
        </div>

        {/* Gece Vardiyası */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Clock className="w-5 h-5 text-purple-500" />
            Gece Vardiyası & Zamlar
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 bg-slate-50 rounded-2xl">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Başlangıç</label>
              <input type="time" value={config.nightShiftStart} onChange={e => setConfig(c => ({ ...c, nightShiftStart: e.target.value }))}
                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Bitiş</label>
              <input type="time" value={config.nightShiftEnd} onChange={e => setConfig(c => ({ ...c, nightShiftEnd: e.target.value }))}
                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl col-span-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Gece Zammı Oranı (%)</label>
              <div className="flex items-center gap-4">
                <input type="range" min={0} max={100} step={5} value={config.nightShiftBonusRate * 100}
                  onChange={e => setConfig(c => ({ ...c, nightShiftBonusRate: parseInt(e.target.value) / 100 }))}
                  className="flex-1 accent-purple-500" />
                <span className="text-lg font-black text-purple-600 w-12 text-center">%{Math.round(config.nightShiftBonusRate * 100)}</span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Kaydet Butonu */}
      <div className="flex justify-end pt-4">
        <button onClick={saveConfig} disabled={saving} className={clsx("flex items-center gap-2 px-8 py-3.5 rounded-2xl font-black text-sm transition-all shadow-lg", saved ? "bg-emerald-600 text-white" : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200")}>
          {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : saved ? <CheckCircle2 className="w-5 h-5" /> : <Save className="w-5 h-5" />}
          {saving ? "Güncelleniyor..." : saved ? "Başarıyla Kaydedildi" : "Tüm Ayarları Uygula"}
        </button>
      </div>
    </div>
  );
}
