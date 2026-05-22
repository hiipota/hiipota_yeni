"use client";

import { useState } from "react";
import { 
  Plus, Loader2, Play, Sparkles, LayoutGrid, Bot, 
  ChevronDown, ChevronUp, Trash2, ArrowRight, ClipboardCheck, X, Lock
} from "lucide-react";
import { toast } from "sonner";
import { 
  DEFAULT_QUESTION_SET, 
  BACKUP_QUESTION_SET, 
  MANDATORY_END_QUESTIONS, 
  CMA_TOPICS 
} from "@/lib/cma-questions";

interface CreateSurveyModalProps {
  onClose: () => void;
  onSuccess: () => void;
  activeTenantId: string | null;
  isSuperAdmin: boolean;
  surveys: any[];
}

export function CreateSurveyModal({ onClose, onSuccess, activeTenantId, isSuperAdmin, surveys }: CreateSurveyModalProps) {
  const [createStep, setCreateStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<{title: string, description: string, isAnonymous: boolean, startDate: string, endDate: string, isMultiTenant?: boolean, selectedTenants?: string[]}>({ 
    title: "", description: "", isAnonymous: false, startDate: "", endDate: "" 
  });
  const [questions, setQuestions] = useState<{ text: string; type: string; options: string[]; isRequired: boolean; topic?: string }[]>([]);

  const loadTemplate = (isBackup = false) => {
    const source = isBackup ? BACKUP_QUESTION_SET : DEFAULT_QUESTION_SET;
    const mapped = source.map(q => ({ 
      text: q.text, 
      type: q.type, 
      topic: (q as any).topic,
      options: q.type === "SINGLE_CHOICE" || q.type === "MULTIPLE_CHOICE" ? ["Evet", "Hayır"] : [], 
      isRequired: true 
    }));
    const mandatory = MANDATORY_END_QUESTIONS.map(q => ({ ...q, topic: "Açık Uçlu Değerlendirme", options: [] }));
    setQuestions([...mapped, ...mandatory]);
    toast.success(`${mapped.length} soru + 4 açık uçlu soru yüklendi.`);
  };

  const addQuestion = (topic = "Genel") => setQuestions(q => [...q, { text: "", type: "SINGLE_CHOICE", options: ["", ""], isRequired: true, topic }]);
  
  const addFromPool = (topicName: string) => {
    const pool = [...DEFAULT_QUESTION_SET, ...BACKUP_QUESTION_SET];
    const filtered = pool.filter(q => q.topic === topicName && !questions.find(eq => eq.text === q.text));
    if (filtered.length === 0) {
      toast.error("Bu konu için havuzda yeni soru kalmadı.");
      return;
    }
    const mapped = filtered.map(q => ({ 
      text: q.text, 
      type: q.type, 
      topic: q.topic,
      options: q.type === "SINGLE_CHOICE" || q.type === "MULTIPLE_CHOICE" ? ["Evet", "Hayır"] : [], 
      isRequired: true 
    }));
    setQuestions(prev => [...prev, ...mapped]);
    toast.success(`${mapped.length} yeni soru eklendi.`);
  };

  const removeQuestion = (i: number) => setQuestions(q => q.filter((_, idx) => idx !== i));
  const updateQuestion = (i: number, key: string, val: any) => setQuestions(q => q.map((qq, idx) => idx === i ? { ...qq, [key]: val } : qq));
  const addOption = (qi: number) => setQuestions(q => q.map((qq, i) => i === qi ? { ...qq, options: [...qq.options, ""] } : qq));
  const updateOption = (qi: number, oi: number, val: string) => setQuestions(q => q.map((qq, i) => i === qi ? { ...qq, options: qq.options.map((o, j) => j === oi ? val : o) } : qq));
  const removeOption = (qi: number, oi: number) => setQuestions(q => q.map((qq, i) => i === qi ? { ...qq, options: qq.options.filter((_, j) => j !== oi) } : qq));

  const handleCreate = async (publishStatus: string = "ACTIVE") => {
    if (!form.title) { toast.error("Anket başlığı zorunludur."); return; }
    if (questions.length === 0) { toast.error("Anket için en az bir soru eklemelisiniz."); return; }
    
    if (form.isMultiTenant) {
      if (!form.selectedTenants || form.selectedTenants.length === 0) {
        toast.error("Lütfen en az bir şirket seçiniz.");
        return;
      }
    } else {
      if (!activeTenantId) {
        toast.error("Lütfen önce işlem yapılacak şirketi seçiniz.");
        return;
      }
    }
    
    setSaving(true);
    try {
      const payload = { 
        ...form, 
        status: publishStatus,
        tenantId: form.isMultiTenant ? undefined : activeTenantId, 
        tenantIds: form.selectedTenants, 
        questions 
      };
      
      const res = await fetch("/api/surveys", {
        method: "POST", 
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      
      const result = await res.json();
      
      if (res.ok) { 
        if (!form.isMultiTenant) {
          localStorage.setItem(`cma_template_${activeTenantId}`, JSON.stringify(questions));
        } else if (form.selectedTenants) {
          form.selectedTenants.forEach(tid => localStorage.setItem(`cma_template_${tid}`, JSON.stringify(questions)));
        }

        toast.success(publishStatus === "ACTIVE" ? "Anket başarıyla yayına alındı ve personellere açıldı." : "Anket taslak olarak güvenle kaydedildi."); 
        onSuccess();
      } else {
        toast.error(result.error || "Anket kaydedilirken bir sunucu hatası oluştu.");
      }
    } catch (error) {
      console.error("Survey creation error:", error);
      toast.error("Bağlantı hatası: Sunucuya ulaşılamıyor.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-4xl rounded-[3rem] shadow-2xl max-h-[95vh] flex flex-col animate-in fade-in zoom-in-95 duration-300 overflow-hidden">
        {/* Modal Header */}
        <div className="p-8 border-b border-slate-100 shrink-0 bg-white">
           <div className="flex items-center justify-between">
              <div className="flex items-center gap-5">
                <div className="w-14 h-14 bg-indigo-600 rounded-3xl flex items-center justify-center text-white shadow-xl shadow-indigo-200 rotate-3">
                  <Plus className="w-8 h-8" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-900 tracking-tighter italic uppercase">Anket Sihirbazı</h2>
                  <div className="flex items-center gap-2 mt-2">
                    {[1, 2, 3].map(s => (
                      <div key={s} className="flex items-center gap-2">
                        <div className={`h-2 w-12 rounded-full transition-all duration-700 ${createStep >= s ? 'bg-indigo-600' : 'bg-slate-100'}`}></div>
                        {s < 3 && <div className="text-[10px] font-black text-slate-300">/</div>}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <button onClick={onClose} className="w-12 h-12 hover:bg-slate-100 text-slate-400 rounded-2xl transition-all flex items-center justify-center">✕</button>
           </div>
        </div>

        <div className="flex-1 overflow-y-auto p-10 bg-slate-50/30 custom-scrollbar">
          {/* STAGE 1: TEMPLATE SELECTION */}
          {createStep === 1 && (
            <div className="space-y-10 animate-in fade-in zoom-in-95 duration-500">
               <div className="text-center space-y-4 max-w-2xl mx-auto">
                  <div className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-full text-[10px] font-black uppercase tracking-widest border border-indigo-100">
                    <Sparkles className="w-3 h-3" /> Akıllı Başlangıç
                  </div>
                  <h3 className="text-4xl font-black text-slate-900 italic uppercase tracking-tighter leading-none">Nasıl Başlamak İstersiniz?</h3>
                  <p className="text-slate-500 font-medium text-lg">Profesyonel şablonlarımızı kullanarak dakikalar içinde anketinizi hazırlayın.</p>
               </div>
               
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <button 
                    onClick={() => { loadTemplate(false); setCreateStep(2); }}
                    className="group p-8 bg-white border-2 border-slate-100 rounded-[3rem] hover:border-indigo-600 hover:shadow-2xl hover:shadow-indigo-500/10 transition-all text-left space-y-6 relative overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 w-40 h-40 bg-indigo-50 rounded-full -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-700"></div>
                    <div className="w-16 h-16 bg-indigo-600 text-white rounded-[1.5rem] flex items-center justify-center relative z-10 shadow-xl shadow-indigo-200">
                       <Bot className="w-8 h-8" />
                    </div>
                    <div className="relative z-10 space-y-3">
                       <h4 className="text-2xl font-black text-slate-900 tracking-tighter uppercase italic">Standart ÇMA Seti</h4>
                       <p className="text-sm text-slate-500 leading-relaxed font-medium">Bilimsel olarak kanıtlanmış 100 soru ve 8 ana konudan oluşan kurumsal olgunluk analiz seti.</p>
                       <div className="flex items-center gap-3 pt-2">
                         <span className="px-3 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-black rounded-lg border border-emerald-100 uppercase">En Popüler</span>
                         <span className="text-[10px] font-bold text-slate-400 italic">100 Soru • 8 Kategori</span>
                       </div>
                    </div>
                  </button>

                  <button 
                    onClick={() => { loadTemplate(true); setCreateStep(2); }}
                    className="group p-8 bg-white border-2 border-slate-100 rounded-[3rem] hover:border-amber-600 hover:shadow-2xl hover:shadow-amber-500/10 transition-all text-left space-y-6 relative overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 w-40 h-40 bg-amber-50 rounded-full -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-700"></div>
                    <div className="w-16 h-16 bg-amber-500 text-white rounded-[1.5rem] flex items-center justify-center relative z-10 shadow-xl shadow-amber-200">
                       <Sparkles className="w-8 h-8" />
                    </div>
                    <div className="relative z-10 space-y-3">
                       <h4 className="text-2xl font-black text-slate-900 tracking-tighter uppercase italic">Hızlı Yedek Set</h4>
                       <p className="text-sm text-slate-500 leading-relaxed font-medium">Kritik durumlarda hızlı aksiyon almak için optimize edilmiş 20 temel uzman sorusu.</p>
                       <div className="flex items-center gap-3 pt-2">
                         <span className="px-3 py-1 bg-amber-50 text-amber-600 text-[10px] font-black rounded-lg border border-amber-100 uppercase">Hızlı Sonuç</span>
                         <span className="text-[10px] font-bold text-slate-400 italic">20 Soru • Özet Analiz</span>
                       </div>
                    </div>
                  </button>

                  <button 
                    onClick={() => { 
                      const saved = localStorage.getItem(`cma_template_${activeTenantId}`);
                      if (saved) { setQuestions(JSON.parse(saved)); setCreateStep(2); toast.success("Şirket şablonu yüklendi."); }
                      else toast.error("Kayıtlı şablon bulunamadı.");
                    }}
                    className="group p-8 bg-white border-2 border-slate-100 rounded-[3rem] hover:border-slate-800 hover:shadow-2xl transition-all text-left space-y-6 relative overflow-hidden"
                  >
                    <div className="w-16 h-16 bg-slate-800 text-white rounded-[1.5rem] flex items-center justify-center relative z-10 shadow-xl shadow-slate-200">
                       <ClipboardCheck className="w-8 h-8" />
                    </div>
                    <div className="relative z-10 space-y-3">
                       <h4 className="text-2xl font-black text-slate-900 tracking-tighter uppercase italic">Şirketin Son Seti</h4>
                       <p className="text-sm text-slate-500 leading-relaxed font-medium">Bu şirket için daha önce özelleştirdiğiniz ve kullandığınız soru setini geri getirir.</p>
                    </div>
                  </button>

                  <button 
                    onClick={() => { setQuestions([]); setCreateStep(2); }}
                    className="group p-8 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[3rem] hover:bg-white hover:border-slate-400 hover:shadow-xl transition-all text-left space-y-6 flex flex-col justify-center"
                  >
                    <div className="w-16 h-16 bg-white border border-slate-200 text-slate-300 rounded-[1.5rem] flex items-center justify-center group-hover:text-indigo-600 group-hover:border-indigo-600 transition-all duration-500">
                       <Plus className="w-8 h-8" />
                    </div>
                    <div className="space-y-2">
                       <h4 className="text-2xl font-black text-slate-400 group-hover:text-slate-900 transition-colors tracking-tighter italic uppercase leading-none">Sıfırdan Tasarla</h4>
                       <p className="text-sm text-slate-400 font-medium leading-relaxed">Tamamen boş bir tuvalle başlayın ve kendi sorularınızı tek tek ekleyin.</p>
                    </div>
                  </button>
               </div>
            </div>
          )}

          {/* STAGE 2: GENERAL SETTINGS */}
          {createStep === 2 && (
            <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-500">
              <div className="bg-indigo-900 rounded-[3rem] p-10 text-white relative overflow-hidden shadow-2xl">
                <div className="absolute top-0 right-0 w-80 h-80 bg-white opacity-5 rounded-full blur-3xl -mr-20 -mt-20"></div>
                <div className="relative z-10 space-y-2">
                  <h3 className="text-3xl font-black italic uppercase tracking-tighter leading-tight">Aşama 2: Anket Ayarları</h3>
                  <p className="text-indigo-200 font-medium">Anketin kimliğini, süresini ve gizlilik kurallarını belirleyin.</p>
                </div>
              </div>

              <div className="bg-white border border-slate-100 rounded-[3rem] p-10 space-y-8 shadow-sm">
                {isSuperAdmin && (
                   <div className="flex items-center justify-between pb-6 border-b border-slate-50">
                      <div className="space-y-1">
                         <h4 className="text-sm font-black text-slate-800 uppercase italic">Çoklu Şirket Yayını</h4>
                         <p className="text-xs text-slate-400 font-medium">Bu anketi aynı anda birden fazla şirkete yayınlayabilirsiniz.</p>
                      </div>
                      <button 
                        onClick={() => setForm(f => ({ ...f, isMultiTenant: !f.isMultiTenant, selectedTenants: [] }))}
                        className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase transition-all ${form.isMultiTenant ? 'bg-purple-600 text-white shadow-lg shadow-purple-200' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
                      >
                        {form.isMultiTenant ? 'Aktif: Çoklu Yayın' : 'Çoklu Yayını Aç'}
                      </button>
                   </div>
                )}

                {form.isMultiTenant && (
                   <div className="space-y-4 animate-in fade-in duration-500">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Hedef Şirketler</label>
                      <div className="grid grid-cols-2 gap-3 max-h-40 overflow-y-auto p-2 border border-slate-50 rounded-2xl custom-scrollbar">
                         {Array.from(new Set(surveys.filter(s => s.tenant?.id).map(s => JSON.stringify(s.tenant)))).map(t => JSON.parse(t as string)).map((t: any) => (
                           <button 
                             key={t.id}
                             type="button"
                             onClick={() => {
                               const curr = form.selectedTenants || [];
                               const next = curr.includes(t.id) ? curr.filter(id => id !== t.id) : [...curr, t.id];
                               setForm(f => ({ ...f, selectedTenants: next }));
                             }}
                             className={`flex items-center gap-3 p-3 rounded-2xl border transition-all text-left ${form.selectedTenants?.includes(t.id) ? 'bg-purple-50 border-purple-500 text-purple-900' : 'bg-white border-slate-100 text-slate-500 hover:border-purple-200'}`}
                           >
                              <div className={`w-2 h-2 rounded-full ${form.selectedTenants?.includes(t.id) ? 'bg-purple-600' : 'bg-slate-200'}`}></div>
                              <span className="text-xs font-black truncate">{t.name}</span>
                           </button>
                         ))}
                      </div>
                   </div>
                )}

                <div className="space-y-2">
                   <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Anket Başlığı *</label>
                   <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Örn: 2024 Yılı Genel Memnuniyet Analizi"
                     className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-5 text-xl font-black focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all placeholder:text-slate-300" />
                </div>

                <div className="space-y-2">
                   <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Açıklama</label>
                   <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Çalışanlara gösterilecek kısa bir giriş metni..." rows={3}
                     className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-5 text-base font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all resize-none placeholder:text-slate-300" />
                </div>

                <div className="grid grid-cols-2 gap-6">
                   <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Başlangıç Tarihi</label>
                      <input type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-black focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700" />
                   </div>
                   <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Bitiş Tarihi</label>
                      <input type="date" value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-black focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700" />
                   </div>
                </div>

                <div className="space-y-2">
                   <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Benchmarking (Kıyaslama)</label>
                   <select 
                     value={(form as any).previousSurveyId || ""} 
                     onChange={e => setForm(f => ({ ...f, previousSurveyId: e.target.value }))}
                     className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-black focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700"
                   >
                     <option value="">Kıyaslanacak Geçmiş Anket Seçin (Opsiyonel)</option>
                     {surveys.filter(s => s.status === "CLOSED").map(s => (
                       <option key={s.id} value={s.id}>{s.title}</option>
                     ))}
                   </select>
                   <p className="text-[10px] text-slate-400 font-medium italic ml-1">Seçilen anket ile bu anketin sonuçları otomatik olarak kıyaslanacaktır.</p>
                </div>

                <div className="pt-4 flex items-center gap-6">
                   <button 
                     type="button"
                     onClick={() => setForm(f => ({ ...f, isAnonymous: !f.isAnonymous }))}
                     className={`flex-1 flex items-center gap-4 p-5 rounded-[2rem] border-2 transition-all text-left ${form.isAnonymous ? 'bg-indigo-50 border-indigo-600' : 'bg-slate-50 border-transparent hover:border-slate-200'}`}
                   >
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${form.isAnonymous ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'bg-white text-slate-300'}`}>
                         <Lock className="w-6 h-6" />
                      </div>
                      <div>
                         <p className={`text-sm font-black ${form.isAnonymous ? 'text-indigo-900' : 'text-slate-500'}`}>Anonim Katılım</p>
                         <p className="text-[10px] text-slate-400 font-bold uppercase">Kimlikler Gizli Tutulur</p>
                      </div>
                   </button>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 3: QUESTION REVIEW */}
          {createStep === 3 && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-10 duration-500">
              <div className="bg-emerald-600 rounded-[3rem] p-10 text-white relative overflow-hidden shadow-2xl">
                 <div className="absolute top-0 right-0 w-80 h-80 bg-white opacity-10 rounded-full blur-3xl -mr-20 -mt-20"></div>
                 <div className="relative z-10 flex items-center justify-between">
                    <div className="space-y-2">
                       <h3 className="text-3xl font-black italic uppercase tracking-tighter leading-tight">Aşama 3: Soru Setini Kontrol Et</h3>
                       <p className="text-emerald-50 font-medium">Anket yayınlanmadan önce son düzenlemeleri yapın.</p>
                    </div>
                    <div className="bg-white/20 backdrop-blur-md px-8 py-5 rounded-[2rem] border border-white/30 text-white font-black shadow-inner flex flex-col items-center">
                       <span className="text-4xl leading-none">{questions.length}</span>
                       <span className="text-[10px] font-black uppercase opacity-70 mt-1">Toplam Soru</span>
                    </div>
                 </div>
              </div>

              <div className="space-y-10">
                {Array.from(new Set(questions.map(q => q.topic || "Genel"))).map((topic, tidx) => (
                  <div key={topic} className="space-y-5 animate-in fade-in slide-in-from-left-4" style={{ animationDelay: `${tidx * 100}ms` }}>
                    <div className="flex items-center gap-4 px-6">
                       <div className="h-8 w-1.5 bg-indigo-600 rounded-full"></div>
                       <h4 className="text-base font-black text-slate-900 uppercase italic tracking-widest">{topic}</h4>
                       <div className="flex-1 h-[1px] bg-slate-200"></div>
                    </div>
                    
                    <div className="space-y-4">
                      {questions.filter(q => (q.topic || "Genel") === topic).map((q, qi_actual) => {
                        const qi = questions.indexOf(q);
                        return (
                          <div key={qi} className="bg-white border border-slate-100 rounded-[2.5rem] p-8 space-y-6 hover:shadow-xl hover:border-indigo-100 transition-all duration-500 group relative">
                            <div className="absolute -left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white border-2 border-indigo-600 text-indigo-600 rounded-2xl flex items-center justify-center font-black text-sm shadow-xl opacity-0 group-hover:opacity-100 transition-all duration-500 -translate-x-4 group-hover:translate-x-0">
                              {qi + 1}
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <div className="flex-1 relative">
                                <input 
                                  list="cma-topics-list-comp"
                                  value={q.topic} 
                                  onChange={e => updateQuestion(qi, "topic", e.target.value)} 
                                  placeholder="Kategori Seçin veya Yazın..."
                                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-[10px] font-black text-slate-500 uppercase focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                                />
                                <datalist id="cma-topics-list-comp">
                                  {CMA_TOPICS.map(t => <option key={t} value={t} />)}
                                  <option value="Açık Uçlu Değerlendirme" />
                                  <option value="Genel" />
                                </datalist>
                              </div>
                              <button type="button" onClick={() => removeQuestion(qi)} className="w-10 h-10 bg-rose-50 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all flex items-center justify-center">
                                <Trash2 className="w-5 h-5" />
                              </button>
                            </div>
                            
                            <input 
                              value={q.text} 
                              onChange={e => updateQuestion(qi, "text", e.target.value)} 
                              placeholder="Soru metnini buraya yazın..."
                              className="w-full bg-slate-50 border border-slate-200 rounded-[1.5rem] px-6 py-5 text-lg font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all placeholder:text-slate-300" 
                            />
                            
                            <div className="flex flex-wrap items-center gap-4">
                              <div className="bg-slate-50 rounded-2xl px-4 py-2 flex items-center gap-3 border border-slate-200">
                                <LayoutGrid className="w-4 h-4 text-slate-400" />
                                <select value={q.type} onChange={e => updateQuestion(qi, "type", e.target.value)} className="bg-transparent text-sm font-black text-slate-700 outline-none">
                                  <option value="SINGLE_CHOICE">Tek Seçim</option>
                                  <option value="MULTIPLE_CHOICE">Çoklu Seçim</option>
                                  <option value="TEXT">Metin Yanıtı</option>
                                  <option value="RATING">Likert Ölçeği (1-5)</option>
                                  <option value="YES_NO">Evet / Hayır</option>
                                </select>
                              </div>
                              <button 
                                type="button"
                                onClick={() => updateQuestion(qi, "isRequired", !q.isRequired)}
                                className={`px-4 py-2 rounded-2xl text-[10px] font-black uppercase transition-all ${q.isRequired ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-400'}`}
                              >
                                {q.isRequired ? 'Zorunlu Soru' : 'İsteğe Bağlı'}
                              </button>
                            </div>

                            {(q.type === "SINGLE_CHOICE" || q.type === "MULTIPLE_CHOICE") && (
                              <div className="space-y-3 pl-6 border-l-2 border-indigo-100 mt-4">
                                {q.options.map((opt, oi) => (
                                  <div key={oi} className="flex items-center gap-3 animate-in slide-in-from-left-2 duration-300">
                                    <div className="w-2 h-2 rounded-full bg-indigo-200"></div>
                                    <input 
                                      value={opt} 
                                      onChange={e => updateOption(qi, oi, e.target.value)} 
                                      placeholder={`Seçenek ${oi + 1}`}
                                      className="flex-1 bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-medium focus:ring-1 focus:ring-indigo-500 outline-none" 
                                    />
                                    <button type="button" onClick={() => removeOption(qi, oi)} className="text-slate-300 hover:text-rose-500 transition-colors">✕</button>
                                  </div>
                                ))}
                                <button type="button" onClick={() => addOption(qi)} className="flex items-center gap-2 text-xs font-black text-indigo-600 hover:text-indigo-800 pt-2 ml-5">
                                  <Plus className="w-4 h-4" /> Seçenek Ekle
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-10">
                <button type="button" onClick={() => addQuestion()} className="group p-8 border-2 border-dashed border-indigo-200 bg-white rounded-[2.5rem] hover:border-indigo-600 hover:bg-indigo-50 transition-all flex items-center justify-center gap-4 shadow-sm">
                  <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Plus className="w-6 h-6" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-black text-slate-900 uppercase italic">Yeni Soru Ekle</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Kendi Sorunuzu Tasarlayın</p>
                  </div>
                </button>

                <div className="relative group/pool">
                  <button type="button" className="w-full p-8 border-2 border-dashed border-emerald-200 bg-white rounded-[2.5rem] hover:border-emerald-600 hover:bg-emerald-50 transition-all flex items-center justify-center gap-4 shadow-sm text-left">
                    <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                      <LayoutGrid className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-sm font-black text-slate-900 uppercase italic">Havuzdan Soru Ekle</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Hazır Kategorileri Yükleyin</p>
                    </div>
                  </button>
                  <div className="absolute bottom-full left-0 w-full mb-4 bg-white border border-slate-100 rounded-[2rem] shadow-2xl p-4 hidden group-hover/pool:block animate-in slide-in-from-bottom-4 duration-300 z-[60]">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 px-4">Kategori Seçin</p>
                    <div className="grid grid-cols-1 gap-2">
                      {CMA_TOPICS.map(t => (
                        <button type="button" key={t} onClick={() => addFromPool(t)} className="text-left px-5 py-3 hover:bg-emerald-50 rounded-2xl text-xs font-black text-slate-700 hover:text-emerald-700 transition-all flex items-center justify-between group/item">
                          {t}
                          <ArrowRight className="w-4 h-4 opacity-0 group-hover/item:opacity-100 -translate-x-2 group-hover/item:translate-x-0 transition-all" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-8 border-t border-slate-100 flex justify-between items-center bg-white shrink-0">
           <div className="flex gap-4">
              {createStep > 1 && (
                <button type="button" onClick={() => setCreateStep(s => s - 1)} className="px-10 py-4 bg-slate-50 text-slate-500 rounded-2xl text-sm font-black hover:bg-slate-100 transition-all">Geri Dön</button>
              )}
              <button type="button" onClick={onClose} className="px-10 py-4 bg-white border border-slate-100 text-slate-400 rounded-2xl text-sm font-black hover:bg-slate-50 transition-all">İptal</button>
           </div>
           
           <div className="flex gap-4">
              {createStep < 3 ? (
                <button 
                  type="button"
                  onClick={() => {
                    if (createStep === 2 && !form.title) { toast.error("Anket başlığı zorunludur."); return; }
                    setCreateStep(s => s + 1);
                  }}
                  className="px-12 py-4 bg-indigo-600 text-white rounded-2xl text-sm font-black hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 flex items-center gap-3"
                >
                  Sonraki Adım <ArrowRight className="w-5 h-5" />
                </button>
              ) : (
                <div className="flex gap-4">
                  <button 
                    type="button"
                    onClick={() => handleCreate("DRAFT")}
                    disabled={saving}
                    className="px-10 py-4 bg-white border-2 border-slate-100 text-slate-600 rounded-2xl text-sm font-black hover:border-slate-800 transition-all"
                  >
                    Taslak Kaydet
                  </button>
                  <button 
                    type="button"
                    onClick={() => handleCreate("ACTIVE")}
                    disabled={saving}
                    className="px-12 py-4 bg-emerald-600 text-white rounded-2xl text-sm font-black hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100 flex items-center gap-3"
                  >
                    {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />} {saving ? "Kaydediliyor..." : "Anketi Başlat"}
                  </button>
                </div>
              )}
           </div>
        </div>
      </div>
    </div>
  );
}
