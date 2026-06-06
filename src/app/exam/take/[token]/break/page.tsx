"use client";

import { useEffect, useState, use } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Clock, ShieldAlert, Loader2, ArrowRight, CheckCircle2 } from "lucide-react";
import { Toaster, toast } from "react-hot-toast";

export default function ExamBreakPage(props: { params: Promise<{ token: string }> }) {
  const params = use(props.params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = params.token;
  const otpId = searchParams.get("otpId");
  const resultId = searchParams.get("resultId");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [timeLeft, setTimeLeft] = useState(300);

  const handleSkipBreak = async () => {
    setLoading(true);
    try {
      const queryParam = otpId ? `otpId=${otpId}` : `resultId=${resultId}`;
      const res = await fetch(`/api/exams/kiosk/verify?${queryParam}&skipBreak=true`);
      const json = await res.json();
      if (json.success && json.nextResultId) {
        toast.success("Dinlenme süresi atlandı! Sıradaki sınava yönlendiriliyorsunuz...");
        router.push(`/exam/take/${token}?resultId=${json.nextResultId}`);
      } else {
        toast.error("Dinlenme süresi atlanamadı.");
        setLoading(false);
      }
    } catch (err) {
      toast.error("Bir hata oluştu.");
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!otpId && !resultId) {
      setError("Parametreler eksik. Sınav akışı doğrulanamıyor.");
      setLoading(false);
      return;
    }

    const queryParam = otpId ? `otpId=${otpId}` : `resultId=${resultId}`;

    fetch(`/api/exams/kiosk/verify?${queryParam}`)
      .then(res => res.json())
      .then(json => {
        if (json.error) {
          setError(json.error);
        } else {
          setData(json);
          setTimeLeft(json.remainingSeconds);
        }
        setLoading(false);
      })
      .catch(() => {
        setError("Oturum doğrulanamadı.");
        setLoading(false);
      });

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/exams/kiosk/verify?${queryParam}`);
        const json = await res.json();
        
        if (json.success) {
          setData(json);
          setTimeLeft(json.remainingSeconds);
          
          if (json.remainingSeconds <= 0 && json.nextResultId) {
            clearInterval(interval);
            toast.success("Dinlenme süresi bitti! Sıradaki sınava yönlendiriliyorsunuz...");
            setTimeout(() => {
              router.push(`/exam/take/${token}?resultId=${json.nextResultId}`);
            }, 1500);
          }
        }
      } catch (e) {
        console.error("Polling break status failed:", e);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [otpId, resultId, token, router]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white">
        <Loader2 className="w-12 h-12 text-indigo-500 animate-spin mb-4" />
        <p className="text-sm font-semibold tracking-wider text-slate-400">Dinlenme Oturumu Yükleniyor...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-white font-sans">
        <div className="max-w-md w-full bg-slate-900 border border-red-500/20 rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-red-500" />
          <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-red-500/20">
            <ShieldAlert className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-2xl font-black mb-4 tracking-tight">Hata Oluştu</h2>
          <p className="text-slate-400 text-sm leading-relaxed mb-6">{error}</p>
          <button 
            onClick={() => router.push("/exam/kiosk")}
            className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition-all"
          >
            Kioska Geri Dön
          </button>
        </div>
      </div>
    );
  }

  const progressPercent = data ? (data.completedExams / data.totalExams) * 100 : 0;

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 font-sans relative overflow-hidden select-none">
      <Toaster position="top-right" />

      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-indigo-500/10 blur-[120px]" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full bg-emerald-500/10 blur-[120px]" />

      <div className="max-w-xl w-full bg-slate-900/60 backdrop-blur-xl border border-white/5 rounded-3xl p-10 shadow-2xl relative z-10 text-center">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 to-emerald-500" />

        <div className="w-16 h-16 bg-indigo-500/10 rounded-2xl flex items-center justify-center border border-indigo-500/20 mx-auto mb-6">
          <Clock className="w-8 h-8 text-indigo-400 animate-pulse" />
        </div>
        <h1 className="text-3xl font-black tracking-tight text-white mb-2">Dinlenme Süresi</h1>
        <p className="text-slate-400 text-sm max-w-sm mx-auto mb-8">
          Sınavı başarıyla tamamladınız. Zihninizi dinlendirmek için 5 dakikalık süreniz başladı. Lütfen bu sayfayı kapatmayın.
        </p>

        <div className="bg-slate-950/80 border border-white/5 rounded-2xl py-8 px-6 mb-8 max-w-xs mx-auto">
          <span className="font-mono text-5xl font-black tracking-widest text-indigo-400">{formatTime(timeLeft)}</span>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-2">Kalan Dinlenme Süresi</p>
        </div>

        {data && (
          <div className="space-y-3 mb-8 text-left">
            <div className="flex justify-between items-center text-xs font-bold uppercase tracking-wider text-slate-400">
              <span>Sınav Serisi İlerlemesi</span>
              <span className="text-indigo-400">{data.completedExams} / {data.totalExams} Tamamlandı</span>
            </div>
            <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-white/5">
              <div 
                className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        <button
          disabled={timeLeft > 0 || !data?.nextResultId}
          onClick={() => router.push(`/exam/take/${token}?resultId=${data?.nextResultId}`)}
          className={`w-full py-4 rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-2 ${
            timeLeft <= 0 && data?.nextResultId
              ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/10"
              : "bg-slate-800 text-slate-500 cursor-not-allowed"
          }`}
        >
          <span>Sıradaki Sınava Başla</span>
          <ArrowRight className="w-5 h-5" />
        </button>

        {timeLeft > 0 && data?.nextResultId && (
          <button
            onClick={handleSkipBreak}
            className="w-full mt-3 py-3.5 bg-slate-900 border border-white/10 hover:bg-slate-800 text-indigo-400 hover:text-indigo-300 font-bold rounded-xl transition-all duration-300 flex items-center justify-center gap-2 shadow-lg cursor-pointer"
          >
            <span>Dinlenme Süresini Kullanmak İstemiyorum</span>
            <CheckCircle2 className="w-4 h-4 text-indigo-400" />
          </button>
        )}

        <div className="text-[10px] text-slate-600 mt-6 flex items-center justify-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          <span>Önceki sınav cevaplarınız güvenle kaydedildi.</span>
        </div>
      </div>
    </div>
  );
}
