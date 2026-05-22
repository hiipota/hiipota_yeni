"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { 
  Star, ChevronRight, ChevronLeft, 
  Save, CheckCircle2, Clock, 
  AlertCircle, Info, Send, Loader2
} from "lucide-react";
import { useSession } from "next-auth/react";
import { clsx } from "clsx";
import PremiumLoader from "@/components/PremiumLoader";
import { toast } from "react-hot-toast";

export default function EvaluationFormPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { data: session } = useSession();
  const [questions, setQuestions] = useState<any[]>([]);
  const [participant, setParticipant] = useState<any>(null);
  const [responses, setResponses] = useState<any>({}); // { questionId: { score, comment } }
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  const autoSaveTimer = useRef<any>(null);

  useEffect(() => {
    fetchData();
    return () => {
      if (autoSaveTimer.current) clearInterval(autoSaveTimer.current);
    };
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/performance/360/evaluate?participantId=${params.id}`);
      const data = await res.json();
      
      setQuestions(data.questions || []);
      setParticipant(data.participant);
      
      if (data.draft) {
        setResponses(JSON.parse(data.draft.data));
      }

      // Start auto-save timer (every 30 seconds)
      autoSaveTimer.current = setInterval(() => {
        handleSave(true);
      }, 30000);

    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async (isDraft = true) => {
    if (Object.keys(responses).length === 0) return;
    
    try {
      const res = await fetch("/api/performance/360/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          participantId: params.id, 
          responses: Object.entries(responses).map(([qid, val]: any) => ({
            questionId: qid,
            score: val.score,
            comment: val.comment
          })),
          isDraft 
        }),
      });

      if (res.ok) {
        setLastSaved(new Date());
        if (!isDraft) {
          toast.success("Değerlendirme tamamlandı.");
          router.push("/panel/performance/360");
        }
      }
    } catch (err) {
      console.error("Save error:", err);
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

  const currentQuestion = questions[currentIndex];
  const progress = Math.round((Object.keys(responses).length / questions.length) * 100);

  if (isLoading) return <PremiumLoader />;

  return (
    <div className="max-w-4xl mx-auto space-y-10 animate-in fade-in zoom-in-95 duration-700 pb-20">
      {/* Header & Progress */}
      <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-2xl space-y-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 h-2 bg-indigo-600 transition-all duration-1000" style={{ width: `${progress}%` }} />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Değerlendirme Formu</h1>
            <p className="text-sm text-slate-400 font-medium tracking-tight">
              Değerlendirilen: <span className="text-slate-900 font-black">{participant?.evaluatee?.firstName} {participant?.evaluatee?.lastName}</span>
            </p>
          </div>
          <div className="text-right">
             <div className="flex items-center justify-end gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
               {lastSaved ? (
                 <div className="flex items-center gap-2 text-emerald-500 animate-in fade-in duration-500">
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                    KAYDEDİLDİ: {lastSaved.toLocaleTimeString()}
                 </div>
               ) : (
                 <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-slate-300 rounded-full" />
                    OTOMATİK KAYIT AKTİF
                 </div>
               )}
             </div>
             <p className="text-2xl font-black text-indigo-600">%{progress} Tamamlandı</p>
          </div>
        </div>
      </div>

      {/* Question Card */}
      {currentQuestion && (
        <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-2xl space-y-12 animate-in slide-in-from-right-4 duration-500">
           <div className="space-y-4">
              <span className="px-4 py-1.5 bg-indigo-50 text-indigo-600 rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
                {currentQuestion.category}
              </span>
              <h2 className="text-3xl font-black text-slate-900 leading-tight">
                {currentQuestion.question}
              </h2>
              {currentQuestion.description && (
                <p className="text-slate-400 font-medium">{currentQuestion.description}</p>
              )}
           </div>

           {/* Likert Scale */}
           <div className="flex flex-wrap items-center justify-between gap-4 py-8 border-y border-slate-50">
             {[1, 2, 3, 4, 5].map((score) => (
               <button
                 key={score}
                 onClick={() => updateResponse(currentQuestion.id, score)}
                 className={clsx(
                   "w-20 h-20 rounded-3xl flex flex-col items-center justify-center gap-1 transition-all transform active:scale-90",
                   responses[currentQuestion.id]?.score === score 
                    ? "bg-indigo-600 text-white shadow-2xl scale-110 rotate-3" 
                    : "bg-slate-50 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                 )}
               >
                 <span className="text-2xl font-black">{score}</span>
                 <span className="text-[8px] font-black uppercase tracking-widest">
                   {score === 1 ? 'Yetersiz' : score === 5 ? 'Mükemmel' : ''}
                 </span>
               </button>
             ))}
           </div>

           {/* Comment Area */}
           <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  Düşünceleriniz (İsteğe Bağlı)
                  <span className="text-[8px] lowercase font-medium text-slate-300 tracking-normal">(Minimum 50 karakter önerilir)</span>
                </label>
                {responses[currentQuestion.id]?.comment?.length > 0 && responses[currentQuestion.id]?.comment?.length < 50 && (
                  <span className="text-[9px] font-bold text-red-400 animate-pulse uppercase tracking-tighter">
                    Kalan: {50 - responses[currentQuestion.id].comment.length} karakter
                  </span>
                )}
              </div>
              <textarea 
                value={responses[currentQuestion.id]?.comment || ""}
                onChange={(e) => updateResponse(currentQuestion.id, responses[currentQuestion.id]?.score, e.target.value)}
                placeholder="Örnek durumlar ve gelişim önerileri ekleyerek değerlendirmenizi zenginleştirin..."
                className="w-full p-8 bg-slate-50 rounded-[2.5rem] border-2 border-transparent focus:border-indigo-600 focus:bg-white transition-all outline-none font-medium text-slate-700 min-h-[160px]"
              />
           </div>

           {/* Navigation */}
           <div className="flex items-center justify-between pt-6">
              <button 
                onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                disabled={currentIndex === 0}
                className="flex items-center gap-2 px-8 py-4 text-slate-400 font-black text-xs hover:text-slate-900 disabled:opacity-0 transition-all"
              >
                <ChevronLeft className="w-5 h-5" />
                ÖNCEKİ
              </button>

              {currentIndex < questions.length - 1 ? (
                <button 
                  onClick={() => setCurrentIndex(prev => prev + 1)}
                  className="flex items-center gap-3 px-10 py-5 bg-slate-900 text-white rounded-[2rem] font-black text-sm shadow-xl hover:bg-indigo-600 transition-all active:scale-95"
                >
                  SONRAKİ
                  <ChevronRight className="w-5 h-5" />
                </button>
              ) : (
                <button 
                  onClick={() => handleSave(false)}
                  disabled={isSubmitting || progress < 100}
                  className="flex items-center gap-3 px-10 py-5 bg-emerald-600 text-white rounded-[2rem] font-black text-sm shadow-xl hover:bg-emerald-700 transition-all active:scale-95 disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                  TAMAMLA VE GÖNDER
                </button>
              )}
           </div>
        </div>
      )}

      {/* Instructions */}
      <div className="bg-indigo-50 p-8 rounded-[3rem] border border-indigo-100 flex items-start gap-6">
        <Info className="w-8 h-8 text-indigo-600 shrink-0" />
        <div className="space-y-1">
          <p className="text-sm font-black text-indigo-900 uppercase tracking-tight">Dikkat Edilmesi Gerekenler</p>
          <p className="text-xs text-indigo-600 font-medium leading-relaxed">
            Değerlendirmeleriniz anonim olarak işlenir ve sadece ortalama puanlar olarak gösterilir. Lütfen açık, dürüst ve yapıcı geri bildirimlerde bulunmaya özen gösterin.
          </p>
        </div>
      </div>
    </div>
  );
}
