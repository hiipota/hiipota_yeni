"use client";

import { useEffect, useState } from "react";
import { 
  ShieldCheck, Send, Star, 
  MessageSquare, User, Building2,
  CheckCircle2, Loader2, ExternalLink
} from "lucide-react";
import { toast } from "react-hot-toast";
import PremiumLoader from "@/components/PremiumLoader";

export default function ExternalReviewPortal({ params }: { params: { token: string } }) {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [responses, setResponses] = useState<any>({});

  useEffect(() => {
    fetchData();
  }, [params.token]);

  const fetchData = async () => {
    try {
      const res = await fetch(`/api/performance/360/external?token=${params.token}`);
      if (!res.ok) throw new Error("Geçersiz veya süresi dolmuş bağlantı.");
      const d = await res.json();
      setData(d);
      
      // Initialize responses
      const initial: any = {};
      d.questions.forEach((q: any) => {
        initial[q.id] = { score: 0, comment: "" };
      });
      setResponses(initial);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    // Validation
    const unanswered = Object.values(responses).some((r: any) => r.score === 0);
    if (unanswered) {
      toast.error("Lütfen tüm soruları puanlayın.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/performance/360/external`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: params.token,
          responses
        })
      });

      if (!res.ok) throw new Error("Gönderim sırasında bir hata oluştu.");
      setIsCompleted(true);
      toast.success("Değerlendirmeniz başarıyla iletildi.");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) return <PremiumLoader />;

  if (isCompleted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-[3rem] shadow-2xl p-12 text-center space-y-6">
          <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10 text-emerald-600" />
          </div>
          <h1 className="text-2xl font-black text-slate-900">Teşekkür Ederiz!</h1>
          <p className="text-slate-500 font-medium leading-relaxed">
            Geri bildiriminiz başarıyla kaydedildi. Sağladığınız değerli katkılar profesyonel gelişim sürecimiz için büyük önem taşımaktadır.
          </p>
          <div className="pt-6">
            <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">HİİPOTA GÜVENLİ DEĞERLENDİRME SİSTEMİ</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-12">
      <div className="max-w-4xl mx-auto space-y-10">
        {/* Header */}
        <div className="bg-slate-900 rounded-[3rem] p-10 text-white shadow-2xl relative overflow-hidden">
           <div className="relative z-10 space-y-4">
              <div className="flex items-center gap-3 bg-white/10 w-fit px-4 py-2 rounded-full border border-white/10">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span className="text-[10px] font-black tracking-widest uppercase">Güvenli Dış Değerlendirme</span>
              </div>
              <h1 className="text-4xl font-black tracking-tight">
                {data.evaluateeName} için Geri Bildirim
              </h1>
              <div className="flex flex-wrap gap-6 text-slate-400 text-sm font-medium">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  <span>{data.evaluatorName} ({data.relationship})</span>
                </div>
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4" />
                  <span>{data.companyName}</span>
                </div>
              </div>
           </div>
           <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 blur-[100px] -mr-32 -mt-32 rounded-full" />
        </div>

        {/* Form */}
        <div className="space-y-6">
          {data.questions.map((q: any) => (
            <div key={q.id} className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-6 transition-all hover:shadow-md">
              <div className="space-y-2">
                <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">{q.category}</span>
                <h3 className="text-lg font-black text-slate-800 leading-tight">{q.question}</h3>
                {q.description && <p className="text-sm text-slate-400 font-medium">{q.description}</p>}
              </div>

              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    onClick={() => setResponses({ ...responses, [q.id]: { ...responses[q.id], score: num } })}
                    className={`w-12 h-12 rounded-2xl font-black text-sm transition-all flex items-center justify-center border-2 ${
                      responses[q.id]?.score === num
                        ? "bg-indigo-600 border-indigo-600 text-white scale-110 shadow-lg"
                        : "bg-slate-50 border-slate-100 text-slate-400 hover:border-indigo-200"
                    }`}
                  >
                    {num}
                  </button>
                ))}
                <span className="ml-4 text-[10px] font-black text-slate-300 uppercase tracking-widest">
                  {responses[q.id]?.score === 1 && "Çok Yetersiz"}
                  {responses[q.id]?.score === 5 && "Mükemmel"}
                </span>
              </div>

              <textarea
                placeholder="Ek yorumlarınız (isteğe bağlı)..."
                value={responses[q.id]?.comment || ""}
                onChange={(e) => setResponses({ ...responses, [q.id]: { ...responses[q.id], comment: e.target.value } })}
                className="w-full bg-slate-50 rounded-2xl p-4 text-sm font-medium border-2 border-transparent focus:border-indigo-600 focus:bg-white transition-all outline-none"
                rows={3}
              />
            </div>
          ))}
        </div>

        {/* Submit */}
        <div className="bg-white p-8 rounded-[3rem] shadow-xl border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-6">
           <div className="flex items-start gap-4">
              <div className="p-3 bg-amber-50 rounded-2xl">
                <MessageSquare className="w-6 h-6 text-amber-500" />
              </div>
              <div className="space-y-1">
                 <p className="text-sm font-black text-slate-900">Geri Bildirim Politikası</p>
                 <p className="text-xs text-slate-400 font-medium leading-relaxed">
                   Değerlendirmeniz anonim olarak işlenecek ve gelişim planlarımızda temel veri olarak kullanılacaktır.
                 </p>
              </div>
           </div>
           
           <button
             onClick={handleSubmit}
             disabled={isSubmitting}
             className="w-full md:w-auto px-12 py-5 bg-slate-900 hover:bg-indigo-600 text-white rounded-[2rem] font-black transition-all shadow-2xl flex items-center justify-center gap-3 disabled:opacity-50"
           >
             {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
             DEĞERLENDİRMEYİ GÖNDER
           </button>
        </div>

        {/* Footer */}
        <div className="text-center py-10 space-y-4">
           <div className="flex items-center justify-center gap-4 text-[10px] font-black text-slate-300 uppercase tracking-widest">
             <span>GÜVENLİ ŞİFRELEME</span>
             <div className="w-1 h-1 rounded-full bg-slate-200" />
             <span>SÜRELİ BAĞLANTI</span>
             <div className="w-1 h-1 rounded-full bg-slate-200" />
             <span>KVKK UYUMLU</span>
           </div>
           <p className="text-[10px] font-medium text-slate-400">© 2026 Hiipota Performance. Tüm hakları saklıdır.</p>
        </div>
      </div>
    </div>
  );
}
