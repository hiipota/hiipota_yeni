"use client";

import { useState, useEffect } from "react";
import { 
  BrainCircuit, Copy, Check, Save, Info, Sparkles, 
  MessageSquareQuote, ChevronDown, Printer, Zap,
  ArrowRight, ShieldCheck, FileText, Cpu, Network,
  AlertTriangle, X, TrendingUp, BarChart, FileSpreadsheet
} from "lucide-react";
import { clsx } from "clsx";
import { toast } from "react-hot-toast";

interface AiAnalysisIntegrationProps {
  anketId?: number;
  results?: any[];
  totalParticipants?: number;
  comments?: string[];
  existingAnalysis?: string;
  surveys?: { id: number; adi: string; durum: string }[];
}

export default function AiAnalysisIntegration({ 
  anketId: initialAnketId, 
  results: initialResults, 
  totalParticipants: initialTotalParticipants,
  comments: initialComments,
  existingAnalysis: initialExistingAnalysis,
  surveys = []
}: AiAnalysisIntegrationProps) {
  const [selectedAnketId, setSelectedAnketId] = useState<number | undefined>(initialAnketId);
  const [currentResults, setCurrentResults] = useState<any[]>(initialResults || []);
  const [currentComments, setCurrentComments] = useState<string[]>(initialComments || []);
  const [currentTotalParticipants, setCurrentTotalParticipants] = useState<number>(initialTotalParticipants || 0);
  const [pastedContent, setPastedContent] = useState(initialExistingAnalysis || "");
  
  const [isCopied, setIsCopied] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPromptModal, setShowPromptModal] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  
  const selectedSurvey = surveys.find(s => s.id === selectedAnketId);
  const isSurveyCompleted = selectedSurvey?.durum === 'bitti';

  const handlePrint = () => {
    window.print();
  };

  useEffect(() => {
    if (selectedAnketId && surveys.length > 0 && selectedAnketId !== initialAnketId) {
      fetchData(selectedAnketId);
    }
  }, [selectedAnketId]);

  const fetchData = async (id: number) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/cma/anket-skorlar/${id}`);
      const data = await res.json();
      setCurrentResults(data.results || []);
      setCurrentComments(data.comments || []);
      setCurrentTotalParticipants(data.totalParticipants || 0);
      setPastedContent(data.existingAnalysis || "");
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const promptText = `
Sen profesyonel bir İnsan Kaynakları ve Kurumsal Strateji danışmanısın. Aşağıda bir "Çalışan Memnuniyeti Anketi (ÇMA)" sonuçlarını ve çalışanların ÖZEL YORUMLARINI paylaşıyorum.

ANKET BİLGİLERİ:
- Anket Adı: ${selectedSurvey?.adi || "Seçili Anket"}
- Toplam Katılımcı: ${currentTotalParticipants}
- Konu Bazlı Ortalama Skorlar (5 üzerinden):
${currentResults.map(r => `  * ${r.konu_adi}: ${Number(r.ortalama).toFixed(1)}`).join("\n")}

ÇALIŞAN YORUMLARI (Açık Uçlu Yanıtlar):
${currentComments.length > 0 ? currentComments.map(c => `  - "${c}"`).join("\n") : "  (Bu anket için yazılı yorum girişi yapılmamış.)"}

ANALİZ BEKLENTİLERİ (ZORUNLU):
1. Sayısal skorlar ile çalışan yorumları arasındaki korelasyonu analiz et. (Rakamlar ne diyor, yorumlar bu rakamların arkasındaki hangi 'duyguyu' yansıtıyor?)
2. Çalışan yorumlarından öne çıkan "Kritik Anahtar Kelimeleri" ve "Duygu Analizini" belirt.
3. En güçlü 3 alan ve en zayıf 3 alanı yorumlarla destekleyerek açıkla.
4. Yönetim için "Satır Arası" mesajları çıkar. Çalışanların doğrudan söyleyemediği ama yorumlarında hissettirdiği gizli riskler neler?
5. Somut aksiyon önerileri sun.

