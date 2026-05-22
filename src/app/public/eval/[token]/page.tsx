"use client";

import { useEffect, useState } from "react";
import { 
  Star, ChevronRight, ChevronLeft, 
  Send, Loader2, Globe, ShieldCheck,
  CheckCircle2, Info
} from "lucide-react";
import { clsx } from "clsx";
import { toast } from "react-hot-toast";

export default function PublicEvaluationPage({ params }: { params: { token: string } }) {
  const [data, setData] = useState<any>(null);
  const [responses, setResponses] = useState<any>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [showKvkk, setShowKvkk] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch(`/api/public/360/evaluate?token=${params.token}`);
      const json = await res.json();
      if (res.ok) {
        setData(json);
      } else {
        toast.error(json.error || "Hata oluştu");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/public/360/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          token: params.token, 
          responses: Object.entries(responses).map(([qid, val]: any) => ({
            questionId: qid,
            score: val.score,
            comment: val.comment
          }))
        }),
      });

      if (res.ok) {
        setIsCompleted(true);
      } else {
        const err = await res.json();
        toast.error(err.error);
      }
    } catch (err) {
      toast.error("Gönderilirken bir hata oluştu");
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateResponse = (questionId: string, score: number, comment?: string) => {
    setResponses({
      ...responses,
      [questionId]: {
        ...responses[questionId],
        score,
        comment: comment !== undefined ? comment : (responses[questionId]?.comment || "")
      }
    });
  };

  if (isLoading) return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 space-y-4">
      <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
      <p className="font-black text-slate-400 uppercase tracking-widest text-xs">Yükleniyor...</p>
    </div>
  );

  if (!data) return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
      <div className="bg-white p-12 rounded-[4rem] shadow-2xl max-w-md space-y-6">
        <Info className="w-16 h-16 text-red-500 mx-auto" />
        <h1 className="text-3xl font-black text-slate-900">Geçersiz Erişim</h1>
        <p className="text-slate-400 font-medium leading-relaxed">Değerlendirme süresi dolmuş veya bağlantı geçersiz olabilir. Lütfen size iletilen linki kontrol edin.</p>
      </div>
    </div>
  );

  if (isCompleted) return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
       <div className="bg-white p-16 rounded-[4rem] shadow-2xl max-w-xl space-y-8 animate-in zoom-in-95 duration-700">
          <div className="w-24 h-24 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-600">
             <CheckCircle2 className="w-12 h-12" />
          </div>
          <h1 className="text-4xl font-black text-slate-900">Teşekkür Ederiz!</h1>
          <p className="text-lg text-slate-400 font-medium">Değerlendirmeniz başarıyla sisteme kaydedildi. Geri bildiriminiz bizim için çok değerli.</p>
          <div className="pt-8 border-t border-slate-50">
             <p className="text-xs font-black text-slate-300 uppercase tracking-[0.2em]">HİİPOTA.AI TARAFINDAN GÜVENCE ALTINA ALINDI</p>
          </div>
       </div>
    </div>
  );

  if (showKvkk) return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
       <div className="bg-white p-12 rounded-[4rem] shadow-2xl max-w-2xl space-y-8 animate-in slide-in-from-bottom-10 duration-700">
          <div className="flex items-center gap-4">
             <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg">
                <ShieldCheck className="w-8 h-8" />
             </div>
             <h2 className="text-2xl font-black text-slate-900 tracking-tight">Gizlilik Bildirimi ve KVKK</h2>
          </div>
          <div className="p-8 bg-slate-50 rounded-3xl space-y-4 max-h-64 overflow-y-auto custom-scrollbar">
             <p className="text-xs text-slate-500 font-medium leading-relaxed">
                6698 Sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında, paylaştığınız geri bildirimler anonimleştirilerek işlenecektir. Kimlik bilgileriniz üçüncü taraflarla paylaşılmayacak, sadece şirket içi gelişim süreçlerinde istatistiksel veri olarak kullanılacaktır.
             </p>
             <p className="text-xs text-slate-500 font-medium leading-relaxed">
                Girdiğiniz veriler Hiipota.AI altyapısı üzerinde güvenli bir şekilde saklanmakta ve analiz edilmektedir. Değerlendirmeye devam ederek bu şartları kabul etmiş sayılırsınız.
             </p>
          </div>
          <div className="flex items-center gap-4 p-4 border-2 border-slate-100 rounded-3xl">
             <input 
               type="checkbox" 
               checked={kvkkAccepted} 
               onChange={(e) => setKvkkAccepted(e.target.checked)}
               className="w-6 h-6 rounded-lg text-indigo-600 focus:ring-indigo-500 border-slate-300" 
             />
             <span className="text-sm font-black text-slate-700">KVKK Aydınlatma Metnini okudum ve onaylıyorum.</span>
          </div>
          <button 
            disabled={!kvkkAccepted}
            onClick={() => setShowKvkk(false)}
            className="w-full py-6 bg-slate-900 text-white rounded-[2.5rem] font-black hover:bg-indigo-600 transition-all shadow-xl disabled:opacity-50 active:scale-95 flex items-center justify-center gap-2"
          >
            DEĞERLENDİRMEYE BAŞLA
            <ChevronRight className="w-5 h-5" />
          </button>
       </div>
    </div>
  );

  const currentQuestion = data.questions[currentIndex];
  const progress = Math.round((Object.keys(responses).length / data.questions.length) * 100);

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-6">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="bg-white p-10 rounded-[3.5rem] shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-6 border border-white">
           <div className="flex items-center gap-6">
              <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg">
                <Globe className="w-8 h-8" />
              </div>
              <div>
                <h1 className="text-2xl font-black text-slate-900">Performans Değerlendirme</h1>
                <p className="text-sm text-slate-400 font-medium">Değerlendirilen: <span className="text-slate-900 font-black">{data.participant.evaluatee.firstName} {data.participant.evaluatee.lastName}</span></p>
              </div>
           </div>
           <div className="text-right">
              <p className="text-xs font-black text-slate-400 uppercase tracking-widest">İLERLEME</p>
              <div className="flex items-center gap-3">
                 <div className="w-32 h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-600 transition-all duration-700" style={{ width: `${progress}%` }} />
                 </div>
                 <span className="text-xl font-black text-slate-900">%{progress}</span>
              </div>
           </div>
        </div>

        {/* Question Card */}
        {currentQuestion && (
          <div className="bg-white p-12 rounded-[4rem] shadow-2xl space-y-12 animate-in slide-in-from-right-4 duration-500 border border-white">
             <div className="space-y-4">
                <span className="px-4 py-1.5 bg-indigo-50 text-indigo-600 rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
                  {currentQuestion.category}
                </span>
                <h2 className="text-3xl font-black text-slate-900 leading-tight">
                  {currentQuestion.question}
                </h2>
                <p className="text-slate-400 font-medium">{currentQuestion.description || "Lütfen bu yetkinlik için uygun bir puan seçin."}</p>
             </div>

             <div className="flex flex-wrap items-center justify-between gap-4 py-8 border-y border-slate-50">
               {[1, 2, 3, 4, 5].map((score) => (
                 <button
                   key={score}
                   onClick={() => updateResponse(currentQuestion.id, score)}
                   className={clsx(
                     "w-24 h-24 rounded-3xl flex flex-col items-center justify-center gap-1 transition-all transform active:scale-90",
                     responses[currentQuestion.id]?.score === score 
                      ? "bg-indigo-600 text-white shadow-2xl scale-110" 
                      : "bg-slate-50 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                   )}
                 >
                   <span className="text-2xl font-black">{score}</span>
                   <span className="text-[10px] font-black uppercase tracking-widest">
                     {score === 1 ? 'Çok Az' : score === 5 ? 'Harika' : ''}
                   </span>
                 </button>
               ))}
             </div>

             <div className="space-y-4">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Yorumlarınız</label>
                <textarea 
                  value={responses[currentQuestion.id]?.comment || ""}
                  onChange={(e) => updateResponse(currentQuestion.id, responses[currentQuestion.id]?.score, e.target.value)}
                  placeholder="Gözlemlerinizi buraya yazabilirsiniz..."
                  className="w-full p-8 bg-slate-50 rounded-[2.5rem] border-2 border-transparent focus:border-indigo-600 focus:bg-white transition-all outline-none font-medium text-slate-700 min-h-[160px]"
                />
             </div>

             <div className="flex items-center justify-between pt-6">
                <button 
                  onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                  disabled={currentIndex === 0}
                  className="flex items-center gap-2 px-8 py-4 text-slate-400 font-black text-xs hover:text-slate-900 disabled:opacity-0 transition-all"
                >
                  <ChevronLeft className="w-5 h-5" />
                  ÖNCEKİ
                </button>

                {currentIndex < data.questions.length - 1 ? (
                  <button 
                    onClick={() => setCurrentIndex(prev => prev + 1)}
                    className="flex items-center gap-3 px-10 py-5 bg-slate-900 text-white rounded-[2rem] font-black text-sm shadow-xl hover:bg-indigo-600 transition-all active:scale-95"
                  >
                    SONRAKİ
                    <ChevronRight className="w-5 h-5" />
                  </button>
                ) : (
                  <button 
                    onClick={handleSubmit}
                    disabled={isSubmitting || progress < 100}
                    className="flex items-center gap-3 px-10 py-5 bg-emerald-600 text-white rounded-[2rem] font-black text-sm shadow-xl hover:bg-emerald-700 transition-all active:scale-95 disabled:opacity-50"
                  >
                    {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                    DEĞERLENDİRMEYİ TAMAMLA
                  </button>
                )}
             </div>
          </div>
        )}

        <div className="text-center space-y-2">
           <div className="flex items-center justify-center gap-2 text-slate-300">
              <ShieldCheck className="w-4 h-4" />
              <span className="text-[10px] font-black uppercase tracking-widest">Gizli ve Anonim Değerlendirme Altyapısı</span>
           </div>
        </div>
      </div>
    </div>
  );
}
