"use client";

import { useState } from "react";
import { Megaphone, Save, ArrowLeft, Send, Sparkles, ShieldCheck, Loader2, CheckCircle2, Info, XCircle, AlertTriangle, Hash, Star, Calendar, Clock, Target, Plus, Layout, Zap, PenTool, CheckCircle, MessageSquare, Mic, ListTodo, Share2, BellRing, MessageCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { clsx } from "clsx";

export default function NewAnnouncementPage() {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [priority, setPriority] = useState("NORMAL");
  const [category, setCategory] = useState("GENERAL");
  const [isPinned, setIsPinned] = useState(false);
  
  // New Toggles (From User Feedback)
  const [requiresConfirmation, setRequiresConfirmation] = useState(false); // Madde 1 (Default Kapalı)
  const [hasSurvey, setHasSurvey] = useState(false); // Madde 3 (Seçenek)
  const [surveyQuestion, setSurveyQuestion] = useState("");
  const [surveyOptions, setSurveyOptions] = useState("Evet\nHayır");
  const [sendPushNotification, setSendPushNotification] = useState(false); // Madde 4
  const [sendSlackTeams, setSendSlackTeams] = useState(false); // Madde 5
  const [hasAudio, setHasAudio] = useState(false); // Stratejik 3
  
  const [targetType, setTargetType] = useState("ALL");
  const [targetIds, setTargetIds] = useState<string[]>([]);
  const [expiryDate, setExpiryDate] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [attachments, setAttachments] = useState<any[]>([]);
  const [videoUrl, setVideoUrl] = useState("");
  const [saving, setSaving] = useState(false);
  
  // AI Status
  const [aiChecking, setAiChecking] = useState(false);
  const [aiScore, setAiScore] = useState<string | null>(null); // LOW, MEDIUM, VERY_HIGH
  const [aiSummary, setAiSummary] = useState<string | null>(null);

  const router = useRouter();

  const handleAiCheck = async () => {
    if (!content) return;
    setAiChecking(true);
    
    try {
      const res = await fetch("/api/announcements/ai-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content })
      });
      if (res.ok) {
        const data = await res.json();
        setAiScore(data.data.score);
        setAiSummary(data.data.summary);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setAiChecking(false);
    }
  };

  const handleSave = async (status: string) => {
    if (!title || !content) {
      alert("Lütfen başlık ve içerik alanlarını doldurun.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content,
          priority,
          category,
          isPinned,
          requiresConfirmation,
          hasSurvey,
          surveyQuestion,
          surveyOptions: JSON.stringify(surveyOptions.split("\n").filter(o => o.trim())),
          hasAudio,
          sendPushNotification,
          sendSlackTeams,
          targetType,
          targetIds,
          status,
          expiryDate: expiryDate || null,
          scheduledPublishDate: scheduledDate || null,
          attachments,
          videoUrl,
          aiRiskScore: aiScore
        })
      });

      if (res.ok) {
        router.push("/panel/announcements");
      }
    } catch (error) {
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      {/* Top Nav */}
      <div className="flex items-center justify-between">
        <Link 
          href="/panel/announcements" 
          className="inline-flex items-center gap-2 text-slate-400 hover:text-blue-600 transition-all font-black text-xs uppercase tracking-widest group"
        >
          <div className="p-2 bg-white rounded-xl shadow-sm border border-slate-100 group-hover:border-blue-200 group-hover:bg-blue-50">
            <ArrowLeft className="w-4 h-4" />
          </div>
          Akışa Dön
        </Link>

        <div className="flex items-center gap-4">
           <div className="flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-full">
              <div className={clsx("w-2 h-2 rounded-full", saving ? "bg-amber-500 animate-pulse" : "bg-emerald-500")} />
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{saving ? 'KAYDEDİLİYOR' : 'OTOMATİK KAYIT AKTİF'}</span>
           </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-4">
            <div className="p-3 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-200">
              <Megaphone className="w-8 h-8 text-white" />
            </div>
            Duyuru Taslağı
          </h1>
          <p className="text-slate-500 mt-2 font-medium italic">Kurumsal iletişimi güçlendirecek etkileyici ve merkezi bir mesaj hazırlayın.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Editor Area */}
        <div className="lg:col-span-7 space-y-8">
          <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-8">
            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">DUYURU BAŞLIĞI</label>
                <input 
                  type="text" 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-8 py-6 rounded-[2rem] border-2 border-slate-50 bg-slate-50 focus:bg-white focus:border-indigo-500 outline-none transition-all font-black text-xl text-slate-900"
                  placeholder="Başlığı buraya yazın..."
                />
              </div>

              <div className="flex items-center gap-2 p-2 bg-slate-50 rounded-2xl border border-slate-100">
                 <button className="p-2.5 hover:bg-white hover:text-indigo-600 rounded-xl transition-all text-slate-400 font-bold text-xs">B</button>
                 <button className="p-2.5 hover:bg-white hover:text-indigo-600 rounded-xl transition-all text-slate-400 italic font-bold text-xs">I</button>
                 <button className="p-2.5 hover:bg-white hover:text-indigo-600 rounded-xl transition-all text-slate-400 underline font-bold text-xs">U</button>
                 <div className="w-px h-6 bg-slate-200 mx-1" />
                 <button className="p-2.5 hover:bg-white hover:text-indigo-600 rounded-xl transition-all text-slate-400 flex items-center gap-1.5 font-bold text-xs">
                    <Layout className="w-3.5 h-3.5" /> Görsel
                 </button>
                 <button className="p-2.5 hover:bg-white hover:text-indigo-600 rounded-xl transition-all text-slate-400 flex items-center gap-1.5 font-bold text-xs">
                    <Zap className="w-3.5 h-3.5" /> Video
                 </button>
                 <button className="p-2.5 hover:bg-white hover:text-indigo-600 rounded-xl transition-all text-slate-400 flex items-center gap-1.5 font-bold text-xs">
                    <PenTool className="w-3.5 h-3.5" /> İmza
                 </button>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">İÇERİK METNİ (Rich Text)</label>
                <div className="relative group">
                  <textarea 
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="w-full min-h-[500px] px-8 py-8 rounded-[2.5rem] border-2 border-slate-50 bg-slate-50 focus:bg-white focus:border-indigo-500 outline-none transition-all font-medium text-slate-700 leading-relaxed resize-none"
                    placeholder="Duyuru detaylarını buraya girin..."
                  ></textarea>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                     <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">VİDEO URL</label>
                     <input 
                        type="text" 
                        value={videoUrl}
                        onChange={(e) => setVideoUrl(e.target.value)}
                        className="w-full px-6 py-4 rounded-2xl border border-slate-100 bg-slate-50 text-sm font-medium"
                        placeholder="https://..."
                     />
                  </div>
                  <div className="space-y-2">
                     <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">EK DOSYALAR</label>
                     <div className="w-full px-6 py-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-between text-slate-400">
                        <span className="text-xs font-bold italic">Dosya seçin</span>
                        <Plus className="w-4 h-4" />
                     </div>
                  </div>
              </div>
            </div>
          </div>

          {/* Survey Section - Madde 3 */}
          {hasSurvey && (
            <div className="bg-white p-10 rounded-[3rem] border-2 border-indigo-100 shadow-xl space-y-6 animate-in zoom-in-95">
               <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                     <ListTodo className="w-5 h-5" />
                  </div>
                  <h3 className="font-black text-sm uppercase tracking-widest italic">Anket / Soru-Cevap (Opsiyonel)</h3>
               </div>
               <div className="space-y-4">
                  <div className="space-y-2">
                     <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Anket Sorusu</label>
                     <input 
                       type="text" 
                       value={surveyQuestion}
                       onChange={(e) => setSurveyQuestion(e.target.value)}
                       className="w-full px-6 py-4 rounded-2xl border-2 border-slate-50 bg-slate-50 focus:bg-white focus:border-indigo-500 outline-none transition-all font-bold text-sm"
                       placeholder="Örn: Bu etkinlik saati sizin için uygun mu?"
                     />
                  </div>
                  <div className="space-y-2">
                     <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Seçenekler (Her Satıra Bir Seçenek)</label>
                     <textarea 
                       value={surveyOptions}
                       onChange={(e) => setSurveyOptions(e.target.value)}
                       className="w-full h-32 px-6 py-4 rounded-2xl border-2 border-slate-50 bg-slate-50 focus:bg-white focus:border-indigo-500 outline-none transition-all font-bold text-sm resize-none"
                     ></textarea>
                  </div>
               </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-5 space-y-8">
          {/* AI Panel */}
          <div className="bg-gradient-to-br from-slate-900 to-indigo-950 p-8 rounded-[3rem] text-white shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform"></div>
            
            <div className="relative z-10 space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-400" />
                  <h3 className="font-black text-sm uppercase tracking-widest italic">AI Analizi</h3>
                </div>
                <div className="px-2 py-1 bg-white/10 rounded-lg text-[10px] font-black tracking-widest">v4.0</div>
              </div>

              {!aiScore ? (
                <div className="space-y-4">
                  <p className="text-slate-400 text-[11px] font-medium leading-relaxed italic">
                    İçeriği yayımlamadan önce kurumsal risk ve dil bilgisi taramasından geçirin.
                  </p>
                  <button 
                    onClick={handleAiCheck}
                    disabled={aiChecking || !content}
                    className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black rounded-2xl transition-all shadow-lg shadow-indigo-900/40 flex items-center justify-center gap-3 active:scale-95"
                  >
                    {aiChecking ? <Loader2 className="w-5 h-5 animate-spin" /> : <ShieldCheck className="w-5 h-5" />}
                    {aiChecking ? "TARANIYOR..." : "AI DENETİMİNİ BAŞLAT"}
                  </button>
                </div>
              ) : (
                <div className="animate-in zoom-in-95 duration-500 space-y-4">
                  <div className={clsx(
                    "p-5 rounded-2xl border-2 flex items-start gap-4",
                    aiScore === 'LOW' ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" :
                    aiScore === 'MEDIUM' ? "bg-amber-500/10 border-amber-500/30 text-amber-400" :
                    "bg-red-500/10 border-red-500/30 text-red-400"
                  )}>
                    {aiScore === 'LOW' ? <CheckCircle2 className="w-6 h-6 shrink-0" /> :
                     aiScore === 'MEDIUM' ? <Info className="w-6 h-6 shrink-0" /> :
                     <XCircle className="w-6 h-6 shrink-0" />}
                    <div>
                      <p className="text-xs font-black uppercase tracking-widest mb-1 italic">Analiz Sonucu</p>
                      <p className="text-[11px] font-medium leading-relaxed text-white/80 italic">{aiSummary}</p>
                    </div>
                  </div>
                  <button onClick={() => setAiScore(null)} className="text-[10px] font-black text-slate-400 hover:text-white uppercase tracking-widest w-full text-center py-2 transition-colors italic">
                    İÇERİĞİ DÜZENLE VE YENİDEN TARA
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* New Interactions - Madde 1, 3, 4, 5 & Stratejik 3 */}
          <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl space-y-4">
             <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2 italic">GELİŞMİŞ ÖZELLİKLER</h4>
             <div className="grid grid-cols-1 gap-3">
                {/* 1. Okuma Onayı */}
                <button 
                  onClick={() => setRequiresConfirmation(!requiresConfirmation)}
                  className={clsx(
                    "p-5 rounded-[2rem] border-2 transition-all flex items-center justify-between group",
                    requiresConfirmation ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-50 bg-slate-50 text-slate-400 hover:border-slate-200"
                  )}
                >
                   <div className="flex items-center gap-3">
                      <div className={clsx("p-2 rounded-xl", requiresConfirmation ? "bg-emerald-500 text-white" : "bg-white text-slate-400")}>
                         <ShieldCheck className="w-4 h-4" />
                      </div>
                      <div className="text-left">
                         <p className="text-[10px] font-black uppercase tracking-widest italic">Okudum Anladım Onayı</p>
                         <p className="text-[9px] font-medium opacity-60">Personelden teyit ve teyit maili istenir.</p>
                      </div>
                   </div>
                   <div className={clsx("w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all", requiresConfirmation ? "bg-emerald-500 border-emerald-500 shadow-lg shadow-emerald-200" : "border-slate-200")}>
                      {requiresConfirmation && <CheckCircle className="w-3 h-3 text-white" />}
                   </div>
                </button>

                {/* 3. Anket */}
                <button 
                  onClick={() => setHasSurvey(!hasSurvey)}
                  className={clsx(
                    "p-5 rounded-[2rem] border-2 transition-all flex items-center justify-between group",
                    hasSurvey ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-slate-50 bg-slate-50 text-slate-400 hover:border-slate-200"
                  )}
                >
                   <div className="flex items-center gap-3">
                      <div className={clsx("p-2 rounded-xl", hasSurvey ? "bg-indigo-500 text-white" : "bg-white text-slate-400")}>
                         <ListTodo className="w-4 h-4" />
                      </div>
                      <div className="text-left">
                         <p className="text-[10px] font-black uppercase tracking-widest italic">Anket Seçeneği</p>
                         <p className="text-[9px] font-medium opacity-60">Hızlı ve isteğe bağlı soru alanı ekle.</p>
                      </div>
                   </div>
                   <div className={clsx("w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all", hasSurvey ? "bg-indigo-500 border-indigo-500 shadow-lg shadow-indigo-200" : "border-slate-200")}>
                      {hasSurvey && <CheckCircle className="w-3 h-3 text-white" />}
                   </div>
                </button>

                {/* 4. Mobil Push */}
                <button 
                  onClick={() => setSendPushNotification(!sendPushNotification)}
                  className={clsx(
                    "p-5 rounded-[2rem] border-2 transition-all flex items-center justify-between group",
                    sendPushNotification ? "border-rose-500 bg-rose-50 text-rose-700" : "border-slate-50 bg-slate-50 text-slate-400 hover:border-slate-200"
                  )}
                >
                   <div className="flex items-center gap-3">
                      <div className={clsx("p-2 rounded-xl", sendPushNotification ? "bg-rose-500 text-white" : "bg-white text-slate-400")}>
                         <BellRing className="w-4 h-4" />
                      </div>
                      <div className="text-left">
                         <p className="text-[10px] font-black uppercase tracking-widest italic">Mobil Uygulama Bildirimi</p>
                         <p className="text-[9px] font-medium opacity-60">Anlık (Push) bildirim olarak gönder.</p>
                      </div>
                   </div>
                   <div className={clsx("w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all", sendPushNotification ? "bg-rose-500 border-rose-500 shadow-lg shadow-rose-200" : "border-slate-200")}>
                      {sendPushNotification && <CheckCircle className="w-3 h-3 text-white" />}
                   </div>
                </button>

                {/* 5. Slack/Teams */}
                <button 
                  onClick={() => setSendSlackTeams(!sendSlackTeams)}
                  className={clsx(
                    "p-5 rounded-[2rem] border-2 transition-all flex items-center justify-between group",
                    sendSlackTeams ? "border-slate-800 bg-slate-800 text-white" : "border-slate-50 bg-slate-50 text-slate-400 hover:border-slate-200"
                  )}
                >
                   <div className="flex items-center gap-3">
                      <div className={clsx("p-2 rounded-xl", sendSlackTeams ? "bg-white text-slate-800" : "bg-white text-slate-400")}>
                         <MessageCircle className="w-4 h-4" />
                      </div>
                      <div className="text-left">
                         <p className="text-[10px] font-black uppercase tracking-widest italic">Slack / Teams Entegrasyonu</p>
                         <p className="text-[9px] font-medium opacity-60">Kurumsal kanallara otomatik özet atar.</p>
                      </div>
                   </div>
                   <div className={clsx("w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all", sendSlackTeams ? "bg-white border-white shadow-lg" : "border-slate-200")}>
                      {sendSlackTeams && <CheckCircle className="w-3 h-3 text-slate-800" />}
                   </div>
                </button>

                {/* Strategic 3. Audio */}
                <button 
                  onClick={() => setHasAudio(!hasAudio)}
                  className={clsx(
                    "p-5 rounded-[2rem] border-2 transition-all flex items-center justify-between group",
                    hasAudio ? "border-amber-500 bg-amber-50 text-amber-700" : "border-slate-50 bg-slate-50 text-slate-400 hover:border-slate-200"
                  )}
                >
                   <div className="flex items-center gap-3">
                      <div className={clsx("p-2 rounded-xl", hasAudio ? "bg-amber-500 text-white" : "bg-white text-slate-400")}>
                         <Mic className="w-4 h-4" />
                      </div>
                      <div className="text-left">
                         <p className="text-[10px] font-black uppercase tracking-widest italic">Sesli Duyuru (Podcast Mode)</p>
                         <p className="text-[9px] font-medium opacity-60">AI metni profesyonel sese dönüştürür.</p>
                      </div>
                   </div>
                   <div className={clsx("w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all", hasAudio ? "bg-amber-500 border-amber-500 shadow-lg shadow-amber-200" : "border-slate-200")}>
                      {hasAudio && <CheckCircle className="w-3 h-3 text-white" />}
                   </div>
                </button>
             </div>
          </div>

          {/* Standard Settings */}
          <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl space-y-8">
            <div className="space-y-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2 ml-2">
                  <Hash className="w-4 h-4 text-slate-400" />
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Kategori</label>
                </div>
                <select 
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-6 py-4 rounded-2xl border-2 border-slate-50 bg-slate-50 focus:bg-white focus:border-indigo-500 outline-none transition-all font-bold text-sm italic"
                >
                  <option value="GENERAL">GENEL</option>
                  <option value="HR">İK & PERSONEL</option>
                  <option value="TECHNICAL">TEKNİK DUYURU</option>
                  <option value="CELEBRATION">KUTLAMA / ETKİNLİK</option>
                  <option value="CRITICAL">KRİTİK BİLGİLENDİRME</option>
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4">
                 <button 
                   onClick={() => setIsPinned(!isPinned)}
                   className={clsx(
                     "p-5 rounded-2xl border-2 transition-all flex items-center justify-between",
                     isPinned ? "border-amber-500 bg-amber-50 text-amber-700" : "border-slate-50 bg-slate-50 text-slate-400 hover:border-slate-200"
                   )}
                 >
                    <div className="flex items-center gap-3">
                       <Star className={clsx("w-5 h-5", isPinned ? "fill-amber-500" : "")} />
                       <span className="text-[10px] font-black uppercase tracking-widest italic">Sabitle</span>
                    </div>
                    {isPinned && <CheckCircle className="w-4 h-4" />}
                 </button>

                 <div className="space-y-3">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2 italic">Aciliyet</label>
                    <div className="grid grid-cols-2 gap-2">
                       {['NORMAL', 'URGENT'].map(p => (
                         <button
                           key={p}
                           onClick={() => setPriority(p)}
                           className={clsx(
                             "py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border-2 italic",
                             priority === p ? "bg-slate-900 text-white border-slate-900 shadow-lg" : "bg-slate-50 text-slate-400 border-transparent hover:border-slate-200"
                           )}
                         >
                           {p === 'NORMAL' ? 'STANDART' : 'KRİTİK'}
                         </button>
                       ))}
                    </div>
                 </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-2 ml-2">
                  <Target className="w-4 h-4 text-slate-400" />
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Hedef Kitle</label>
                </div>
                <select 
                  value={targetType}
                  onChange={(e) => setTargetType(e.target.value)}
                  className="w-full px-6 py-4 rounded-2xl border-2 border-slate-50 bg-slate-50 focus:bg-white focus:border-indigo-500 outline-none transition-all font-bold text-sm italic"
                >
                  <option value="ALL">Tüm Şirket</option>
                  <option value="DEPARTMENTS">Departman Bazlı</option>
                  <option value="BRANCHES">Şube Bazlı</option>
                  <option value="ROLES">Rol Bazlı</option>
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="space-y-2">
                    <div className="flex items-center gap-2 ml-2">
                       <Calendar className="w-3.5 h-3.5 text-slate-400" />
                       <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest italic">Yayın Planı</label>
                    </div>
                    <input 
                       type="datetime-local" 
                       value={scheduledDate}
                       onChange={(e) => setScheduledDate(e.target.value)}
                       className="w-full px-4 py-3 rounded-xl border border-slate-100 bg-slate-50 text-[11px] font-bold"
                    />
                 </div>
                 <div className="space-y-2">
                    <div className="flex items-center gap-2 ml-2">
                       <Clock className="w-3.5 h-3.5 text-slate-400" />
                       <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest italic">Bitiş Tarihi</label>
                    </div>
                    <input 
                       type="datetime-local" 
                       value={expiryDate}
                       onChange={(e) => setExpiryDate(e.target.value)}
                       className="w-full px-4 py-3 rounded-xl border border-slate-100 bg-slate-50 text-[11px] font-bold"
                    />
                 </div>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-8 border-t border-slate-50 space-y-3">
              <button 
                onClick={() => handleSave('PUBLISHED')}
                disabled={saving || !aiScore}
                className={clsx(
                  "w-full py-5 rounded-3xl font-black text-sm transition-all flex items-center justify-center gap-3 shadow-xl active:scale-95 uppercase tracking-widest italic",
                  !aiScore ? "bg-slate-100 text-slate-400 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-100"
                )}
              >
                <Send className="w-5 h-5" />
                {aiScore === 'VERY_HIGH' ? 'ONAYA GÖNDER' : (scheduledDate ? 'PLANLA' : 'ŞİMDİ YAYIMLA')}
              </button>
              <button 
                onClick={() => handleSave('DRAFT')}
                disabled={saving}
                className="w-full py-4 bg-white hover:bg-slate-50 text-slate-600 font-black text-sm rounded-3xl transition-all border border-slate-100 active:scale-95 uppercase tracking-widest italic"
              >
                TASLAK KAYDET
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
