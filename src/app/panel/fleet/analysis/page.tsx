"use client";

import { useState } from "react";
import { 
  FileText, ArrowLeft, Trash2, ScanSearch, 
  Loader2, CheckCircle2, AlertTriangle, ChevronRight,
  ShieldCheck, Wallet, Scale, Car
} from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { clsx } from "clsx";

export default function FleetAnalysisPage() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<any>(null);
  const router = useRouter();

  const handleFileUpload = (e: any) => {
    const file = e.target.files[0];
    if (!file) return;
    setScanning(true);
    setTimeout(() => {
      const mockOcrText = `BELGE NO: 778899\nPLAKA: 34 DEF 456\nSİGORTA BİTİŞ: 12.05.2025\nTUTAR: 12.500 TL GECİKMİŞ BORÇ\nŞASİ NO: TR4455667788\nSAHİPLİK: ÖZMAL\nARAÇ TİPİ: TİCARİ`;
      setText(prev => prev + (prev ? "\n\n" : "") + mockOcrText);
      setScanning(false);
    }, 2500);
  };

  const handleAnalyze = async () => {
    if (!text.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/fleet/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text })
      });
      const d = await res.json();
      setResult(d);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in slide-in-from-bottom-8 duration-1000 pb-20">
      {/* Header - Global Uyumlu */}
      <div className="flex items-center gap-6">
        <button onClick={() => router.back()} className="p-4 bg-white border border-slate-200 rounded-2xl hover:border-indigo-600 transition-all text-slate-400 shadow-sm">
           <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter italic uppercase">
             AI Veri İşleme Ünitesi
          </h1>
          <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] ml-1 italic">Varlık Çıkarımı • Durum Sınıflandırma • Risk Analizi</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Giriş Alanı */}
        <div className="space-y-6">
          <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-40 h-40 bg-indigo-500/5 rounded-full -mr-20 -mt-20 blur-3xl group-hover:bg-indigo-500/10 transition-colors"></div>
            
            <div className="flex items-center justify-between mb-8">
               <div className="flex items-center gap-3">
                  <div className="p-3 bg-indigo-600 rounded-2xl text-white shadow-lg shadow-indigo-200">
                     <FileText className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest italic">Ham Metin / OCR Girdisi</span>
               </div>
               
               <div className="flex items-center gap-4">
                 <label className="cursor-pointer text-[10px] font-black text-indigo-600 uppercase hover:text-indigo-800 transition-colors flex items-center gap-2 italic">
                    <ScanSearch className="w-4 h-4" /> Belge Tara (OCR)
                    <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                 </label>
                 <button onClick={() => setText("")} className="text-[10px] font-black text-slate-300 uppercase hover:text-rose-600 transition-colors flex items-center gap-2 italic">
                    <Trash2 className="w-4 h-4" /> Temizle
                 </button>
               </div>
            </div>

            <div className="relative">
              {scanning && (
                <div className="absolute inset-0 z-10 bg-white/70 backdrop-blur-sm rounded-[2.5rem] flex flex-col items-center justify-center gap-4 animate-in fade-in duration-300">
                   <div className="relative w-24 h-24">
                      <div className="absolute inset-0 border-4 border-indigo-600 rounded-[2rem] animate-ping opacity-20"></div>
                      <div className="absolute inset-0 border-4 border-indigo-600 rounded-[2rem] flex items-center justify-center">
                         <div className="w-16 h-1 bg-indigo-600 shadow-[0_0_20px_rgba(79,70,229,1)] animate-[scan_2.5s_ease-in-out_infinite]"></div>
                      </div>
                   </div>
                   <p className="text-[11px] font-black text-indigo-600 uppercase tracking-widest animate-pulse italic">Holografik Veri Çıkarımı...</p>
                </div>
              )}
              <textarea 
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Ruhsat metni, kasko poliçesi veya ödeme bilgilerini buraya yapıştırın..."
                className="w-full h-[450px] bg-slate-50/50 border-2 border-slate-100 rounded-[2.5rem] p-10 text-sm font-bold italic focus:border-indigo-500 outline-none transition-all resize-none placeholder:text-slate-300 text-slate-700 leading-relaxed"
              />
            </div>

            <button 
              onClick={handleAnalyze}
              disabled={loading || !text.trim()}
              className="w-full mt-8 py-6 bg-slate-900 text-white rounded-[2rem] font-black text-sm uppercase italic hover:bg-black transition-all shadow-2xl flex items-center justify-center gap-4 disabled:opacity-50 disabled:cursor-not-allowed group"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ShieldCheck className="w-5 h-5 group-hover:scale-110 transition-transform" />}
              Analizi Başlat ve Raporla
            </button>
          </div>
        </div>

        {/* Sonuç Alanı */}
        <div className="space-y-6">
          {!result && !loading && (
            <div className="h-full flex flex-col items-center justify-center p-12 bg-white/40 border-2 border-dashed border-slate-200 rounded-[3rem] text-center gap-6">
               <div className="p-8 bg-slate-100 rounded-full text-slate-300">
                  <ScanSearch className="w-16 h-16" />
               </div>
               <div>
                  <p className="text-lg font-black text-slate-400 uppercase italic tracking-tighter">Analiz Bekleniyor</p>
                  <p className="text-[10px] font-bold text-slate-300 uppercase mt-2 italic">Metin girdikten sonra analizi başlatın</p>
               </div>
            </div>
          )}

          {loading && (
            <div className="h-full flex flex-col items-center justify-center p-12 bg-white rounded-[3rem] border border-slate-100 shadow-xl gap-8">
               <Loader2 className="w-16 h-16 text-indigo-600 animate-spin" />
               <div className="text-center">
                  <p className="text-xl font-black text-slate-900 uppercase italic tracking-tighter">AI Motoru Çalışıyor</p>
                  <p className="text-[10px] font-black text-indigo-500 uppercase mt-2 italic tracking-widest animate-pulse">4 Ayrı Rol İçin Rapor Hazırlanıyor</p>
               </div>
            </div>
          )}

          {result && (
            <div className="animate-in zoom-in-95 duration-500 space-y-6">
               {result.map((r: any, idx: number) => (
                 <div key={idx} className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-2xl space-y-8">
                    <div className="flex justify-between items-center pb-6 border-bottom border-slate-50">
                       <h3 className="text-2xl font-black italic uppercase tracking-tighter text-slate-900 flex items-center gap-3">
                          <Car className="w-6 h-6 text-indigo-600" /> {r.arac.plaka}
                       </h3>
                       <span className={clsx(
                         "px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest italic border",
                         r.hukuk.risk === "CRITICAL" ? "bg-rose-50 text-rose-600 border-rose-100" : "bg-emerald-50 text-emerald-600 border-emerald-100"
                       )}>
                         {r.hukuk.durum}
                       </span>
                    </div>

                    <div className="grid grid-cols-2 gap-8">
                       <ResultItem label="Sahiplik" value={r.arac.sahiplik} icon={<Scale />} />
                       <ResultItem label="Araç Tipi" value={r.arac.tip} icon={<Car />} />
                       <ResultItem label="Finansal Risk" value={`${r.finans.geciken.toLocaleString()} ₺`} icon={<Wallet />} isCritical={r.finans.geciken > 0} />
                       <ResultItem label="Risk Seviyesi" value={r.hukuk.risk} icon={<AlertTriangle />} isCritical={r.hukuk.risk === "CRITICAL"} />
                    </div>

                    <div className="bg-slate-50 p-6 rounded-2xl space-y-3 border border-slate-100">
                       <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest italic">AI Akıllı Öneri</p>
                       <p className="text-xs font-bold text-slate-600 italic leading-relaxed">{r.oneriler.aksiyon}</p>
                    </div>

                    <Link href={`/panel/fleet/list`} className="flex items-center justify-center gap-3 w-full py-4 bg-indigo-50 text-indigo-600 rounded-2xl text-[10px] font-black uppercase italic hover:bg-indigo-100 transition-all">
                       Araç Kaydına Git <ArrowLeft className="w-4 h-4 rotate-180" />
                    </Link>
                 </div>
               ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ResultItem({ label, value, icon, isCritical }: any) {
  return (
    <div className="space-y-2">
       <div className="flex items-center gap-2 text-slate-400">
          <div className="scale-75">{icon}</div>
          <span className="text-[9px] font-black uppercase italic tracking-widest">{label}</span>
       </div>
       <p className={clsx("text-sm font-black italic uppercase", isCritical ? "text-rose-600" : "text-slate-900")}>{value || "BİLİNMİYOR"}</p>
    </div>
  );
}