LÜTFEN SONUCU ÇOK DÜZENLİ BİR MARKDOWN FORMATINDA DÖN.
  `.trim();

  const handleCopy = () => {
    navigator.clipboard.writeText(promptText);
    setIsCopied(true);
    toast.success("Prompt başarıyla kopyalandı.");
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleSave = async () => {
    if (!selectedAnketId || !pastedContent) return;
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      const res = await fetch("/api/cma/ai-save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ anketId: selectedAnketId, analysis: pastedContent })
      });
      if (res.ok) {
        setSaveSuccess(true);
        toast.success("Stratejik analiz başarıyla kaydedildi.");
        setTimeout(() => setSaveSuccess(false), 4000);
      } else {
        toast.error("Kayıt sırasında bir hata oluştu.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Bağlantı hatası.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-12 pb-20">
      {/* AI COMMAND CENTER */}
      <div className="relative group">
        <div className="absolute inset-0 bg-indigo-600/10 rounded-[4rem] blur-[80px] -z-10 transition-all duration-1000"></div>
        <div className="bg-slate-950 p-12 rounded-[4rem] border border-white/5 shadow-2xl relative overflow-hidden">
          <div className="absolute inset-0 opacity-10 pointer-events-none overflow-hidden">
             <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,rgba(79,70,229,0.2)_0%,transparent_70%)]"></div>
          </div>
          
          <div className="relative z-10 space-y-10">
             <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-8 pb-10 border-b border-white/5">
                <div className="flex items-center gap-6">
                   <div className="w-20 h-20 rounded-[2rem] bg-indigo-600 flex items-center justify-center shadow-[0_0_30px_rgba(79,70,229,0.5)]">
                      <BrainCircuit className="w-12 h-12 text-white" />
                   </div>
                   <div>
                      <div className="flex items-center gap-3 mb-1">
                         <span className="text-[10px] font-black uppercase tracking-[0.4em] italic text-indigo-400">Strategic Intelligence</span>
                         <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                      </div>
                      <h4 className="text-3xl font-black italic uppercase tracking-tighter text-white">AI <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-400">Strategic</span> Analiz Merkezi</h4>
                   </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                   {surveys.length > 0 && (
                     <div className="relative">
                        <select 
                          value={selectedAnketId || ""}
                          onChange={(e) => setSelectedAnketId(e.target.value ? parseInt(e.target.value) : undefined)}
                          className="appearance-none bg-white/5 border border-white/10 rounded-2xl px-6 py-4 pr-12 text-[10px] font-black uppercase italic tracking-widest text-slate-300 outline-none focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500/50 transition-all cursor-pointer min-w-[240px]"
                        >
                          <option value="" className="bg-slate-900">ANKET SEÇİNİZ</option>
                          {surveys.map(s => (
                            <option key={s.id} value={s.id} className="bg-slate-900">{s.adi}</option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-400 pointer-events-none" />
                     </div>
                   )}

                   {pastedContent && (
                     <button 
                       onClick={handlePrint}
                       className="group/print px-8 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl text-[10px] font-black uppercase italic tracking-widest border border-white/10 transition-all flex items-center gap-3"
                     >
                        <Printer className="w-5 h-5 text-indigo-400 group-hover/print:scale-110 transition-transform" /> RAPORU YAZDIR
                     </button>
                   )}
                </div>
             </div>

             {selectedAnketId ? (
                <div className={clsx("grid grid-cols-1 lg:grid-cols-5 gap-12 transition-all duration-700", isLoading && "opacity-30 blur-sm")}>
                   <div className="lg:col-span-2 space-y-8">
                      {/* Visual Statistics Preview */}
                      <div className="p-8 bg-white/5 rounded-[3rem] border border-white/5 space-y-6">
                        <div className="flex items-center gap-3 text-white border-b border-white/5 pb-4">
                           <TrendingUp className="w-5 h-5 text-indigo-400" />
                           <span className="text-[10px] font-black uppercase italic tracking-widest">Sayısal Veri Panoraması</span>
                        </div>
                        <div className="space-y-4">
                           {currentResults.map((r, i) => (
                             <div key={i} className="space-y-2">
                               <div className="flex justify-between items-center text-[9px] font-black uppercase italic text-slate-400">
                                  <span>{r.konu_adi}</span>
                                  <span className="text-indigo-400">{Number(r.ortalama).toFixed(1)}</span>
                               </div>
                               <div className="h-2 bg-white/5 rounded-full overflow-hidden p-0.5">
                                  <div 
                                    className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full transition-all duration-1000"
                                    style={{ width: `${(r.ortalama / 5) * 100}%` }}
                                  ></div>
                               </div>
                             </div>
                           ))}
                        </div>
                      </div>

                      {isSurveyCompleted ? (
                        <div className="p-8 bg-indigo-600/10 border border-indigo-500/20 rounded-[3rem] space-y-6">
                           <div className="flex items-center gap-3 text-white">
                              <Sparkles className="w-6 h-6 text-indigo-400 animate-pulse" />
                              <p className="text-sm font-black italic uppercase tracking-tighter">Analiz Komutu Hazır</p>
                           </div>
                           <p className="text-[11px] text-slate-400 italic leading-relaxed">
                              Veriler toplandı ve optimize edildi. Prompt'u kopyalayarak AI modeline iletebilirsiniz.
                           </p>
                           <button 
                             onClick={() => setShowPromptModal(true)}
                             className="w-full py-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-[10px] font-black uppercase italic tracking-[0.2em] transition-all shadow-[0_15px_30px_-5px_rgba(79,70,229,0.4)] flex items-center justify-center gap-3 group"
                           >
                              <MessageSquareQuote className="w-5 h-5 group-hover:scale-110 transition-transform" /> KOMUTU KOPYALA
                           </button>
                        </div>
                      ) : (
                        <div className="p-8 bg-rose-500/10 border border-rose-500/20 rounded-[3rem] space-y-4">
                           <AlertTriangle className="w-8 h-8 text-rose-500" />
                           <p className="text-[11px] font-bold text-rose-200 italic leading-relaxed">
                              Bu anket henüz tamamlanmadığı için AI analizi başlatılamaz. Lütfen önce anketi "BİTTİ" durumuna getirin.
                           </p>
                        </div>
                      )}
                   </div>

                   <div className="lg:col-span-3 space-y-8">
                      <div className="relative group/text">
                         <textarea 
                           value={pastedContent}
                           onChange={(e) => setPastedContent(e.target.value)}
                           placeholder="AI'dan aldığınız analiz raporunu buraya yapıştırın. İstediğiniz değişiklikleri yapabilirsiniz..."
                           className="w-full h-[32rem] bg-white/5 border border-white/10 rounded-[3rem] p-10 text-sm font-medium text-slate-200 placeholder:text-slate-700 focus:outline-none focus:border-indigo-500/50 focus:ring-8 focus:ring-indigo-500/5 transition-all resize-none italic leading-relaxed"
                         />
                      </div>

                      <div className="flex flex-col md:flex-row items-center gap-4">
                         <button 
                           onClick={handleSave}
                           disabled={!pastedContent || isSaving || isLoading || saveSuccess}
                           className={clsx(
                             "flex-1 py-6 rounded-[2.5rem] font-black text-xs uppercase italic tracking-[0.3em] transition-all duration-500 flex items-center justify-center gap-4 shadow-2xl",
                             saveSuccess 
                               ? "bg-emerald-600 text-white"
                               : pastedContent && !isSaving 
                               ? "bg-white text-slate-950 hover:bg-indigo-400 hover:text-white group" 
                               : "bg-white/5 text-slate-700 cursor-not-allowed"
                           )}
                         >
                            {isSaving ? <Sparkles className="w-6 h-6 animate-spin" /> : saveSuccess ? <Check className="w-6 h-6" /> : <Save className="w-6 h-6" />}
                            <span>
                               {isSaving ? "VERİLER İŞLENİYOR..." : saveSuccess ? "STRATEJİ KAYDEDİLDİ ✓" : "SONUCU SİSTEME İŞLE (EZER)"}
                            </span>
                         </button>
                      </div>
                   </div>
                </div>
             ) : (
                <div className="py-24 text-center border-2 border-dashed border-white/5 rounded-[4rem]">
                   <Network className="w-12 h-12 text-slate-800 mx-auto mb-6" />
                   <p className="text-[12px] font-black text-slate-600 uppercase italic tracking-[0.3em]">Proje Seçimi Bekleniyor</p>
                </div>
             )}
          </div>
        </div>
      </div>

      {pastedContent && !isLoading && (
        <div className="animate-in fade-in slide-in-from-bottom-8 duration-1000">
           <div className="bg-white p-16 rounded-[4rem] border border-slate-100 shadow-sm space-y-12">
              <div className="flex items-center justify-between border-b border-slate-50 pb-8">
                 <div className="flex items-center gap-4">
                    <div className="w-1.5 h-8 bg-slate-900 rounded-full"></div>
                    <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tighter italic leading-none">Rapor <span className="text-slate-300">Önizleme</span></h3>
                 </div>
                 <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 px-6 py-2 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black italic border border-emerald-100">
                       <ShieldCheck className="w-4 h-4" /> RESMİ RAPOR
                    </div>
                 </div>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                 <div className="lg:col-span-2 text-slate-800 leading-relaxed whitespace-pre-wrap font-medium text-lg italic text-justify">
                    {pastedContent}
                 </div>
                 <div className="space-y-8 bg-slate-50 p-10 rounded-[3rem] border border-slate-100 h-fit">
                    <h5 className="text-sm font-black uppercase italic tracking-widest text-slate-400 mb-6">Sayısal Özet</h5>
                    {currentResults.map((r, i) => (
                      <div key={i} className="space-y-2">
                        <div className="flex justify-between items-center text-[11px] font-black uppercase italic">
                           <span>{r.konu_adi}</span>
                           <span className="text-indigo-600">{Number(r.ortalama).toFixed(1)}</span>
                        </div>
                        <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                           <div 
                             className="h-full bg-indigo-600 rounded-full"
                             style={{ width: `${(r.ortalama / 5) * 100}%` }}
                           ></div>
                        </div>
                      </div>
                    ))}
                    <div className="pt-6 border-t border-slate-200 mt-6">
                       <p className="text-[10px] font-bold text-slate-400 italic leading-relaxed">
                          * Grafik verileri anket katılımcılarının verdiği reel yanıtların aritmetik ortalamasıdır.
                       </p>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* MODAL & PRINT STYLES REMAIN SAME OR IMPROVED */}
      {showPromptModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-8 bg-slate-950/90 backdrop-blur-xl animate-in fade-in duration-500">
           <div className="bg-white w-full max-w-3xl rounded-[4rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-500 border border-slate-100">
              <div className="bg-slate-950 p-12 text-white flex justify-between items-center">
                 <div className="flex items-center gap-5">
                    <div className="w-14 h-14 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30">
                       <Sparkles className="w-8 h-8 text-white" />
                    </div>
                    <div>
                       <h3 className="text-2xl font-black italic uppercase tracking-tighter">AI Analiz Promptu</h3>
                       <p className="text-[10px] font-bold text-slate-500 uppercase italic tracking-widest mt-2">Favori AI Modeliniz İçin Hazırlandı</p>
                    </div>
                 </div>
                 <button onClick={() => setShowPromptModal(false)} className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-slate-400 hover:bg-rose-600 hover:text-white transition-all">
                    <X className="w-6 h-6" />
                 </button>
              </div>
              <div className="p-12">
                 <div className="relative group">
                    <pre className="bg-slate-50 p-10 rounded-[2.5rem] text-sm font-medium text-slate-700 whitespace-pre-wrap border border-slate-100 max-h-[30rem] overflow-y-auto italic leading-relaxed scrollbar-hide">
                       {promptText}
                    </pre>
                    <button 
                      onClick={handleCopy}
                      className="absolute top-6 right-6 p-5 bg-white shadow-xl rounded-3xl hover:scale-110 active:scale-95 transition-all border border-slate-100"
                    >
                       {isCopied ? <Check className="w-8 h-8 text-emerald-500" /> : <Copy className="w-8 h-8 text-indigo-600" />}
                    </button>
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* PRINT AREA */}
      <div className="hidden print:block fixed inset-0 bg-white z-[1000] text-black">
         <div className="print-container">
            {/* PAGE 1: Cover & Visuals */}
            <div className="print-cover">
              <div className="flex justify-between items-end border-b-[6px] border-slate-950 pb-8 mb-12">
                 <div className="space-y-4">
                    <h1 className="text-5xl font-black uppercase tracking-tighter leading-none">STRATEJİK ÇMA <span className="text-slate-400">RAPORU</span></h1>
                    <p className="text-3xl font-black text-slate-600 uppercase">{selectedSurvey?.adi}</p>
                 </div>
                 <div className="text-right space-y-1">
                    <p className="text-2xl font-black">{new Date().toLocaleDateString('tr-TR')}</p>
                    <p className="text-sm font-bold uppercase tracking-widest text-slate-400">Hiipota Strategic Analysis</p>
                 </div>
              </div>

              <div className="mb-12">
                 <h2 className="text-2xl font-black uppercase border-b-2 border-slate-200 pb-2 mb-8">Konu Bazlı Katılım ve Skor Grafiği</h2>
                 <div className="grid grid-cols-2 gap-x-12 gap-y-8 bg-slate-50 p-10 rounded-3xl border border-slate-200">
                    {currentResults.map((r, i) => (
                      <div key={i} className="space-y-3">
                        <div className="flex justify-between text-base font-black uppercase text-slate-800">
                           <span>{r.konu_adi}</span>
                           <span className="bg-slate-900 text-white px-3 py-1 rounded-lg shadow-sm">{Number(r.ortalama).toFixed(1)} / 5.0</span>
                        </div>
                        <div className="h-6 bg-slate-200 rounded-lg overflow-hidden border border-slate-300 shadow-inner">
                           <div className="h-full bg-slate-800" style={{ width: `${(r.ortalama / 5) * 100}%` }}></div>
                        </div>
                      </div>
                    ))}
                 </div>
              </div>

              <div className="mb-12">
                 <h2 className="text-2xl font-black uppercase border-b-2 border-slate-200 pb-2 mb-6">Yönetici Özeti</h2>
                 <p className="text-xl font-medium text-slate-800 leading-relaxed text-justify bg-slate-50 p-8 rounded-2xl border border-slate-200 border-l-8 border-l-slate-800">
                    Bu rapor, {currentTotalParticipants} çalışanın katılımıyla oluşturulan değerlendirme formlarının Yapay Zeka tabanlı algoritmalarla incelenmesi sonucu hazırlanmıştır. İlerleyen sayfalarda detaylı bulgular ve stratejik gelişim önerileri sunulmaktadır.
                 </p>
              </div>
            </div>

            {/* PAGE BREAK (Force text to start on a new page) */}
            <div className="print-page-break"></div>

            {/* TEXT ANALYSIS */}
            <div className="print-content">
              <h2 className="text-3xl font-black uppercase border-b-[4px] border-slate-900 pb-4 mb-8">Yapay Zeka Analiz Detayları</h2>
              <div className="text-lg leading-[1.8] whitespace-pre-wrap font-medium text-slate-900 text-justify">
                 {pastedContent}
              </div>
            </div>

            {/* FOOTER */}
            <div className="pt-10 mt-16 border-t-2 border-slate-200 flex justify-between items-center print-footer">
               <p className="text-xs font-black text-slate-400 uppercase tracking-widest">© 2026 HIIPOTA HR SOLUTIONS</p>
               <div className="w-16 h-1 bg-slate-950"></div>
            </div>
         </div>
      </div>

      <style jsx global>{`
        @media print {
          body * { visibility: hidden; }
          .print\:block, .print\:block * { visibility: visible; }
          .print\:block { 
             position: absolute; 
             left: 0; 
             top: 0; 
             width: 100%; 
             background: white !important; 
          }
          .print-container {
             width: 100%;
             max-width: 100%;
             padding: 15mm;
          }
          .print-page-break {
             page-break-before: always;
             margin-top: 20mm;
          }
          @page {
             size: A4;
             margin: 0;
          }
        }
      `}</style>
    </div>
  );
}
