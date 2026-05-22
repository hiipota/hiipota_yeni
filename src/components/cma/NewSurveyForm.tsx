"use client";

import { useState, useEffect } from "react";
import { 
  Plus, Search, Check, Info, BrainCircuit, Users, 
  Target, Calendar, ArrowRight, Trash2, HelpCircle,
  Sparkles, ShieldCheck, LayoutDashboard, ChevronRight,
  Filter, CheckCircle2, AlertCircle, X
} from "lucide-react";
import { clsx } from "clsx";

const DEFAULT_QUESTIONS = Array.from({ length: 100 }, (_, i) => ({
  id: i + 1,
  metin: `Soru Metni ${i + 1}: Şirket kültürü ve çalışma ortamı hakkındaki düşünceleriniz?`,
  kategori: ["Yönetim", "Kültür", "Ücret", "İletişim", "Kariyer", "Ortam"][i % 6]
}));

const EXTRA_20_QUESTIONS = Array.from({ length: 20 }, (_, i) => ({
  id: 101 + i,
  metin: `Ek Soru ${i + 1}: Gelecek projeksiyonları ve bireysel hedefler üzerine geri bildirim.`,
  kategori: ["Strateji", "Gelişim", "Bağlılık", "Yan Haklar"][i % 4]
}));

export default function NewSurveyForm() {
  const [formData, setFormData] = useState({
    adi: "",
    baslangicTarihi: new Date().toISOString().split('T')[0],
    bitisTarihi: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  });

  const [selectedQuestionIds, setSelectedQuestionIds] = useState<Set<number>>(new Set(DEFAULT_QUESTIONS.map(q => q.id)));
  const [customQuestions, setCustomQuestions] = useState<any[]>([]);
  const [showSetSelection, setShowSetSelection] = useState(false);
  const [isSetReady, setIsSetReady] = useState(false);
  const [showSimulation, setShowSimulation] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const categories = Array.from(new Set([...DEFAULT_QUESTIONS, ...EXTRA_20_QUESTIONS].map(q => q.kategori)));

  useEffect(() => {
    const loadLastSettings = async () => {
      try {
        const res = await fetch("/api/cma/settings");
        if (res.ok) {
          const data = await res.json();
          if (data.sonSoruSeti) {
            const lastSet = JSON.parse(data.sonSoruSeti);
            setSelectedQuestionIds(new Set(lastSet.selectedIds));
            setCustomQuestions(lastSet.customQuestions || []);
            setIsSetReady(true);
          }
        }
      } catch (err) {
        console.error("Settings load failed:", err);
      }
    };
    loadLastSettings();
  }, []);

  const toggleQuestion = (id: number) => {
    const newSet = new Set(selectedQuestionIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedQuestionIds(newSet);
  };

  const addCustomQuestion = () => {
    setCustomQuestions([...customQuestions, { metin: "", kategori: "Diğer" }]);
  };

  const totalSelectedCount = selectedQuestionIds.size + customQuestions.length;

  const confirmSet = () => {
    setIsSetReady(true);
    setShowSetSelection(false);
  };

  const handleSubmit = async () => {
    if (!formData.adi || !formData.baslangicTarihi || !formData.bitisTarihi) {
      alert("Lütfen tüm alanları doldurunuz.");
      return;
    }

    try {
      const res = await fetch("/api/cma/anketler", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          adi: formData.adi, 
          baslangicTarihi: formData.baslangicTarihi, 
          bitisTarihi: formData.bitisTarihi, 
          soruSayisi: totalSelectedCount 
        })
      });

      const data = await res.json();

      if (res.ok) {
        fetch("/api/cma/settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            sonSoruSeti: JSON.stringify({
              selectedIds: Array.from(selectedQuestionIds),
              customQuestions: customQuestions
            })
          })
        }).catch(e => console.error("Settings save failed:", e));

        setShowSimulation(true);
      } else {
        alert(`Anket Başlatılamadı: ${data.details || data.error || 'Sunucu hatası'}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (showSimulation) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-10 animate-in zoom-in duration-700">
        <div className="w-40 h-40 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 shadow-[0_0_50px_rgba(16,185,129,0.2)]">
           <CheckCircle2 className="w-24 h-24" />
        </div>
        <div className="space-y-4">
          <h2 className="text-5xl font-black italic uppercase tracking-tighter text-slate-900">Analiz <span className="text-emerald-600">Başlatıldı!</span></h2>
          <p className="text-slate-400 font-bold uppercase italic text-xs tracking-widest">
            Anket yayına alındı ve katılımcılara bildirimler gönderiliyor.
          </p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={() => window.location.href = '/panel/cma'}
            className="px-12 py-6 bg-slate-900 text-white rounded-[2rem] font-black text-[11px] uppercase italic tracking-widest hover:scale-105 transition-all shadow-2xl"
          >
             DASHBOARD'A GİT
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-1000 pb-32">
      {/* Premium Wizard Header */}
      <div className="relative group">
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/5 to-violet-600/5 rounded-[4rem] blur-3xl"></div>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-10 bg-white/80 backdrop-blur-xl p-12 rounded-[4rem] border border-white/50 shadow-[0_32px_64px_-12px_rgba(0,0,0,0.06)] relative z-10 overflow-hidden">
           <div className="flex items-center gap-8">
              <div className="w-20 h-20 rounded-[2.5rem] bg-slate-900 flex items-center justify-center text-white shadow-2xl">
                 <Target className="w-10 h-10" />
              </div>
              <div>
                 <div className="flex items-center gap-3 mb-2">
                    <span className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.4em] italic">Strateji Yapılandırma</span>
                    <Sparkles className="w-3 h-3 text-amber-500 animate-pulse" />
                 </div>
                 <h1 className="text-5xl font-black tracking-tighter italic uppercase text-slate-900 leading-none">
                    Yeni Analiz <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600">Kurgula</span>
                 </h1>
              </div>
           </div>
           
           <div className="flex items-center gap-6">
              <div className="text-right">
                 <p className="text-[10px] font-black text-slate-400 uppercase italic mb-1">Seçili Sorular</p>
                 <p className="text-4xl font-black text-indigo-600 italic tracking-tighter leading-none">{totalSelectedCount}</p>
              </div>
              <button 
                onClick={handleSubmit}
                className="group relative inline-flex items-center gap-6 px-12 py-6 bg-slate-900 text-white rounded-[2.5rem] text-[11px] font-black uppercase italic tracking-widest hover:bg-indigo-600 transition-all shadow-2xl shadow-indigo-900/20"
              >
                 <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-violet-600 opacity-0 group-hover:opacity-100 transition-opacity rounded-[2.5rem]"></div>
                 <span className="relative z-10 flex items-center gap-3 uppercase">
                    ANALİZİ BAŞLAT <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform" />
                 </span>
              </button>
           </div>
        </div>
      </div>

      {/* Form Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
         {/* Main Config */}
         <div className="lg:col-span-1 space-y-8">
            <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-sm space-y-10">
               <div className="space-y-8">
                  <div className="space-y-4">
                     <label className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest ml-4">Analiz Başlığı</label>
                     <input 
                       type="text" 
                       value={formData.adi}
                       onChange={(e) => setFormData({...formData, adi: e.target.value})}
                       placeholder="Örn: 2024 Yıl Sonu Memnuniyet Analizi"
                       className="w-full px-8 py-6 bg-slate-50 border border-slate-100 rounded-[2rem] text-sm font-black italic focus:ring-8 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-300"
                     />
                  </div>
                  
                  <div className="grid grid-cols-1 gap-8">
                     <div className="space-y-4">
                        <label className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest ml-4">Başlangıç Tarihi</label>
                        <div className="relative">
                           <Calendar className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-indigo-500" />
                           <input 
                             type="date" 
                             value={formData.baslangicTarihi}
                             onChange={(e) => setFormData({...formData, baslangicTarihi: e.target.value})}
                             className="w-full pl-16 pr-8 py-6 bg-slate-50 border border-slate-100 rounded-[2rem] text-sm font-black italic focus:border-indigo-500 outline-none transition-all"
                           />
                        </div>
                     </div>
                     <div className="space-y-4">
                        <label className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest ml-4">Bitiş Tarihi</label>
                        <div className="relative">
                           <Calendar className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-rose-500" />
                           <input 
                             type="date" 
                             value={formData.bitisTarihi}
                             onChange={(e) => setFormData({...formData, bitisTarihi: e.target.value})}
                             className="w-full pl-16 pr-8 py-6 bg-slate-50 border border-slate-100 rounded-[2rem] text-sm font-black italic focus:border-indigo-500 outline-none transition-all"
                           />
                        </div>
                     </div>
                  </div>
               </div>

               <div className="pt-10 border-t border-slate-50 space-y-6">
                  <div className="flex items-center gap-4 p-6 bg-indigo-50 rounded-[2rem] border border-indigo-100">
                     <ShieldCheck className="w-8 h-8 text-indigo-600" />
                     <p className="text-[10px] font-bold text-indigo-800 italic uppercase leading-relaxed">
                        Analiz tam anonimlik prensibiyle çalışır. Katılımcıların kimliği hiçbir yönetici tarafından görüntülenemez.
                     </p>
                  </div>
               </div>
            </div>

            <div className="bg-slate-900 p-10 rounded-[3.5rem] text-white space-y-6 relative overflow-hidden group shadow-2xl shadow-indigo-900/20">
               <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600 rounded-full blur-3xl -mr-16 -mt-16 opacity-30"></div>
               <div className="relative z-10 space-y-6">
                  <div className="flex items-center gap-3">
                     <BrainCircuit className="w-8 h-8 text-indigo-400" />
                     <h4 className="text-xl font-black italic uppercase tracking-tighter">Akıllı Soru Bankası</h4>
                  </div>
                  <p className="text-xs text-slate-400 italic leading-relaxed">
                     Şirketinize özel soru setini yapılandırın. 100 temel soruya ek olarak profesyonel 20 ek soru ve kendi özel sorularınızı ekleyebilirsiniz.
                  </p>
                  <button 
                    onClick={() => setShowSetSelection(true)}
                    className="w-full py-5 bg-white text-slate-900 rounded-[2rem] font-black text-[11px] uppercase italic tracking-widest hover:bg-indigo-400 hover:text-white transition-all shadow-xl flex items-center justify-center gap-3"
                  >
                     SORU SETİNİ DÜZENLE <ChevronRight className="w-5 h-5" />
                  </button>
               </div>
            </div>
         </div>

         {/* Question Selection Panel */}
         <div className="lg:col-span-2 space-y-8">
            {showSetSelection ? (
               <div className="bg-white p-12 rounded-[4rem] border border-indigo-200 shadow-2xl space-y-10 animate-in slide-in-from-right-10 duration-700">
                  <div className="flex items-center justify-between">
                     <div className="space-y-1">
                        <h3 className="text-2xl font-black italic uppercase text-slate-900 tracking-tighter leading-none">Soru Bankası <span className="text-indigo-600">Yönetimi</span></h3>
                        <p className="text-[10px] font-bold text-slate-400 uppercase italic">Seçili Toplam: {totalSelectedCount}</p>
                     </div>
                     <button 
                       onClick={confirmSet}
                       className="px-8 py-4 bg-emerald-600 text-white rounded-[2rem] text-[10px] font-black uppercase italic hover:bg-slate-900 transition-all shadow-xl"
                     >
                        SEÇİMİ ONAYLA
                     </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pb-6 border-b border-slate-50">
                     <div className="relative flex-1 min-w-[240px]">
                        <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                        <input 
                          type="text" 
                          placeholder="Soru metni veya kategori ara..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="w-full pl-14 pr-8 py-5 bg-slate-50 border border-slate-100 rounded-[2rem] text-xs font-bold italic outline-none focus:border-indigo-500 transition-all"
                        />
                     </div>
                  </div>

                  <div className="h-[40rem] overflow-y-auto space-y-4 pr-4 scrollbar-thin scrollbar-thumb-slate-200">
                     <div className="space-y-4">
                        <p className="text-[10px] font-black text-indigo-600 uppercase italic tracking-[0.3em] pl-4">TEMEL 100 SORU SETİ</p>
                        {DEFAULT_QUESTIONS
                          .filter(q => q.metin.toLowerCase().includes(searchTerm.toLowerCase()))
                          .map(q => (
                           <button 
                             key={q.id}
                             onClick={() => toggleQuestion(q.id)}
                             className={clsx(
                               "w-full p-6 rounded-[2.5rem] border text-left transition-all group relative overflow-hidden",
                               selectedQuestionIds.has(q.id) ? "bg-indigo-50 border-indigo-200 shadow-inner" : "bg-white border-slate-100 hover:border-indigo-100"
                             )}
                           >
                              <div className="flex items-center gap-6 relative z-10">
                                 <div className={clsx(
                                   "w-10 h-10 rounded-xl flex items-center justify-center transition-all",
                                   selectedQuestionIds.has(q.id) ? "bg-indigo-600 text-white shadow-lg" : "bg-slate-50 text-slate-300"
                                 )}>
                                    {selectedQuestionIds.has(q.id) ? <Check className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                                 </div>
                                 <div className="flex-1">
                                    <p className="text-[11px] font-black text-slate-900 italic leading-tight group-hover:text-indigo-600 transition-colors">{q.metin}</p>
                                    <span className="text-[9px] font-bold text-slate-400 uppercase italic mt-1 block">{q.kategori}</span>
                                 </div>
                              </div>
                           </button>
                        ))}
                     </div>

                     <div className="space-y-4 pt-10">
                        <p className="text-[10px] font-black text-amber-600 uppercase italic tracking-[0.3em] pl-4">PROFESYONEL 20 EK SORU</p>
                        {EXTRA_20_QUESTIONS
                          .filter(q => q.metin.toLowerCase().includes(searchTerm.toLowerCase()))
                          .map(q => (
                           <button 
                             key={q.id}
                             onClick={() => toggleQuestion(q.id)}
                             className={clsx(
                               "w-full p-6 rounded-[2.5rem] border text-left transition-all group relative overflow-hidden",
                               selectedQuestionIds.has(q.id) ? "bg-amber-50 border-amber-200 shadow-inner" : "bg-white border-slate-100 hover:border-amber-100"
                             )}
                           >
                              <div className="flex items-center gap-6 relative z-10">
                                 <div className={clsx(
                                   "w-10 h-10 rounded-xl flex items-center justify-center transition-all",
                                   selectedQuestionIds.has(q.id) ? "bg-amber-500 text-white shadow-lg" : "bg-slate-50 text-slate-300"
                                 )}>
                                    {selectedQuestionIds.has(q.id) ? <Check className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                                 </div>
                                 <div className="flex-1">
                                    <p className="text-[11px] font-black text-slate-900 italic leading-tight group-hover:text-amber-600 transition-colors">{q.metin}</p>
                                    <span className="text-[9px] font-bold text-slate-400 uppercase italic mt-1 block">{q.kategori}</span>
                                 </div>
                              </div>
                           </button>
                        ))}
                     </div>
                  </div>
               </div>
            ) : (
               <div className="space-y-8 animate-in fade-in duration-1000">
                  <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-sm space-y-10">
                     <div className="flex items-center justify-between">
                        <h3 className="text-2xl font-black italic uppercase text-slate-900 tracking-tighter">Özel Sorular <span className="text-slate-300">(Opsiyonel)</span></h3>
                        <button 
                          onClick={addCustomQuestion}
                          className="p-4 bg-indigo-50 text-indigo-600 rounded-2xl hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                        >
                           <Plus className="w-6 h-6" />
                        </button>
                     </div>

                     <div className="space-y-6">
                        {customQuestions.length === 0 ? (
                           <div className="py-12 text-center border-2 border-dashed border-slate-100 rounded-[3rem]">
                              <p className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest">Henüz özel soru eklenmedi</p>
                           </div>
                        ) : (
                           customQuestions.map((q, i) => (
                             <div key={i} className="flex gap-4 items-start bg-slate-50 p-6 rounded-[2.5rem] border border-slate-100 group animate-in slide-in-from-left-4">
                                <div className="flex-1 space-y-4">
                                   <input 
                                     type="text" 
                                     placeholder="Özel soru metnini giriniz..."
                                     value={q.metin}
                                     onChange={(e) => {
                                       const newQ = [...customQuestions];
                                       newQ[i].metin = e.target.value;
                                       setCustomQuestions(newQ);
                                     }}
                                     className="w-full bg-transparent border-b border-slate-200 py-2 text-sm font-black italic outline-none focus:border-indigo-500 transition-colors placeholder:text-slate-300"
                                   />
                                </div>
                                <button 
                                  onClick={() => setCustomQuestions(customQuestions.filter((_, idx) => idx !== i))}
                                  className="p-3 text-slate-300 hover:text-rose-500 transition-colors"
                                >
                                   <Trash2 className="w-5 h-5" />
                                </button>
                             </div>
                           ))
                        )}
                     </div>
                  </div>
                  
                  <div className="bg-indigo-600 p-12 rounded-[4rem] text-white flex items-center justify-between relative overflow-hidden group">
                     <div className="absolute inset-0 bg-gradient-to-r from-indigo-700 to-violet-800 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                     <div className="relative z-10 flex items-center gap-6">
                        <div className="w-20 h-20 rounded-[2rem] bg-white/10 flex items-center justify-center text-white">
                           <LayoutDashboard className="w-10 h-10" />
                        </div>
                        <div>
                           <p className="text-xs font-black italic uppercase tracking-tighter text-indigo-200">Soru Seti Özeti</p>
                           <h4 className="text-3xl font-black italic uppercase tracking-tighter leading-none">{totalSelectedCount} TOPLAM SORU</h4>
                        </div>
                     </div>
                     <button 
                       onClick={() => setShowSetSelection(true)}
                       className="relative z-10 px-10 py-5 bg-white text-indigo-600 rounded-[2rem] text-[10px] font-black uppercase italic tracking-widest hover:scale-105 transition-all shadow-2xl"
                     >
                        DETAYLARI GÖR
                     </button>
                  </div>
               </div>
            )}
         </div>
      </div>
    </div>
  );
}
