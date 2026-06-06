"use client";

import { useState } from "react";
import { 
  X, Loader2, Users, ArrowRight, ShieldCheck, CheckCircle2
} from "lucide-react";
import { toast } from "sonner";
import { clsx } from "clsx";

interface FillSurveyModalProps {
  survey: any;
  session: any;
  onClose: () => void;
  onSuccess: (badgeData: { title: string, date: string }) => void;
}

export function FillSurveyModal({ survey, session, onClose, onSuccess }: FillSurveyModalProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [currentFillStep, setCurrentFillStep] = useState(0);
  const [demographicsFilled, setDemographicsFilled] = useState(false);

  const submitAnswers = async () => {
    const missing = (survey.questions || []).filter((q: any) => q.isRequired && !answers[q.id]);
    if (missing.length > 0) { 
      toast.error(`${missing.length} zorunlu soru yanıtlanmadı`); 
      return; 
    }
    
    setSubmitting(true);
    try {
      const demographics = {
         department: (session?.user as any)?.department || "Operasyon",
         title: (session?.user as any)?.title || "Uzman",
         tenure: "2-5 Yıl",
         location: "Merkez Ofis"
      };
      const res = await fetch(`/api/surveys/${survey.id}/respond`, {
        method: "POST", 
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
           answers: Object.entries(answers).map(([qId, val]) => ({ questionId: qId, value: val })),
           demographics
        }),
      });
      
      if (res.ok) { 
         onSuccess({ title: survey.title, date: new Date().toLocaleDateString("tr-TR") });
      } else { 
        const d = await res.json(); 
        toast.error(d.error || "Yanıtlar kaydedilirken bir hata oluştu."); 
      }
    } catch (err) {
      toast.error("Bağlantı hatası.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-xl">
      <div className="bg-white w-full max-w-5xl rounded-[3rem] shadow-2xl max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-500 overflow-hidden border border-white/20">
        {/* Header */}
        <div className="p-10 border-b border-slate-100 shrink-0 bg-gradient-to-br from-indigo-900 via-indigo-800 to-violet-900 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-white opacity-5 rounded-full blur-[100px] -mr-32 -mt-32"></div>
          <div className="relative z-10 flex items-center justify-between">
            <div>
              <h2 className="text-4xl font-black text-white italic uppercase tracking-tighter mb-2">{survey.title}</h2>
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded-full bg-white/10 border border-white/20 text-indigo-200 text-[10px] font-black uppercase tracking-widest">
                   {survey.questions?.length || 0} Soru Toplam
                </span>
                <span className="text-indigo-200/60 text-xs font-medium">{survey.description || "Lütfen soruları içtenlikle yanıtlayınız."}</span>
              </div>
            </div>
            <button onClick={onClose} className="w-12 h-12 rounded-2xl bg-white/10 hover:bg-rose-500 text-white flex items-center justify-center transition-all">
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto bg-slate-50/50 p-10 scrollbar-hide">
          {!demographicsFilled ? (
            <div className="max-w-2xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-8 duration-700">
              <div className="text-center space-y-4">
                <div className="w-24 h-24 bg-indigo-600 rounded-[2.5rem] flex items-center justify-center text-white mx-auto shadow-2xl shadow-indigo-200 rotate-3">
                  <Users className="w-12 h-12" />
                </div>
                <h3 className="text-3xl font-black text-slate-900 uppercase italic tracking-tighter">Başlamadan Önce</h3>
                <p className="text-slate-500 font-medium">Analiz sonuçlarını daha sağlıklı yorumlayabilmemiz için demografik bilgilerinizi belirtiniz.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
                {[
                  { label: "Departman", options: ["Yazılım / Ar-Ge", "Pazarlama / Satış", "İnsan Kaynakları", "Finans / Operasyon", "Üretim / Saha"] },
                  { label: "Unvan Seviyesi", options: ["Giriş Seviyesi (Junior)", "Uzman Seviyesi (Mid/Senior)", "Yönetici / Takım Lideri", "Üst Yönetim / C-Level"] },
                  { label: "Şirket Kıdemi", options: ["0-1 Yıl", "1-3 Yıl", "3-5 Yıl", "5+ Yıl"] },
                  { label: "Lokasyon", options: ["Merkez Ofis (Teknopark)", "Bölge Ofisi", "Uzaktan (Remote)"] }
                ].map((item, idx) => (
                  <div key={idx} className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">{item.label}</label>
                    <select className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl px-6 text-sm font-bold focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 outline-none transition-all cursor-pointer">
                      {item.options.map(opt => <option key={opt}>{opt}</option>)}
                    </select>
                  </div>
                ))}
                <button 
                  onClick={() => setDemographicsFilled(true)}
                  className="md:col-span-2 mt-4 h-16 bg-slate-900 hover:bg-indigo-600 text-white rounded-[2rem] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-4 shadow-xl"
                >
                  ANALİZE BAŞLA <ArrowRight className="w-5 h-5" />
                </button>
              </div>
              
              <div className="bg-amber-50/50 border border-amber-100 p-6 rounded-[2rem] flex items-center gap-4">
                <ShieldCheck className="w-8 h-8 text-amber-600" />
                <p className="text-xs font-bold text-amber-900 leading-relaxed uppercase italic">
                  Kimliğiniz Gizlidir. Tüm yanıtlar anonim olarak toplanmakta ve hiçbir yöneticiyle paylaşılmamaktadır.
                </p>
              </div>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-12">
              <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                     <div className="w-2 h-6 bg-indigo-600 rounded-full"></div>
                     <h4 className="text-xl font-black text-slate-900 uppercase italic tracking-tighter">Analiz İlerlemesi</h4>
                  </div>
                  <span className="text-sm font-black text-indigo-600 italic">SAYFA {currentFillStep + 1} / {Math.ceil((survey.questions?.length || 0) / 25)}</span>
                </div>
                <div className="flex gap-2 h-2.5">
                  {Array.from({ length: Math.ceil((survey.questions?.length || 0) / 25) }).map((_, idx) => (
                    <div key={idx} className={clsx("flex-1 rounded-full transition-all duration-1000", idx <= currentFillStep ? "bg-indigo-600 shadow-[0_0_10px_rgba(79,70,229,0.4)]" : "bg-slate-100")}></div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {survey.questions?.sort((a: any, b: any) => a.order - b.order)
                  .slice(currentFillStep * 25, (currentFillStep + 1) * 25)
                  .map((q: any, i: number) => {
                    const qIndex = currentFillStep * 25 + i + 1;
                    return (
                      <div key={q.id} className="group bg-white hover:bg-indigo-50/30 p-6 rounded-[2rem] border border-slate-100 hover:border-indigo-200 transition-all duration-300">
                         <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                            <div className="flex gap-6 items-start flex-1">
                               <span className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-[11px] font-black text-slate-400 border border-slate-100 group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600 transition-all shrink-0">
                                  {qIndex}
                               </span>
                               <p className="text-base font-bold text-slate-700 pt-1.5 leading-tight">{q.text}</p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 lg:justify-end shrink-0 pl-16 lg:pl-0">
                               {q.type === "SINGLE_CHOICE" || q.type === "YES_NO" || q.type === "MULTIPLE_CHOICE" ? (
                                 (q.options?.length > 0 ? (typeof q.options === 'string' ? JSON.parse(q.options) : q.options) : ["Evet", "Hayır"]).map((opt: string) => (
                                   <button
                                     key={opt}
                                     onClick={() => setAnswers(prev => ({ ...prev, [q.id]: opt }))}
                                     className={clsx(
                                       "px-5 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all border-2",
                                       answers[q.id] === opt 
                                         ? "bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-100 scale-105" 
                                         : "bg-white border-slate-100 text-slate-400 hover:border-indigo-300 hover:text-indigo-600"
                                     )}
                                   >
                                     {opt}
                                   </button>
                                 ))
                               ) : q.type === "RATING" ? (
                                 <div className="flex gap-2">
                                   {[1, 2, 3, 4, 5].map(num => (
                                     <button
                                       key={num}
                                       onClick={() => setAnswers(prev => ({ ...prev, [q.id]: num.toString() }))}
                                       className={clsx(
                                         "w-11 h-11 rounded-xl flex items-center justify-center text-xs font-black transition-all border-2",
                                         answers[q.id] === num.toString()
                                           ? "bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-100 scale-110" 
                                           : "bg-white border-slate-100 text-slate-400 hover:border-indigo-300"
                                       )}
                                     >
                                       {num}
                                     </button>
                                   ))}
                                 </div>
                               ) : (
                                 <input 
                                   value={answers[q.id] || ""} 
                                   onChange={e => setAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                                   placeholder="Yorumunuz..."
                                   className="bg-slate-50 border border-slate-200 rounded-xl px-6 py-3 text-sm font-bold focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 w-full lg:w-80 transition-all outline-none"
                                 />
                               )}
                            </div>
                         </div>
                      </div>
                    );
                  })}
              </div>

              <div className="flex items-center justify-between pt-10 pb-20">
                 <button 
                   disabled={currentFillStep === 0}
                   onClick={() => {
                      setCurrentFillStep(s => s - 1);
                      document.querySelector('.flex-1.overflow-y-auto')?.scrollTo({ top: 0, behavior: 'smooth' });
                   }}
                   className="px-10 py-5 bg-white text-slate-400 border border-slate-100 rounded-[2rem] text-[11px] font-black uppercase tracking-widest hover:bg-slate-50 disabled:opacity-0 transition-all shadow-sm"
                 >
                    GERİ GİT
                 </button>

                 {(currentFillStep + 1) * 25 < (survey.questions?.length || 0) ? (
                   <button 
                     onClick={() => {
                       const pageQs = (survey.questions || []).slice(currentFillStep * 25, (currentFillStep + 1) * 25);
                       const missing = pageQs.filter((pq:any) => pq.isRequired && !answers[pq.id]);
                       if (missing.length > 0) { toast.error(`${missing.length} soru henüz yanıtlanmadı.`); return; }
                       setCurrentFillStep(s => s + 1);
                       document.querySelector('.flex-1.overflow-y-auto')?.scrollTo({ top: 0, behavior: 'smooth' });
                     }}
                     className="px-12 py-5 bg-slate-900 text-white rounded-[2rem] text-[11px] font-black uppercase tracking-widest hover:bg-indigo-600 transition-all flex items-center gap-4 shadow-2xl shadow-indigo-900/20"
                   >
                      SONRAKİ SAYFA <ArrowRight className="w-5 h-5" />
                   </button>
                 ) : (
                   <button 
                     onClick={submitAnswers}
                     disabled={submitting}
                     className="px-16 py-5 bg-emerald-600 text-white rounded-[2rem] text-[11px] font-black uppercase tracking-widest hover:bg-emerald-700 transition-all flex items-center gap-4 shadow-2xl shadow-emerald-600/30"
                   >
                      {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />} ANALİZİ TAMAMLA
                   </button>
                 )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
