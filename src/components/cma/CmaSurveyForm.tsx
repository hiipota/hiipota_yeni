"use client";

import { useState, useMemo, useEffect } from "react";
import { 
  ClipboardList, CheckCircle2, Send, Info, 
  ArrowRight, ArrowLeft, Heart, ShieldCheck, Star,
  LayoutGrid, ListChecks, Sparkles, UserCheck,
  ShieldAlert, Fingerprint, Activity, Zap, Save, Loader2
} from "lucide-react";
import { clsx } from "clsx";
import { toast } from "react-hot-toast";

interface Soru {
  id: number;
  soru_metni: string;
  konu_adi: string;
  likert_skala: number;
}

export default function CmaSurveyForm({ 
  anketAdi, 
  donem, 
  sorular, 
  anketId, 
  uuidHash 
}: { 
  anketAdi: string, 
  donem: string, 
  sorular: Soru[],
  anketId: number,
  uuidHash: string
}) {
  const [cevaplar, setCevaplar] = useState<Record<number, number | string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { 
    setMounted(true); 
    // Load existing draft answers
    fetch(`/api/cma/respond?uuidHash=${uuidHash}`)
      .then(res => res.json())
      .then(data => {
        if (data.answers && data.answers.length > 0) {
          const loaded: Record<number, number | string> = {};
          data.answers.forEach((a: any) => {
            loaded[a.soru_id] = a.deger || a.cevap_metni || "";
          });
          setCevaplar(loaded);
        }
      })
      .catch(err => console.error("Draft load error:", err));
  }, [uuidHash]);

  const groupedQuestions = useMemo(() => {
    const groups: Record<string, Soru[]> = {};
    sorular.forEach(s => {
      if (!groups[s.konu_adi]) groups[s.konu_adi] = [];
      groups[s.konu_adi].push(s);
    });
    return Object.entries(groups);
  }, [sorular]);

  const currentGroup = groupedQuestions[currentPage];
  const totalPages = groupedQuestions.length;

  const handleCevap = (soruId: number, deger: number | string) => {
    setCevaplar(prev => ({ ...prev, [soruId]: deger }));
  };

  const nextStep = () => {
    const currentGroupQuestions = currentGroup[1];
    const finished = currentGroupQuestions.every(q => cevaplar[q.id] !== undefined && cevaplar[q.id] !== "");
    if (!finished) {
      alert("Lütfen bu bölümdeki tüm soruları yanıtlayınız.");
      return;
    }
    if (currentPage < totalPages - 1) setCurrentPage(p => p + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const prevStep = () => {
    if (currentPage > 0) setCurrentPage(p => p - 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDraft = async () => {
    if (Object.keys(cevaplar).length === 0) return;
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/cma/respond", {
        method: "POST",
        body: JSON.stringify({
          uuidHash,
          anketId,
          status: "devam",
          cevaplar: Object.entries(cevaplar).map(([id, val]) => ({ 
            soruId: parseInt(id), 
            deger: typeof val === 'number' ? val : 0,
            text: typeof val === 'string' ? val : ""
          }))
        })
      });
      if (res.ok) toast.success("İlerlemeniz taslak olarak kaydedildi.");
    } catch (err) {
      console.error(err);
      toast.error("Kaydedilirken bir hata oluştu.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    if (Object.keys(cevaplar).length < sorular.length) {
      alert("Lütfen tüm soruları yanıtlayınız.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/cma/respond", {
        method: "POST",
        body: JSON.stringify({
          uuidHash,
          anketId,
          cevaplar: Object.entries(cevaplar).map(([id, val]) => ({ 
            soruId: parseInt(id), 
            deger: typeof val === 'number' ? val : 0,
            text: typeof val === 'string' ? val : ""
          }))
        })
      });
      if (res.ok) setIsDone(true);
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const progress = Math.round((Object.keys(cevaplar).length / sorular.length) * 100);

  if (!mounted) return null;

  if (!sorular || sorular.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-10">
        <div className="max-w-md w-full bg-white p-12 rounded-[3rem] shadow-xl text-center space-y-6 animate-in fade-in duration-500">
           <div className="w-20 h-20 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mx-auto">
              <Info className="w-10 h-10" />
           </div>
           <h1 className="text-2xl font-black italic uppercase text-slate-900">Anket Boş</h1>
           <p className="text-sm font-bold text-slate-500 italic">Bu ankete henüz soru eklenmemiş veya sorular yayına alınmamış. Lütfen sistem yöneticisi ile iletişime geçin.</p>
        </div>
      </div>
    );
  }

  if (isDone) {
    return (
      <div className="min-h-screen bg-indigo-600 flex items-center justify-center p-6 sm:p-12">
        <div className="max-w-xl w-full bg-white p-16 rounded-[5rem] shadow-[0_64px_128px_-12px_rgba(0,0,0,0.3)] text-center space-y-12 animate-in zoom-in-95 duration-700 relative overflow-hidden">
           <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-50 rounded-full blur-[80px] -mr-32 -mt-32"></div>
           
           <div className="relative z-10 space-y-10">
              <div className="w-32 h-32 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto shadow-inner relative group">
                 <div className="absolute inset-0 bg-emerald-500/20 rounded-full animate-ping opacity-20"></div>
                 <CheckCircle2 className="w-16 h-16 relative z-10 group-hover:scale-110 transition-transform" />
              </div>
              
              <div className="space-y-4">
                 <div className="flex items-center justify-center gap-2 mb-4">
                    <Sparkles className="w-5 h-5 text-amber-500" />
                    <span className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.4em] italic">Katılım Başarılı</span>
                 </div>
                 <h1 className="text-5xl font-black italic uppercase text-slate-900 leading-none tracking-tighter">Değerli <span className="text-emerald-600">Katkınız</span> İçin Teşekkürler</h1>
                 <p className="text-[11px] font-black text-slate-400 uppercase italic tracking-widest pt-4">{anketAdi}</p>
              </div>

              <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100 text-sm font-bold text-slate-600 italic leading-relaxed">
                 Geri bildirimleriniz anonim olarak işlenmiş ve gelişim yolculuğumuza dahil edilmiştir. Şimdi bu pencereyi güvenle kapatabilirsiniz.
              </div>
           </div>
        </div>
      </div>
    );
  }

  return (
    <div className={clsx("min-h-screen bg-indigo-600 sm:py-20 px-4 sm:px-10 font-sans selection:bg-indigo-100 selection:text-indigo-600 animate-in fade-in duration-1000", isSubmitting && "pointer-events-none cursor-wait")}>
      <div className="max-w-4xl mx-auto space-y-12 relative">
        
        {/* Floating Intelligence Header */}
        <div className="bg-white/95 backdrop-blur-xl p-10 rounded-[4rem] shadow-[0_32px_64px_-12px_rgba(0,0,0,0.2)] flex flex-col lg:flex-row lg:items-center justify-between gap-8 border border-white/20 relative z-10 overflow-hidden">
           <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/5 rounded-full blur-3xl -mr-16 -mt-16"></div>
           <div className="flex items-center gap-6 relative z-10">
              <div className="w-16 h-16 rounded-[2rem] bg-slate-900 flex items-center justify-center text-white shadow-xl shadow-indigo-900/10">
                 <ClipboardList className="w-9 h-9" />
              </div>
              <div>
                 <h1 className="text-3xl font-black italic uppercase text-slate-900 leading-none mb-2 tracking-tighter">{anketAdi}</h1>
                 <div className="flex items-center gap-3">
                    <span className="text-[10px] font-black text-indigo-600 uppercase italic tracking-widest">{donem}</span>
                    <span className="w-1 h-1 rounded-full bg-slate-200"></span>
                    <span className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest">Bölüm {currentPage + 1} / {totalPages}</span>
                 </div>
              </div>
           </div>

           <div className="flex flex-col items-end gap-3 relative z-10">
              <div className="flex items-center gap-3">
                 <Zap className="w-4 h-4 text-amber-500 fill-amber-500 animate-pulse" />
                 <span className="text-[11px] font-black text-slate-900 italic uppercase">TAMAMLANMA: <span className="text-indigo-600">%{progress}</span></span>
              </div>
              <div className="w-64 h-3 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-50 shadow-inner">
                 <div 
                   className="h-full bg-gradient-to-r from-indigo-500 to-violet-600 rounded-full transition-all duration-700 ease-out shadow-sm" 
                   style={{ width: `${progress}%` }}
                 ></div>
              </div>
           </div>
        </div>

        {/* Content Area - Focused Card */}
        <div className="bg-white rounded-[5rem] shadow-[0_80px_160px_-12px_rgba(0,0,0,0.4)] overflow-hidden border border-white/20 relative animate-in slide-in-from-bottom-12 duration-1000">
           {/* Section Banner */}
           <div className="bg-slate-950 p-10 text-white flex items-center justify-between relative">
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/10 to-violet-600/10 opacity-50"></div>
              <div className="flex items-center gap-5 relative z-10">
                 <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-indigo-400 backdrop-blur-md">
                    <Activity className="w-6 h-6" />
                 </div>
                 <p className="text-lg font-black italic uppercase tracking-widest text-indigo-100 leading-none">
                   {currentGroup?.[0]}
                 </p>
              </div>
              <div className="hidden md:flex items-center gap-3 relative z-10 px-6 py-2 bg-white/5 rounded-full border border-white/5 backdrop-blur-md">
                 <ShieldCheck className="w-4 h-4 text-emerald-400" />
                 <span className="text-[9px] font-black uppercase italic tracking-[0.2em] text-slate-400">Gizlilik Modu Aktif</span>
              </div>
           </div>

           <div className="p-6 sm:p-12 space-y-4 relative z-10">
              {currentGroup?.[1].map((soru, index) => (
                <div key={soru.id} className="group flex flex-col xl:flex-row items-start xl:items-center justify-between gap-6 p-5 sm:p-6 rounded-[2rem] hover:bg-slate-50/80 transition-all duration-300 border border-transparent hover:border-slate-100 shadow-sm hover:shadow-md animate-in fade-in">
                   <div className="flex-1 flex gap-5 w-full">
                     <span className="w-10 h-10 shrink-0 rounded-xl bg-indigo-50 flex items-center justify-center text-sm font-black text-indigo-600 shadow-inner mt-0.5">
                       {index + 1}
                     </span>
                     <div className="flex-1">
                       <h3 className="text-base sm:text-lg font-bold text-slate-800 leading-snug group-hover:text-indigo-950 transition-colors pt-1">
                         {soru.soru_metni}
                       </h3>
                     </div>
                   </div>

                   <div className="w-full xl:w-auto shrink-0 pl-14 xl:pl-0">
                     {soru.likert_skala ? (
                       <div className="flex items-center gap-1.5 sm:gap-2 bg-white p-2 rounded-full border border-slate-100 shadow-inner">
                          <span className="text-[10px] font-bold text-slate-300 pl-3 pr-1 hidden sm:block select-none">KATILMIYORUM</span>
                          {[1, 2, 3, 4, 5].map((val) => (
                            <button 
                              key={val}
                              onClick={() => handleCevap(soru.id, val)}
                              className={clsx(
                                "w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded-full font-black text-sm transition-all duration-300 border-2 select-none",
                                cevaplar[soru.id] === val 
                                  ? "bg-indigo-600 border-indigo-600 text-white shadow-lg scale-110" 
                                  : "bg-slate-50 border-transparent text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 hover:scale-105"
                              )}
                            >
                              {val}
                            </button>
                          ))}
                          <span className="text-[10px] font-bold text-slate-300 pr-3 pl-1 hidden sm:block select-none">KATILIYORUM</span>
                       </div>
                     ) : (
                       <div className="w-full xl:w-96">
                          <textarea 
                             className="w-full min-h-[100px] p-5 bg-white rounded-[1.5rem] border border-slate-200 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 outline-none transition-all text-sm font-medium text-slate-700 placeholder:text-slate-300 shadow-inner resize-y"
                             placeholder="Açık uçlu görüşünüzü belirtin..."
                             value={cevaplar[soru.id] || ""}
                             onChange={(e) => handleCevap(soru.id, e.target.value)}
                          />
                       </div>
                     )}
                   </div>
                </div>
              ))}
           </div>

            {/* Dynamic Navigation Footer */}
            <div className="p-12 sm:p-16 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-8 border-t border-slate-50">
               <div className="flex items-center gap-4">
                  <button 
                    onClick={prevStep}
                    disabled={currentPage === 0 || isSubmitting}
                    className={clsx(
                      "flex items-center gap-4 px-10 py-6 rounded-[2.5rem] font-black text-xs uppercase italic tracking-widest transition-all",
                      currentPage === 0 ? "text-slate-200 cursor-not-allowed opacity-30" : "text-slate-500 hover:bg-white hover:text-slate-900 shadow-sm"
                    )}
                  >
                     <ArrowLeft className="w-5 h-5" /> ÖNCEKİ
                  </button>

                  <button 
                    onClick={handleDraft}
                    disabled={isSubmitting}
                    className="flex items-center gap-3 px-8 py-6 text-slate-400 hover:text-indigo-600 font-black text-[10px] uppercase italic tracking-widest transition-all disabled:opacity-50"
                  >
                     {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} TASLAK KAYDET
                  </button>
               </div>

               <div className="flex flex-col items-center gap-3">
                  <div className="flex gap-2">
                     {groupedQuestions.map((_, i) => (
                       <div key={i} className={clsx("w-2 h-2 rounded-full transition-all duration-500", i === currentPage ? "bg-indigo-600 w-8" : "bg-slate-200")}></div>
                     ))}
                  </div>
               </div>

               {currentPage < totalPages - 1 ? (
                 <button 
                   onClick={nextStep}
                   disabled={isSubmitting}
                   className="group flex items-center gap-4 px-14 py-6 bg-indigo-600 text-white rounded-[2.5rem] font-black text-xs uppercase italic tracking-[0.2em] shadow-[0_20px_40px_-10px_rgba(79,70,229,0.5)] hover:bg-slate-900 hover:scale-105 transition-all disabled:opacity-50"
                 >
                    İLERLE <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform" />
                 </button>
               ) : (
                 <button 
                   onClick={handleSubmit}
                   disabled={isSubmitting}
                   className="group flex items-center gap-6 px-16 py-7 bg-slate-950 text-white rounded-[2.5rem] font-black text-sm uppercase italic tracking-[0.3em] shadow-[0_24px_48px_-12px_rgba(0,0,0,0.4)] hover:bg-emerald-600 hover:scale-105 transition-all disabled:opacity-50"
                 >
                    {isSubmitting ? "İŞLENİYOR..." : "BİTİR"}
                    {!isSubmitting && <Send className="w-6 h-6 text-indigo-400 group-hover:text-white transition-colors" />}
                 </button>
               )}
            </div>
        </div>

        {/* Global Security Indicator */}
        <div className="flex flex-col items-center gap-6 pb-20 pt-10">
           <div className="flex items-center gap-8 px-12 py-6 bg-white/5 rounded-[3rem] border border-white/10 backdrop-blur-md">
              <div className="flex items-center gap-3">
                 <ShieldCheck className="w-4 h-4 text-emerald-400" />
                 <span className="text-[10px] font-black text-white/50 uppercase italic tracking-widest">Uçtan Uca Şifreleme</span>
              </div>
              <div className="w-1 h-1 rounded-full bg-white/10"></div>
              <div className="flex items-center gap-3">
                 <Fingerprint className="w-4 h-4 text-indigo-400" />
                 <span className="text-[10px] font-black text-white/50 uppercase italic tracking-widest">Anonim Kimlik</span>
              </div>
           </div>
           <p className="text-[10px] font-black text-white/30 uppercase italic tracking-[0.4em] text-center max-w-sm leading-relaxed">
              Bu anket verileri bağımsız bir analiz motoru tarafından işlenmektedir. Yanıtlarınız kanun dışı ve/veya kurumsallık dışı olmadığı müddetçe şirket yönetimi ile paylaşılmaz.
           </p>
        </div>
      </div>
    </div>
  );
}
