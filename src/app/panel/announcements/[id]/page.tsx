"use client";

import { useEffect, useState, useRef } from "react";
import { Megaphone, Clock, User, AlertTriangle, ArrowLeft, PenTool, CheckCircle2, Star, MessageSquare, Eye, Send, Download, Play, FileText, Mic, ListTodo, ShieldCheck, CheckCircle } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { clsx } from "clsx";
import { useSession } from "next-auth/react";
import { toast } from "react-hot-toast";

export default function AnnouncementDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const { data: session } = useSession();
  
  const [announcement, setAnnouncement] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [startTime] = useState(Date.now());
  
  // Interactions
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [stats, setStats] = useState<any>(null);
  const [showStats, setShowStats] = useState(false);
  
  // New States
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [surveyAnswer, setSurveyAnswer] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;

  const isAdmin = session?.user?.role === "SUPER_ADMIN" || session?.user?.role === "COMPANY_ADMIN";

  useEffect(() => {
    fetchDetail();
    fetchComments();
    if (isAdmin) fetchStats();
    
    return () => {
       const durationSeconds = Math.round((Date.now() - startTime) / 1000);
       fetch(`/api/announcements/${id}/log`, {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ durationSeconds: durationSeconds, versionRead: 1 }), 
         keepalive: true 
       }).catch(() => {});
       if (synth) synth.cancel();
    };
  }, [id]);

  const fetchDetail = async () => {
    try {
      const res = await fetch(`/api/announcements/${id}`);
      if (res.ok) {
        const data = await res.json();
        setAnnouncement(data.data);
        // Check if user already confirmed
        const userLog = data.data.logs?.find((l: any) => l.userId === session?.user?.id);
        if (userLog?.isConfirmed) setIsConfirmed(true);
        if (userLog?.surveyResponse) setSurveyAnswer(userLog.surveyResponse);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchComments = async () => {
    const res = await fetch(`/api/announcements/${id}/comment`);
    if (res.ok) {
      const data = await res.json();
      setComments(data.data);
    }
  };

  const fetchStats = async () => {
    const res = await fetch(`/api/announcements/${id}/stats`);
    if (res.ok) {
      const data = await res.json();
      setStats(data.data);
    }
  };

  const handleLike = async () => {
    const res = await fetch(`/api/announcements/${id}/like`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setAnnouncement({ 
        ...announcement, 
        isLiked: data.liked, 
        _count: { 
          ...announcement._count, 
          likes: data.liked ? announcement._count.likes + 1 : announcement._count.likes - 1 
        } 
      });
    }
  };

  const handleConfirm = async () => {
    const res = await fetch(`/api/announcements/${id}/confirm`, { method: 'POST' });
    if (res.ok) {
      setIsConfirmed(true);
      toast.success("Duyuru okundu olarak onaylandı ve teyit maili gönderildi.");
    }
  };

  const handleSurveySubmit = async (answer: string) => {
    setSurveyAnswer(answer);
    const res = await fetch(`/api/announcements/${id}/survey`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ response: answer })
    });
    if (res.ok) {
      toast.success("Yanıtınız kaydedildi.");
    }
  };

  const toggleSpeech = () => {
    if (!synth) return;
    if (isSpeaking) {
      synth.cancel();
      setIsSpeaking(false);
    } else {
      const utterance = new SpeechSynthesisUtterance(announcement.title + ". " + announcement.content.replace(/<[^>]*>/g, ''));
      utterance.lang = 'tr-TR';
      utterance.onend = () => setIsSpeaking(false);
      synth.speak(utterance);
      setIsSpeaking(true);
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) return;
    const res = await fetch(`/api/announcements/${id}/comment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: newComment })
    });
    if (res.ok) {
      const data = await res.json();
      setComments([...comments, data.data]);
      setNewComment("");
      setAnnouncement({ 
        ...announcement, 
        _count: { 
          ...announcement._count, 
          comments: announcement._count.comments + 1 
        } 
      });
    }
  };

  if (loading) {
     return (
       <div className="flex flex-col items-center justify-center py-40 gap-4">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 font-black text-[10px] tracking-widest uppercase italic">İçerik Hazırlanıyor</p>
       </div>
     );
  }

  if (!announcement) return null;

  const surveyOptions = JSON.parse(announcement.surveyOptions || "[]");

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-700 pb-20">
       <div className="flex items-center justify-between">
          <Link href="/panel/announcements" className="inline-flex items-center gap-2 text-slate-400 hover:text-indigo-600 transition-all font-black text-xs uppercase tracking-widest group">
            <div className="p-2 bg-white rounded-xl shadow-sm border border-slate-100 group-hover:border-indigo-200 group-hover:bg-indigo-50">
              <ArrowLeft className="w-4 h-4" />
            </div>
            Akışa Dön
          </Link>

          <div className="flex items-center gap-3">
             {announcement.hasAudio && (
                <button 
                  onClick={toggleSpeech}
                  className={clsx(
                    "flex items-center gap-2 px-6 py-2.5 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all active:scale-95",
                    isSpeaking ? "bg-amber-100 text-amber-600 border border-amber-200" : "bg-white text-slate-400 border border-slate-100 hover:bg-slate-50"
                  )}
                >
                   {isSpeaking ? <Zap className="w-4 h-4 animate-pulse" /> : <Mic className="w-4 h-4" />}
                   {isSpeaking ? 'SESLİ OKUMA DURDUR' : 'SESLİ DİNLE'}
                </button>
             )}
          </div>
       </div>

       <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-8">
             <div className="bg-white rounded-[3.5rem] border border-slate-100 overflow-hidden shadow-xl">
                <div className={clsx(
                  "p-10 border-b relative overflow-hidden",
                  announcement.priority === 'URGENT' ? 'bg-rose-50 border-rose-100' : 'bg-slate-50 border-slate-100'
                )}>
                   {announcement.isPinned && (
                      <div className="absolute top-0 right-0 p-4">
                         <Star className="w-6 h-6 text-amber-500 fill-amber-500" />
                      </div>
                   )}
                   
                   <div className="flex flex-wrap items-center gap-3 mb-6">
                     <span className="px-4 py-1.5 bg-white rounded-xl text-[9px] font-black uppercase italic tracking-widest border border-slate-200 text-slate-500 shadow-sm">
                        {announcement.category || 'GENEL'}
                     </span>
                     {announcement.priority === 'URGENT' && (
                       <span className="flex items-center gap-1.5 text-white font-black bg-rose-500 px-4 py-1.5 rounded-xl text-[9px] uppercase italic tracking-widest shadow-lg shadow-rose-200">
                         <AlertTriangle className="w-3.5 h-3.5" /> ACİL / KRİTİK
                       </span>
                     )}
                     <span className="flex items-center gap-1.5 text-slate-500 bg-white px-4 py-1.5 rounded-xl text-[9px] uppercase italic tracking-widest border border-slate-200 font-black">
                       <Clock className="w-3.5 h-3.5" /> 
                       {format(new Date(announcement.createdAt), 'dd MMMM yyyy', { locale: tr })}
                     </span>
                   </div>

                   <h1 className="text-4xl font-black text-slate-900 tracking-tight leading-tight italic uppercase">
                     {announcement.title}
                   </h1>
                </div>

                <div className="p-12 space-y-8">
                   {/* Video Player Placeholder */}
                   {announcement.videoUrl && (
                      <div className="aspect-video bg-slate-900 rounded-[2.5rem] flex flex-col items-center justify-center text-white gap-4 group cursor-pointer overflow-hidden relative">
                         <Play className="w-16 h-16 text-indigo-500 group-hover:scale-110 transition-transform" />
                         <span className="text-xs font-black uppercase tracking-widest">Video İçeriği Başlat</span>
                         <div className="absolute bottom-4 left-4 right-4 h-1 bg-white/20 rounded-full">
                            <div className="w-1/3 h-full bg-indigo-500 rounded-full" />
                         </div>
                      </div>
                   )}

                   <div 
                     className="prose prose-slate max-w-none text-lg text-slate-700 font-medium leading-relaxed"
                     dangerouslySetInnerHTML={{ __html: announcement.content }}
                   />

                   {/* Survey Section */}
                   {announcement.hasSurvey && (
                      <div className="pt-10 border-t border-slate-50 space-y-6">
                         <div className="flex items-center gap-3">
                            <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                               <ListTodo className="w-4 h-4" />
                            </div>
                            <h4 className="text-[10px] font-black text-slate-800 uppercase tracking-widest">ANKET / GERİ BİLDİRİM</h4>
                         </div>
                         <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100 space-y-4">
                            <p className="text-sm font-black text-slate-700 uppercase italic mb-2">{announcement.surveyQuestion || 'Bu duyuru hakkında ne düşünüyorsunuz?'}</p>
                            <div className="flex flex-wrap gap-3">
                               {surveyOptions.map((opt: string) => (
                                  <button
                                    key={opt}
                                    onClick={() => handleSurveySubmit(opt)}
                                    className={clsx(
                                      "px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 border-2",
                                      surveyAnswer === opt ? "bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-100" : "bg-white text-slate-400 border-transparent hover:border-indigo-100"
                                    )}
                                  >
                                     {opt}
                                  </button>
                               ))}
                            </div>
                            <p className="text-[9px] text-slate-400 font-medium italic mt-2">* Katılım zorunlu değildir.</p>
                         </div>
                      </div>
                   )}

                   {/* Confirmation Area */}
                   {announcement.requiresConfirmation && (
                      <div className="pt-10 border-t border-slate-50">
                         <div className={clsx(
                            "p-10 rounded-[3rem] border-2 flex flex-col items-center gap-6 text-center transition-all",
                            isConfirmed ? "bg-emerald-50 border-emerald-100" : "bg-indigo-50 border-indigo-100"
                         )}>
                            <div className={clsx("p-4 rounded-3xl", isConfirmed ? "bg-emerald-500 text-white" : "bg-indigo-600 text-white")}>
                               {isConfirmed ? <CheckCircle className="w-8 h-8" /> : <ShieldCheck className="w-8 h-8" />}
                            </div>
                            <div>
                               <h3 className={clsx("text-xl font-black italic uppercase mb-2", isConfirmed ? "text-emerald-800" : "text-indigo-900")}>
                                  {isConfirmed ? 'DUYURU ONAYLANDI' : 'OKUMA ONAYI GEREKLİ'}
                               </h3>
                               <p className="text-xs text-slate-500 font-medium leading-relaxed max-w-md">
                                  {isConfirmed 
                                    ? 'Bu duyuruyu okuduğunuzu ve anladığınızı onayladınız. Teyit maili tarafınıza ve ilgili birime iletilmiştir.' 
                                    : 'Bu duyuru kurumsal protokol gereği okuma onayı gerektirmektedir. Lütfen içeriği anladığınızı onaylayın.'}
                               </p>
                            </div>
                            {!isConfirmed && (
                               <button 
                                 onClick={handleConfirm}
                                 className="px-10 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-2xl shadow-xl shadow-indigo-100 transition-all active:scale-95 text-xs uppercase tracking-widest"
                               >
                                  OKUDUM, ANLADIM
                               </button>
                            )}
                         </div>
                      </div>
                   )}

                   {/* Attachments */}
                   {announcement.attachments && JSON.parse(announcement.attachments).length > 0 && (
                      <div className="pt-8 border-t border-slate-50 space-y-4">
                         <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">EK DOSYALAR</h4>
                         <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {JSON.parse(announcement.attachments).map((file: any, idx: number) => (
                               <div key={idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between group hover:border-indigo-200 transition-all cursor-pointer">
                                  <div className="flex items-center gap-3">
                                     <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-indigo-500 shadow-sm">
                                        <FileText className="w-5 h-5" />
                                     </div>
                                     <div className="overflow-hidden">
                                        <p className="text-xs font-black text-slate-800 uppercase italic truncate">{file.name || 'Döküman'}</p>
                                        <p className="text-[9px] font-black text-slate-400 uppercase italic">PDF • 2.4 MB</p>
                                     </div>
                                  </div>
                                  <Download className="w-4 h-4 text-slate-300 group-hover:text-indigo-500 transition-colors" />
                               </div>
                            ))}
                         </div>
                      </div>
                   )}
                </div>

                <div className="bg-slate-50 p-6 border-t border-slate-100 flex items-center justify-between">
                   <div className="flex items-center gap-6">
                      <button 
                        onClick={handleLike}
                        className={clsx(
                          "flex items-center gap-2 px-4 py-2 rounded-xl transition-all font-black text-[10px] uppercase italic tracking-widest active:scale-95",
                          announcement.isLiked ? "bg-amber-100 text-amber-600 border border-amber-200" : "bg-white text-slate-400 border border-slate-100 hover:text-amber-500"
                        )}
                      >
                         <Star className={clsx("w-4 h-4", announcement.isLiked ? "fill-amber-500" : "")} />
                         {announcement._count?.likes || 0} BEĞENİ
                      </button>
                      <div className="flex items-center gap-2 text-slate-400 font-black text-[10px] uppercase italic tracking-widest">
                         <MessageSquare className="w-4 h-4" />
                         {announcement._count?.comments || 0} YORUM
                      </div>
                   </div>
                   <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase italic">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      OKUNDU OLARAK KAYDEDİLDİ
                   </div>
                </div>
             </div>

             {/* Comments Section */}
             <div className="bg-white rounded-[3rem] border border-slate-100 shadow-xl p-10 space-y-8">
                <h3 className="text-xl font-black text-slate-900 uppercase italic tracking-tight">YORUMLAR</h3>
                
                <div className="space-y-6">
                   {comments.map((comment, idx) => (
                      <div key={idx} className="flex gap-4 group">
                         <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center shrink-0 text-indigo-500 font-black italic text-xs">
                            {comment.user.firstName[0]}{comment.user.lastName[0]}
                         </div>
                         <div className="space-y-1">
                            <div className="flex items-center gap-3">
                               <span className="font-black text-[11px] text-slate-800 uppercase italic">{comment.user.firstName} {comment.user.lastName}</span>
                               <span className="text-[9px] font-black text-slate-300 uppercase italic">{format(new Date(comment.createdAt), 'dd.MM.yyyy HH:mm')}</span>
                            </div>
                            <p className="text-sm text-slate-600 font-medium leading-relaxed">{comment.content}</p>
                         </div>
                      </div>
                   ))}
                </div>

                <div className="pt-6 border-t border-slate-50 flex gap-4">
                   <input 
                      type="text" 
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                      placeholder="Düşüncelerini paylaş..."
                      className="flex-1 px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:border-indigo-500 transition-all text-sm font-medium"
                   />
                   <button 
                     onClick={handleAddComment}
                     className="p-4 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 transition-all active:scale-95"
                   >
                      <Send className="w-5 h-5" />
                   </button>
                </div>
             </div>
          </div>

          {/* Sidebar - Stats */}
          <div className="lg:col-span-4 space-y-8">
             {isAdmin && (
                <div className="bg-gradient-to-br from-indigo-600 to-violet-700 p-8 rounded-[3rem] text-white shadow-2xl space-y-8 relative overflow-hidden group">
                   <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-1000"></div>
                   
                   <div className="relative z-10 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                         <Eye className="w-5 h-5 text-indigo-200" />
                         <h3 className="font-black text-xs uppercase tracking-widest">OKUNMA İSTATİSTİĞİ</h3>
                      </div>
                      <button 
                        onClick={() => setShowStats(!showStats)}
                        className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-[9px] font-black uppercase italic transition-all"
                      >
                         {showStats ? 'ÖZETİ GÖR' : 'DETAYLI ANALİZ'}
                      </button>
                   </div>

                   {!showStats ? (
                      <div className="relative z-10 grid grid-cols-2 gap-4">
                         <div className="bg-white/10 p-5 rounded-3xl border border-white/10">
                            <p className="text-3xl font-black italic">{stats?.readUsersCount || 0}</p>
                            <p className="text-[9px] font-black text-indigo-200 uppercase tracking-widest mt-1">TOPLAM OKUNMA</p>
                         </div>
                         <div className="bg-white/10 p-5 rounded-3xl border border-white/10">
                            <p className="text-3xl font-black italic">{stats?.confirmedCount || 0}</p>
                            <p className="text-[9px] font-black text-indigo-200 uppercase tracking-widest mt-1">ONAY VERENLER</p>
                         </div>
                      </div>
                   ) : (
                      <div className="relative z-10 space-y-3 max-h-[400px] overflow-y-auto no-scrollbar">
                         {stats?.logs.map((log: any, idx: number) => (
                            <div key={idx} className="flex items-center justify-between p-3 bg-white/10 rounded-2xl border border-white/5">
                               <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-black">
                                     {log.user.firstName[0]}
                                  </div>
                                  <div>
                                     <p className="text-[10px] font-black italic uppercase leading-none">{log.user.firstName} {log.user.lastName}</p>
                                     <p className="text-[8px] font-black text-indigo-200 uppercase mt-1 italic">{format(new Date(log.readAt || log.createdAt), 'dd MMM HH:mm', { locale: tr })}</p>
                                  </div>
                               </div>
                               <div className={clsx(
                                 "text-[9px] font-black italic px-2 py-1 rounded-lg",
                                 log.isConfirmed ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"
                               )}>
                                  {log.isConfirmed ? 'ONAYLADI' : 'OKUDU'}
                               </div>
                            </div>
                         ))}
                      </div>
                   )}
                </div>
             )}

             <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl space-y-6">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">PAYLAŞIM BİLGİSİ</h4>
                <div className="space-y-4">
                   <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                      <div className="flex items-center gap-3">
                         <User className="w-4 h-4 text-slate-400" />
                         <span className="text-[10px] font-black text-slate-600 uppercase italic">YAYINLAYAN</span>
                      </div>
                      <span className="text-[10px] font-black text-indigo-600 uppercase italic">YÖNETİM</span>
                   </div>
                   <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                      <div className="flex items-center gap-3">
                         <PenTool className="w-4 h-4 text-slate-400" />
                         <span className="text-[10px] font-black text-slate-600 uppercase italic">VERSİYON</span>
                      </div>
                      <span className="text-[10px] font-black text-indigo-600 uppercase italic">v{announcement.version}.0</span>
                   </div>
                </div>
             </div>
          </div>
       </div>
    </div>
  );
}
