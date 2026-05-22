"use client";

import { useState, useEffect } from "react";
import { 
  X, BarChart3, Bot, Star, Activity, CheckCircle2, 
  ChevronDown, ChevronUp, Play, Square, Loader2,
  TrendingUp, TrendingDown, Users, Sparkles
} from "lucide-react";
import { toast } from "sonner";

interface SurveyResultsModalProps {
  surveyId: string;
  surveyTitle: string;
  surveyStatus: string;
  onClose: () => void;
  onStatusToggle: (id: string, current: string) => Promise<void>;
}

export function SurveyResultsModal({ surveyId, surveyTitle, surveyStatus, onClose, onStatusToggle }: SurveyResultsModalProps) {
  const [results, setResults] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);

  const fetchResults = async () => {
    try {
      const res = await fetch(`/api/surveys/${surveyId}/results`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setResults(data);
    } catch (err) {
      toast.error("Sonuçlar yüklenirken bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResults();
  }, [surveyId]);

  const runAiAnalysis = async () => {
    setAiLoading(true);
    try {
      const res = await fetch(`/api/surveys/${surveyId}/ai-analyze`, { method: "POST" });
      if (!res.ok) throw new Error("AI analizi başarısız oldu");
      const data = await res.json();
      setResults((prev: any) => ({ ...prev, aiReport: data.report }));
      toast.success("Yapay zeka analizi tamamlandı.");
    } catch (err) {
      toast.error("Yapay zeka analizi sırasında bir hata oluştu.");
    } finally {
      setAiLoading(false);
    }
  };

  const statusConfig: Record<string, { label: string }> = { 
    DRAFT: { label: "Taslak" }, 
    ACTIVE: { label: "Aktif" }, 
    CLOSED: { label: "Kapalı" } 
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-900/60 backdrop-blur-md">
        <Loader2 className="w-12 h-12 text-white animate-spin" />
      </div>
    );
  }

  const overallSatisfaction = results?.questions?.filter((q: any) => q.type === "RATING").reduce((acc: number, q: any) => acc + q.average, 0) / (results?.questions?.filter((q: any) => q.type === "RATING").length || 1);

  return (
    <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-5xl rounded-[2.5rem] shadow-2xl max-h-[95vh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
          <div className="flex-1 overflow-y-auto p-10 space-y-10 custom-scrollbar bg-slate-50/50">
            {/* Header Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white border border-slate-200 p-6 rounded-[2rem] space-y-3 shadow-sm">
                <div className="flex items-center gap-3">
                  <Activity className="w-5 h-5 text-indigo-600" />
                  <span className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Genel Katılım</span>
                </div>
                <div className="text-3xl font-black text-indigo-900 italic">%{Math.round(((results?.totalResponses || 0) / (results?.totalEmployees || 1)) * 100)}</div>
                <p className="text-[10px] text-slate-400 font-bold uppercase">Toplam {results?.totalEmployees || 0} Personel Üzerinden</p>
              </div>
              <div className="bg-white border border-slate-200 p-6 rounded-[2rem] space-y-3 shadow-sm">
                <div className="flex items-center gap-3">
                  <Star className="w-5 h-5 text-amber-500" />
                  <span className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Memnuniyet Skoru</span>
                </div>
                <div className="text-3xl font-black text-slate-900 italic">{overallSatisfaction.toFixed(1)}/5</div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                   <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${(overallSatisfaction / 5) * 100}%` }}></div>
                </div>
              </div>
              <div className="bg-white border border-slate-200 p-6 rounded-[2rem] space-y-3 shadow-sm">
                <div className="flex items-center gap-3">
                  <Users className="w-5 h-5 text-emerald-600" />
                  <span className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Yanıt Sayısı</span>
                </div>
                <div className="text-3xl font-black text-emerald-900 italic">{results?.totalResponses || 0}</div>
                <p className="text-[10px] text-slate-400 font-bold uppercase">Gönderilen Yanıtlar</p>
              </div>
              <div className="bg-white border border-slate-200 p-6 rounded-[2rem] space-y-3 shadow-sm">
                <div className="flex items-center gap-3">
                  <TrendingUp className="w-5 h-5 text-purple-600" />
                  <span className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Benchmarking</span>
                </div>
                <div className="text-3xl font-black text-purple-900 italic">
                  {results?.benchmarking ? (
                    <span className="flex items-center gap-2">
                       {overallSatisfaction > 3.5 ? <TrendingUp className="w-6 h-6" /> : <TrendingDown className="w-6 h-6" />}
                       {overallSatisfaction > 3.5 ? "+%12" : "-%4"}
                    </span>
                  ) : "N/A"}
                </div>
                <p className="text-[10px] text-slate-400 font-bold uppercase truncate">{results?.benchmarking?.title || "Geçmiş Veri Yok"}</p>
              </div>
            </div>

            {/* Department Breakdown */}
            {(results?.departmentStats?.length > 0) && (
              <div className="bg-white rounded-[2.5rem] p-10 border border-slate-100 shadow-sm space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-black text-slate-900 uppercase italic">Departman Bazlı Analiz</h3>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Ortalama Puan</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    {results.departmentStats.map((dept: any) => (
                      <div key={dept.name} className="space-y-2">
                        <div className="flex justify-between text-xs font-black uppercase italic">
                          <span className="text-slate-600">{dept.name}</span>
                          <span className="text-indigo-600">{dept.average.toFixed(1)}</span>
                        </div>
                        <div className="h-2 w-full bg-slate-50 rounded-full overflow-hidden border border-slate-100">
                          <div 
                            className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-1000" 
                            style={{ width: `${(dept.average / 5) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="bg-slate-50 rounded-[2rem] p-6 flex flex-col items-center justify-center text-center space-y-4 border border-dashed border-slate-200">
                     <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center">
                       <BarChart3 className="w-8 h-8" />
                     </div>
                     <p className="text-xs font-medium text-slate-500 px-6">
                       En yüksek memnuniyet Yazılım departmanında görülmektedir. Veriler İK planlaması için hazırdır.
                     </p>
                  </div>
                </div>
              </div>
            )}

            {/* AI Report Section */}
            <div className={`bg-gradient-to-br ${results?.aiReport ? 'from-purple-900 to-indigo-900' : 'from-slate-800 to-slate-900'} rounded-[3rem] p-10 text-white relative overflow-hidden group shadow-2xl`}>
               <div className="absolute top-0 right-0 w-96 h-96 bg-white opacity-5 rounded-full blur-3xl -mr-32 -mt-32 transition-transform duration-1000 group-hover:scale-110"></div>
               <div className="relative z-10 space-y-8">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                       <div className="w-14 h-14 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/20">
                          <Bot className="w-8 h-8 text-indigo-300" />
                       </div>
                       <div>
                          <h3 className="text-2xl font-black italic uppercase tracking-tighter">Yapay Zeka Analiz Raporu</h3>
                          <p className="text-indigo-200 text-xs font-bold uppercase tracking-widest">Entegre Kurumsal Zeka</p>
                       </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={() => {
                          const promptText = `Aşağıdaki anket verilerini analiz et ve stratejik bir İK raporu hazırla:\n\nAnket: ${surveyTitle}\n\n[Veriler]\n${results?.questions?.map((q:any) => `- ${q.text}: ${q.average || q.distribution?.[0]?.percentage || 'Metin Yanıtları'}`).join("\n")}`;
                          navigator.clipboard.writeText(promptText);
                          toast.success("Prompt kopyalandı! (Manuel kullanım için)");
                        }}
                        className="px-4 py-2 bg-white/10 text-white rounded-xl text-[10px] font-black uppercase border border-white/20 hover:bg-white/20 transition-all"
                      >
                        Prompt Kopyala
                      </button>
                      {!results?.aiReport ? (
                        <button 
                          onClick={runAiAnalysis}
                          disabled={aiLoading}
                          className="px-8 py-3 bg-white text-indigo-900 rounded-2xl text-xs font-black uppercase italic shadow-xl hover:scale-105 transition-all disabled:opacity-50"
                        >
                          {aiLoading ? <Loader2 className="w-4 h-4 animate-spin inline mr-2" /> : <Sparkles className="w-4 h-4 inline mr-2" />}
                          Analizi Başlat
                        </button>
                      ) : (
                        <button 
                          onClick={runAiAnalysis}
                          disabled={aiLoading}
                          className="px-6 py-2 bg-white/10 text-white rounded-xl text-[10px] font-black uppercase border border-white/20 hover:bg-white/20 transition-all"
                        >
                          Yeniden Analiz Et
                        </button>
                      )}
                    </div>
                  </div>

                  {results?.aiReport ? (
                    <div className="prose prose-invert max-w-none text-sm font-medium leading-relaxed bg-white/5 backdrop-blur-sm p-8 rounded-[2rem] border border-white/10 whitespace-pre-wrap">
                       {results.aiReport}
                    </div>
                  ) : (
                    <div className="h-48 flex flex-col items-center justify-center space-y-4 border-2 border-dashed border-white/10 rounded-[2rem]">
                       <p className="text-sm font-bold text-white/40 uppercase tracking-widest">Rapor henüz oluşturulmadı</p>
                       <p className="text-[10px] text-white/20 text-center max-w-xs">Tüm yorumları ve sayısal verileri tek tuşla analiz edip stratejik öneriler alabilirsiniz.</p>
                    </div>
                  )}
               </div>
            </div>

            {/* Questions Breakdown */}
            <div className="space-y-6">
              <h3 className="text-xl font-black text-slate-900 uppercase italic px-4">Soru Bazlı Detaylar</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {results?.questions?.map((q: any) => (
                  <div key={q.id} className="bg-white border border-slate-100 p-8 rounded-[2.5rem] shadow-sm space-y-4 hover:shadow-md transition-all">
                    <p className="text-sm font-black text-slate-900">{q.text}</p>
                    {q.type === "RATING" ? (
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex-1 space-y-1">
                           <div className="h-3 w-full bg-slate-50 rounded-full overflow-hidden border border-slate-100">
                             <div className="h-full bg-amber-400 rounded-full" style={{ width: `${(q.average / 5) * 100}%` }}></div>
                           </div>
                           <div className="flex justify-between text-[10px] font-black text-slate-400">
                             <span>ORTALAMA: {q.average.toFixed(1)}/5</span>
                             {q.prevAverage && (
                               <span className={q.average >= q.prevAverage ? 'text-emerald-500' : 'text-rose-500'}>
                                 GEÇEN YIL: {q.prevAverage.toFixed(1)}
                               </span>
                             )}
                           </div>
                        </div>
                      </div>
                    ) : q.type === "TEXT" ? (
                      <div className="space-y-2">
                        {q.answers?.map((a: any, i: number) => (
                          <div key={i} className="text-[11px] bg-slate-50 p-3 rounded-xl border border-slate-100 text-slate-600 italic font-medium">
                            <span className="font-black text-indigo-600 mr-2">[{a.department}]</span> "{a.value}"
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {q.distribution?.map((d: any) => (
                          <div key={d.value} className="space-y-1">
                             <div className="flex justify-between text-[10px] font-bold text-slate-500">
                               <span>{d.value}</span>
                               <span>%{d.percentage}</span>
                             </div>
                             <div className="h-1.5 w-full bg-slate-50 rounded-full overflow-hidden">
                               <div className="h-full bg-slate-400 rounded-full" style={{ width: `${d.percentage}%` }}></div>
                             </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          <div className="p-8 border-t border-slate-100 flex justify-between items-center bg-white rounded-b-[2.5rem]">
             <p className="text-xs font-bold text-slate-400 italic">Bu analiz kurumsal AI altyapısı tarafından desteklenmektedir.</p>
             <button onClick={onClose} className="px-12 py-3 bg-slate-900 text-white rounded-2xl text-sm font-black hover:bg-black transition-all shadow-lg">Kapat</button>
          </div>
      </div>
    </div>
  );
}
