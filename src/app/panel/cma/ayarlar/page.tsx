"use client";

import { useState, useEffect } from "react";
import { 
  Settings2, ArrowLeft, Building2, ShieldCheck, 
  Share2, Save, AlertCircle, CheckCircle2, Loader2
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";

export default function CmaSettingsPage() {
  const { data: session } = useSession();
  const [karsilastirmaIzni, setKarsilastirmaIzni] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const tenantId = (session?.user as any)?.tenantId;

  useEffect(() => {
    if (tenantId) {
      fetchSettings();
    }
  }, [tenantId]);

  const fetchSettings = async () => {
    try {
      const res = await fetch(`/api/cma/settings-get?tenantId=${tenantId}`);
      if (res.ok) {
        const data = await res.json();
        setKarsilastirmaIzni(!!data.karsilastirma_izni);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/cma/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId, karsilastirmaIzni })
      });
      if (res.ok) {
        alert("Ayarlar başarıyla kaydedildi.");
      }
    } catch (err) {
      console.error(err);
      alert("Hata oluştu.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500 pb-20">
      {/* Header */}
      <div>
        <Link href="/panel/cma" className="flex items-center gap-2 text-[10px] font-black text-indigo-400 uppercase tracking-widest italic mb-4 hover:text-indigo-600 transition-all">
          <ArrowLeft className="w-3 h-3" /> Dashboard'a Dön
        </Link>
        <div className="flex items-center gap-3 mb-2">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 flex items-center justify-center text-white shadow-lg shadow-slate-900/20">
            <Settings2 className="w-7 h-7" />
          </div>
            <h1 className="text-4xl font-black tracking-tighter italic uppercase text-slate-900">
              ÇMA AYARLARI
            </h1>
        </div>
        <p className="text-slate-500 font-bold italic uppercase text-xs tracking-widest">
          Çalışan Memnuniyeti Anketi modülü için kurumsal konfigürasyon
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8">
        <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm space-y-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Share2 className="w-5 h-5 text-indigo-600" />
              <h3 className="text-sm font-black text-slate-900 uppercase italic">Veri Karşılaştırma & Benchmarking</h3>
            </div>
            <span className={karsilastirmaIzni ? "text-emerald-500" : "text-slate-300"}>
              {karsilastirmaIzni ? <CheckCircle2 className="w-6 h-6" /> : <AlertCircle className="w-6 h-6" />}
            </span>
          </div>

          <p className="text-xs text-slate-500 font-bold italic leading-relaxed bg-slate-50 p-6 rounded-2xl border-l-4 border-indigo-500">
            Karşılaştırma izni verildiğinde, şirketinizin anonimleştirilmiş olgunluk skorları diğer sektör paydaşları ile (şirket ismi gizli tutularak) kıyaslanabilir. Bu ayar, sektör ortalamalarını görmeniz için gereklidir.
          </p>

          <div className="space-y-4">
             <label className="flex items-center gap-4 p-5 bg-slate-50 rounded-3xl cursor-pointer hover:bg-slate-100 transition-all border border-transparent hover:border-indigo-100">
                <input 
                  type="checkbox" 
                  checked={karsilastirmaIzni}
                  onChange={(e) => setKarsilastirmaIzni(e.target.checked)}
                  className="w-6 h-6 rounded-lg border-slate-300 text-indigo-600 focus:ring-0" 
                />
                <div>
                   <p className="text-sm font-black text-slate-900 uppercase italic">Karşılaştırma İzni Ver</p>
                   <p className="text-[10px] text-slate-400 font-bold uppercase italic mt-1">Anonim verilerin benchmarking havuzuna eklenmesine izin veriyorum.</p>
                </div>
             </label>
          </div>

          <hr className="border-slate-50" />

          {/* Module Visibility */}
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <Building2 className="w-5 h-5 text-indigo-600" />
              <h3 className="text-sm font-black text-slate-900 uppercase italic">Modül Erişimi</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-6 bg-slate-50 rounded-[2rem] space-y-2">
                <p className="text-[10px] font-black text-slate-400 uppercase italic">Sonuç Görme Yetkisi</p>
                <select className="w-full bg-transparent border-none p-0 text-sm font-bold italic text-slate-700 outline-none focus:ring-0">
                  <option>Sadece Üst Yönetim</option>
                  <option>Tüm Yöneticiler</option>
                  <option>Özel İzinli Personel</option>
                </select>
              </div>
              <div className="p-6 bg-slate-50 rounded-[2rem] space-y-2">
                <p className="text-[10px] font-black text-slate-400 uppercase italic">Anket Başlatma Yetkisi</p>
                <select className="w-full bg-transparent border-none p-0 text-sm font-bold italic text-slate-700 outline-none focus:ring-0">
                  <option>Sadece Şirket Admin</option>
                  <option>İK Departmanı</option>
                </select>
              </div>
            </div>
          </div>

          <div className="pt-6">
            <button 
              onClick={handleSave}
              disabled={isSaving}
              className="w-full py-5 bg-slate-900 text-white rounded-[2.5rem] font-black text-sm uppercase italic shadow-2xl hover:bg-slate-800 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
              Ayarları Kaydet
            </button>
          </div>
        </div>

        {/* Info Banner */}
        <div className="bg-indigo-600 p-10 rounded-[3rem] text-white shadow-xl relative overflow-hidden">
           <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
           <div className="relative z-10 flex items-start gap-6">
              <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <h4 className="text-xl font-black italic uppercase">Veri Güvenliği Taahhüdü</h4>
                <p className="text-sm font-bold text-indigo-100 italic leading-relaxed">
                  CMA modülü kapsamında toplanan tüm bireysel yanıtlar şifrelenmiş olarak saklanır. Hiçbir yönetici veya admin, çalışanların bireysel yanıtlarını eşleştiremez. Sonuçlar sadece toplu analiz ve skor olarak raporlanır.
                </p>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
