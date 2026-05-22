"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { Users, AlertTriangle, TrendingUp, ChevronLeft, Loader2, Play } from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";

const MONTHS_TR = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"
];

const RISK_CONFIGS = {
  DÜŞÜK: { color: "bg-emerald-50 border-emerald-200 text-emerald-700", bar: "bg-emerald-500", emoji: "🟢" },
  ORTA: { color: "bg-amber-50 border-amber-200 text-amber-700", bar: "bg-amber-500", emoji: "🟡" },
  YÜKSEK: { color: "bg-orange-50 border-orange-200 text-orange-700", bar: "bg-orange-500", emoji: "🟠" },
  KRİTİK: { color: "bg-red-50 border-red-200 text-red-700", bar: "bg-red-600", emoji: "🔴" },
};

export default function SimulationPage() {
  const { data: session } = useSession();
  const isManager = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session?.user?.role ?? "");

  const [employeeCount, setEmployeeCount] = useState(10);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const runSimulation = async () => {
    setLoading(true);
    const res = await fetch(`/api/leave/reports?type=simulation&employeeCount=${employeeCount}&month=${month}&year=${new Date().getFullYear()}`);
    const d = await res.json();
    setResult(d);
    setLoading(false);
  };

  if (!isManager) return (
    <div className="text-center py-16">
      <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto mb-3" />
      <p className="text-slate-600 font-semibold">Bu sayfaya erişim yetkiniz bulunmamaktadır.</p>
      <Link href="/panel/leave" className="mt-4 text-indigo-600 font-semibold hover:underline block">← Geri Dön</Link>
    </div>
  );

  const riskConfig = result ? RISK_CONFIGS[result.simulation.operationRisk as keyof typeof RISK_CONFIGS] : null;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Başlık */}
      <div className="flex items-center gap-3">
        <Link href="/panel/leave" className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2.5">
            <TrendingUp className="w-6 h-6 text-purple-600" />
            İzin Simülasyonu
          </h1>
          <p className="text-slate-500 text-sm">Senaryo bazlı operasyon riski analizi</p>
        </div>
      </div>

      {/* Simülasyon Formu */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <h2 className="text-base font-bold text-slate-800 mb-5 flex items-center gap-2">
          <Users className="w-5 h-5 text-purple-600" />
          Senaryo Parametreleri
        </h2>

        <div className="space-y-5">
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">
              İzin Alacak Personel Sayısı
            </label>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min={1}
                max={100}
                value={employeeCount}
                onChange={(e) => setEmployeeCount(parseInt(e.target.value))}
                className="flex-1 accent-purple-600"
              />
              <div className="w-20 text-center">
                <span className="text-3xl font-black text-purple-600">{employeeCount}</span>
                <p className="text-[10px] text-slate-400 font-semibold">personel</p>
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">
              Ay
            </label>
            <div className="grid grid-cols-4 md:grid-cols-6 gap-2">
              {MONTHS_TR.map((m, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setMonth(i + 1)}
                  className={clsx(
                    "py-2 rounded-xl text-xs font-semibold transition-all",
                    month === i + 1 ? "bg-purple-600 text-white shadow-md shadow-purple-200" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {m.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={runSimulation}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold transition-colors shadow-md shadow-purple-200"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
            {loading ? "Hesaplanıyor..." : "Simülasyonu Çalıştır"}
          </button>
        </div>
      </div>

      {/* Sonuç */}
      {result && riskConfig && (
        <div className="space-y-4">
          {/* Ana Risk Kartı */}
          <div className={clsx("rounded-2xl border p-6 text-center", riskConfig.color)}>
            <p className="text-4xl mb-2">{riskConfig.emoji}</p>
            <h2 className="text-3xl font-black mb-1">Operasyon Riski: {result.simulation.operationRisk}</h2>
            <p className="text-sm opacity-80">
              {result.simulation.totalActive} aktif personelden <strong>{result.simulation.employeeCount}</strong> kişi izin aldığında
            </p>
          </div>

          {/* Metrikler */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Devamsızlık Oranı", value: `%${result.simulation.absencePercent}`, desc: "toplam aktif personel" },
              { label: "Aktif Personel", value: result.simulation.totalActive, desc: "kişi" },
              { label: "Geçmiş Ay Verisi", value: result.simulation.historicalAvg, desc: "onaylanan talep" },
            ].map((m) => (
              <div key={m.label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 text-center">
                <p className="text-xs font-semibold text-slate-400 uppercase mb-1">{m.label}</p>
                <p className="text-2xl font-black text-slate-900">{m.value}</p>
                <p className="text-[10px] text-slate-400">{m.desc}</p>
              </div>
            ))}
          </div>

          {/* Devamsızlık Bar */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-500">Devamsızlık Yoğunluğu</span>
              <span className="text-xs font-bold text-slate-700">%{result.simulation.absencePercent}</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-4 overflow-hidden">
              <div
                className={clsx("h-full rounded-full transition-all duration-500", riskConfig.bar)}
                style={{ width: `${Math.min(100, result.simulation.absencePercent)}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>0%</span>
              <span className="text-amber-500">30% (Limit)</span>
              <span>100%</span>
            </div>
          </div>

          {/* Uyarılar */}
          {result.warnings.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
              {result.warnings.map((w: string, i: number) => (
                <div key={i} className="flex items-center gap-2 text-sm text-red-800 font-medium">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  {w}
                </div>
              ))}
            </div>
          )}

          {/* Öneri */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm text-slate-600">
            <p className="font-semibold text-slate-800 mb-1">💡 Öneri</p>
            {result.simulation.absencePercent < 10 && <p>Düşük risk seviyesi. Normal operasyon devam edebilir.</p>}
            {result.simulation.absencePercent >= 10 && result.simulation.absencePercent < 20 && <p>Orta risk. Kritik pozisyonlarda yedek planı hazırlayın.</p>}
            {result.simulation.absencePercent >= 20 && result.simulation.absencePercent < 35 && <p>Yüksek risk. İzin taleplerini farklı tarihlere yayılmasını teşvik edin.</p>}
            {result.simulation.absencePercent >= 35 && <p>KRİTİK. Bu senaryo operasyonları ciddi şekilde etkileyebilir. İzin taleplerini sınırlandırın.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
