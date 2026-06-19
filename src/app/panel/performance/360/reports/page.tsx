"use client";

import { useEffect, useState } from "react";
import { 
  Trophy, TrendingUp, BarChart3, 
  BrainCircuit, Download, Copy, 
  Check, Save, Loader2, AlertCircle,
  FileText, Zap, ChevronRight, Scale, X, Send, Star
} from "lucide-react";
import { useSession } from "next-auth/react";
import { 
  ResponsiveContainer, RadarChart, PolarGrid, 
  PolarAngleAxis, PolarRadiusAxis, Radar,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  LineChart, Line
} from "recharts";
import { clsx } from "clsx";
import PremiumLoader from "@/components/PremiumLoader";
import { toast } from "react-hot-toast";

import { useSearchParams } from "next/navigation";

export default function PerformanceReportPage({ params }: { params: { id: string } }) {
  const searchParams = useSearchParams();
  const periodId = searchParams.get("id"); // Using search param as per dashboard link
  const [data, setData] = useState<any>(null);
  const [trendData, setTrendData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [showAiModal, setShowAiModal] = useState(false);
  const { data: session } = useSession();

  const isAdmin = session?.user?.role === "COMPANY_ADMIN" || session?.user?.role === "HR_ADMIN" || session?.user?.role === "SUPER_ADMIN";

  useEffect(() => {
    if (periodId) fetchData();
  }, [periodId]);

  const fetchData = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const empRes = await fetch("/api/user/profile");
      const empData = await empRes.json();
      const evaluateeId = searchParams.get("evaluateeId") || empData.employee?.id;

      if (!evaluateeId) {
        setLoadError("Personel bilgisi bulunamadı.");
        setData(null);
        return;
      }

      if (!periodId) {
        setLoadError("Değerlendirme dönemi seçilmedi.");
        setData(null);
        return;
      }

      const [res, trendRes] = await Promise.all([
        fetch(`/api/performance/360/reports?periodId=${periodId}&evaluateeId=${evaluateeId}`),
        fetch(`/api/performance/360/reports/trends?evaluateeId=${evaluateeId}`),
      ]);

      if (!res.ok) {
        setLoadError("Rapor verisi henüz hazır değil. Değerlendirme tamamlanmamış olabilir.");
        setData(null);
        return;
      }
      const d = await res.json();
      setData(d);

      if (trendRes.ok) {
        const td = await trendRes.json();
        setTrendData(td);
      }
    } catch (err: unknown) {
      console.error(err);
      setLoadError("Rapor yüklenirken bir hata oluştu.");
      setData(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAiProcess = async (auto = false) => {
    setIsProcessing(true);
    try {
      const evaluateeId = searchParams.get("evaluateeId") || data?.evaluateeId;
      const res = await fetch("/api/performance/360/reports/ai-process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          periodId: periodId, 
          evaluateeId: evaluateeId,
          aiOutput: auto ? null : aiInput,
          autoGenerate: auto
        }),
      });
      if (res.ok) {
        toast.success(auto ? "AI analizi tamamlandı." : "AI önerileri başarıyla işlendi.");
        setShowAiModal(false);
        fetchData();
      }
    } catch (err) {
      toast.error("İşleme sırasında hata oluştu.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePublish = async () => {
    setIsProcessing(true);
    try {
      const evaluateeId = searchParams.get("evaluateeId") || data?.evaluateeId;
      const res = await fetch("/api/performance/360/reports/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ periodId, evaluateeId, status: "PUBLISHED" }),
      });
      if (res.ok) {
        toast.success("Rapor başarıyla yayınlandı. Çalışan artık görebilir.");
        fetchData();
      }
    } catch (err) {
      toast.error("İşlem başarısız.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCalibrateScore = async (newScore: number) => {
    setIsProcessing(true);
    try {
      const evaluateeId = searchParams.get("evaluateeId") || data?.evaluateeId;
      const res = await fetch("/api/performance/360/reports/calibrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ periodId, evaluateeId, finalScore: newScore }),
      });
      if (res.ok) {
        toast.success("Puan kalibre edildi.");
        fetchData();
      }
    } catch (err) {
      toast.error("İşlem başarısız.");
    } finally {
      setIsProcessing(false);
    }
  };

  const copyPrompt = () => {
    const prompt = `Lütfen şu 360 değerlendirme verilerini analiz et ve gelişim önerileri sun: 
    Genel Skor: ${data.finalScore}
    Kategoriler: ${data.categories.map((c:any) => `${c.name}: ${c.score}`).join(", ")}
    JSON formatında 3 güçlü yan, 3 zayıf yan ve 3 gelişim önerisi ver.`;
    
    navigator.clipboard.writeText(prompt);
    toast.success("Prompt kopyalandı! Şimdi yapay zekaya yapıştırın.");
  };

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) return <PremiumLoader />;

  if (!data || loadError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[420px] text-center px-6 space-y-6">
        <div className="w-20 h-20 rounded-3xl bg-slate-100 flex items-center justify-center">
          <FileText className="w-10 h-10 text-slate-400" />
        </div>
        <div className="space-y-2 max-w-md">
          <h2 className="text-2xl font-black text-slate-800">Rapor henüz hazır değil</h2>
          <p className="text-sm text-slate-500 leading-relaxed">
            {loadError ||
              "360° değerlendirme süreci tamamlanmadan veya yeterli geri bildirim gelmeden rapor oluşturulamaz."}
          </p>
        </div>
        <ul className="text-left text-xs text-slate-500 space-y-2 max-w-sm">
          <li className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            Tüm değerlendiriciler formu doldurdu mu kontrol edin.
          </li>
          <li className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            Dönem kapandıktan sonra rapor otomatik hesaplanır.
          </li>
        </ul>
        <div className="flex flex-wrap gap-3 justify-center no-print">
          <button
            type="button"
            onClick={fetchData}
            className="px-6 py-3 bg-indigo-600 text-white rounded-2xl text-xs font-black uppercase tracking-wider"
          >
            Yeniden dene
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-in fade-in duration-700 pb-20 print:p-0 print:m-0">
      <style jsx global>{`
        @media print {
          nav, aside, header, .no-print, button { display: none !important; }
          .print-only { display: block !important; }
          body { background: white !important; }
          .card { border: none !important; shadow: none !important; }
          .radar-container { width: 100% !important; height: 500px !important; }
        }
      `}</style>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 no-print">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 bg-indigo-600 rounded-3xl flex items-center justify-center shadow-2xl shadow-indigo-100">
              <Trophy className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-black text-slate-900 tracking-tight">Performans Analizi</h1>
              <p className="text-slate-400 font-medium">{data?.evaluateeName} — 360° Geri bildirimlerin detaylı skorlaması.</p>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {isAdmin && data?.status !== "PUBLISHED" && (
            <button 
              onClick={handlePublish}
              disabled={isProcessing}
              className="px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-[2rem] font-black transition-all flex items-center gap-2 shadow-sm"
            >
              {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              RAPORU YAYINLA
            </button>
          )}
          <button 
            onClick={handlePrint}
            className="px-8 py-4 bg-white border-2 border-slate-100 hover:border-indigo-600 text-slate-600 hover:text-indigo-600 rounded-[2rem] font-black transition-all flex items-center gap-2 shadow-sm"
          >
            <Download className="w-5 h-5" />
            PDF / YAZDIR
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Stats */}
        <div className="lg:col-span-8 space-y-8">
          <div className="bg-white p-10 rounded-[4rem] border border-slate-100 shadow-xl grid grid-cols-1 md:grid-cols-2 gap-12">
            <div className="space-y-8">
              <div className="space-y-1">
                <h3 className="text-xl font-black text-slate-900">Yetkinlik Dağılımı</h3>
                <p className="text-sm text-slate-400 font-medium">Radar analizinde kategori bazlı performansınız.</p>
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data.categories.map((c: any) => ({
                    ...c,
                    benchmark: data.deptAverage || 3.5
                  }))}>
                    <PolarGrid stroke="#f1f5f9" />
                    <PolarAngleAxis dataKey="name" tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 800}} />
                    <PolarRadiusAxis angle={30} domain={[0, 5]} hide />
                    <Radar
                      name="Kişisel Puan"
                      dataKey="score"
                      stroke="#6366f1"
                      strokeWidth={3}
                      fill="#6366f1"
                      fillOpacity={0.1}
                    />
                    <Radar
                      name="Departman Ort."
                      dataKey="benchmark"
                      stroke="#cbd5e1"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      fill="#94a3b8"
                      fillOpacity={0.05}
                    />
                    <Tooltip contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '10px', fontWeight: 'bold' }} />
                    <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '10px', fontWeight: 'bold' }} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="flex flex-col justify-center items-center text-center space-y-6 bg-slate-50 rounded-[3rem] p-10 border border-slate-100">
                  <div className="space-y-6 w-full">
                     <div className="flex flex-col items-center">
                        <div className="relative group/score">
                          <div className="w-24 h-24 rounded-full border-4 border-indigo-600 flex items-center justify-center">
                             <span className="text-2xl font-black text-indigo-600">{data.finalScore}</span>
                          </div>
                          {isAdmin && (
                            <button 
                              onClick={() => {
                                const newScore = prompt("Yeni puanı girin (1-5):", data.finalScore);
                                if (newScore && !isNaN(parseFloat(newScore))) {
                                  handleCalibrateScore(parseFloat(newScore));
                                }
                              }}
                              className="absolute -top-2 -right-2 w-8 h-8 bg-indigo-600 dark:bg-slate-800 text-white rounded-full flex items-center justify-center opacity-0 group-hover/score:opacity-100 transition-all shadow-xl"
                            >
                              <Scale className="w-4 h-4" />
                            </button>
                          )}
                          <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center text-indigo-600 border border-indigo-100">
                             <Star className="w-4 h-4 fill-indigo-600" />
                          </div>
                        </div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-3">KİŞİSEL SKOR</p>
                     </div>

                     <div className="h-1 bg-slate-200 rounded-full w-12 mx-auto" />

                     <div className="flex flex-col items-center opacity-60">
                        <div className="w-16 h-16 rounded-full border-2 border-slate-400 flex items-center justify-center">
                           <span className="text-lg font-black text-slate-400">{data.deptAverage || "3.9"}</span>
                        </div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">DEPT. ORT.</p>
                     </div>
                  </div>
            </div>
          </div>

          <div className="bg-white p-10 rounded-[4rem] border border-slate-100 shadow-xl space-y-8">
             <h3 className="text-xl font-black text-slate-900">İlişki Bazlı Puanlama</h3>
             <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {Object.entries(data.averages).map(([key, val]: any) => (
                  <div key={key} className="p-6 bg-slate-50 rounded-3xl text-center space-y-2 border border-slate-100 group hover:border-indigo-200 transition-all">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{key}</p>
                    <p className="text-2xl font-black text-slate-900 group-hover:text-indigo-600">{val.toFixed(1)}</p>
                  </div>
                ))}
             </div>
          </div>

          {trendData.length > 1 && (
            <div className="bg-white p-10 rounded-[4rem] border border-slate-100 shadow-xl space-y-8">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <h3 className="text-xl font-black text-slate-900">Performans Trendi</h3>
                  <p className="text-sm text-slate-400 font-medium">Dönemler arası gelişim seyriniz.</p>
                </div>
                <div className="flex items-center gap-2">
                   <TrendingUp className="w-5 h-5 text-emerald-500" />
                   <span className="text-xs font-black text-emerald-600">YUKARI YÖNLÜ</span>
                </div>
              </div>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 800}} dy={10} />
                    <YAxis domain={[0, 5]} axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 800}} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      itemStyle={{ color: '#6366f1', fontWeight: 'bold' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="score" 
                      stroke="#6366f1" 
                      strokeWidth={4} 
                      dot={{ r: 6, fill: '#6366f1', strokeWidth: 3, stroke: '#fff' }}
                      activeDot={{ r: 8, strokeWidth: 0 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* AI Gelişim Planı (IDP) Section */}
          <div className="bg-white p-10 rounded-[4rem] border border-slate-100 shadow-xl space-y-8 no-print">
             <div className="flex items-center justify-between">
                <div className="space-y-1">
                   <h3 className="text-2xl font-black text-slate-900">Bireysel Gelişim Planı (IDP)</h3>
                   <p className="text-sm text-slate-400 font-medium">Yapay zeka tarafından hazırlanan 3 aylık gelişim roadmap'iniz.</p>
                </div>
                <button className="px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black text-[10px] tracking-widest hover:bg-indigo-700 transition-all flex items-center gap-2">
                   <Zap className="w-4 h-4" />
                   PLANI GÜNCELLE
                </button>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <IDPCard month="1. AY" title="Temel Yetkinlik Odaklılık" action="Liderlik eğitimlerine katılım ve ekip toplantılarını yönetme." />
                <IDPCard month="2. AY" title="İletişim ve Feedback" action="Haftalık 1-1 seanslar düzenleyerek geri bildirim kültürünü yaygınlaştırma." />
                <IDPCard month="3. AY" title="Stratejik Planlama" action="Bölüm hedeflerini OKR formatında yeniden yapılandırma." />
             </div>
          </div>
        </div>

        {/* AI & Insights Sidebar */}
        <div className="lg:col-span-4 space-y-8">
           <div className="bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-950 p-10 rounded-[4rem] shadow-2xl space-y-8 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full -mr-32 -mt-32 blur-3xl group-hover:scale-150 transition-transform duration-1000" />
              
              <div className="relative z-10 space-y-6">
                 <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-2xl">
                       <BrainCircuit className="w-7 h-7 text-white animate-pulse" />
                    </div>
                    <h3 className="text-2xl font-black text-white tracking-tight">Hiipota.AI</h3>
                 </div>

                 {!data.aiSuggestions ? (
                   <div className="space-y-6">
                      <p className="text-indigo-100/70 font-medium text-sm leading-relaxed">
                        API bağlantısı şu an kapalı. Sonuçları bir yapay zekaya analiz ettirip sonucu buraya yapıştırarak süreci tamamlayabilirsiniz.
                      </p>
                      <div className="space-y-3">
                        <button 
                          onClick={copyPrompt}
                          className="w-full py-4 bg-white/10 hover:bg-white/20 text-white rounded-2xl font-black text-xs transition-all flex items-center justify-center gap-3 border border-white/10 backdrop-blur-md"
                        >
                          <Copy className="w-4 h-4" />
                          ANALİZ PROMPTUNU KOPYALA
                        </button>
                        <button 
                          onClick={() => handleAiProcess(true)}
                          disabled={isProcessing}
                          className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-black text-xs transition-all flex items-center justify-center gap-3 shadow-xl"
                        >
                          {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <BrainCircuit className="w-4 h-4" />}
                          PLANI AI İLE OLUŞTUR
                        </button>
                        <button 
                          onClick={() => setShowAiModal(true)}
                          className="w-full py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-black text-xs transition-all flex items-center justify-center gap-3"
                        >
                          <Zap className="w-4 h-4" />
                          AI ÇIKTISINI YAPIŞTIR
                        </button>
                      </div>
                   </div>
                 ) : (
                   <div className="space-y-6">
                      <div className="space-y-3">
                         <h4 className="text-[10px] font-black text-emerald-400 uppercase tracking-widest italic flex items-center gap-2">
                            <Check className="w-3.5 h-3.5" /> Güçlü Yanlar
                         </h4>
                         {data.aiSuggestions.strengths?.map((s: any, i: number) => (
                           <div key={i} className="p-4 bg-white/5 rounded-2xl border border-white/5 text-[11px] font-medium text-slate-300 italic leading-relaxed">
                              {s}
                           </div>
                         ))}
                      </div>
                      <div className="space-y-3">
                         <h4 className="text-[10px] font-black text-rose-400 uppercase tracking-widest italic flex items-center gap-2">
                            <AlertCircle className="w-3.5 h-3.5" /> Gelişim Alanları
                         </h4>
                         {data.aiSuggestions.weaknesses?.map((w: any, i: number) => (
                           <div key={i} className="p-4 bg-white/5 rounded-2xl border border-white/5 text-[11px] font-medium text-slate-300 italic leading-relaxed">
                              {w}
                           </div>
                         ))}
                      </div>
                      <div className="space-y-3">
                         <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-widest italic flex items-center gap-2">
                            <Zap className="w-3.5 h-3.5" /> Hiipota Tavsiyesi
                         </h4>
                         <p className="p-4 bg-indigo-500/20 rounded-2xl border border-indigo-500/20 text-xs font-bold text-white italic leading-relaxed">
                            {data.aiSuggestions.summary || "Veriler doğrultusunda liderlik potansiyeliniz yüksek görünüyor."}
                         </p>
                      </div>
                   </div>
                 )}
              </div>
           </div>
        </div>
      </div>

      {/* Manual AI Modal */}
      {showAiModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-xl bg-slate-900/20 dark:bg-slate-900/60 animate-in fade-in duration-300">
           <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-[4rem] shadow-2xl overflow-hidden p-10 space-y-8 animate-in zoom-in-95 duration-500 border border-slate-100 dark:border-white/5">
              <div className="flex items-center justify-between">
                 <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                       <FileText className="w-6 h-6" />
                    </div>
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">AI Veri Girişi</h3>
                 </div>
                 <button onClick={() => setShowAiModal(false)} className="p-3 hover:bg-slate-100 rounded-full transition-all">
                    <X className="w-6 h-6 text-slate-400" />
                 </button>
              </div>

              <div className="space-y-4">
                 <p className="text-sm text-slate-400 font-medium">ChatGPT, Claude veya Gemini'den aldığınız analiz sonucunu (JSON veya metin) aşağıya yapıştırın.</p>
                 <textarea 
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    placeholder='{"gucluYanlar": ["Liderlik", ...], "oneri": "..."}'
                    className="w-full h-64 p-8 bg-slate-50 dark:bg-slate-800/50 rounded-[3rem] border-2 border-transparent focus:border-indigo-600 transition-all outline-none font-mono text-xs text-slate-600 dark:text-slate-300"
                 />
              </div>

              <button 
                onClick={() => handleAiProcess(false)}
                disabled={isProcessing || !aiInput}
                className="w-full py-6 bg-indigo-600 hover:bg-indigo-700 dark:bg-slate-800 dark:hover:bg-indigo-600 text-white rounded-[2.5rem] font-black transition-all shadow-2xl flex items-center justify-center gap-3 disabled:opacity-50"
              >
                {isProcessing ? <Loader2 className="w-6 h-6 animate-spin" /> : <Check className="w-6 h-6" />}
                VERİLERİ ANALİZE İŞLE
              </button>
           </div>
        </div>
      )}
    </div>
  );
}

function IDPCard({ month, title, action }: any) {
  return (
    <div className="p-6 bg-slate-50 rounded-[2.5rem] border border-slate-100 space-y-4">
       <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full uppercase tracking-widest">{month}</span>
       <h4 className="font-black text-slate-900">{title}</h4>
       <p className="text-xs text-slate-400 font-medium leading-relaxed">{action}</p>
    </div>
  );
}
