"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { 
  Bell, CheckCircle2, AlertCircle, 
  Clock, ArrowRight, Trash2, 
  Mail, MessageSquare, Info,
  Filter, Search
} from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { toast } from "sonner";
import { clsx } from "clsx";
import { useRouter } from "next/navigation";

export default function NotificationsPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("all");

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) setNotifications(await res.json());
    } catch (error) {
      toast.error("Bildirimler yüklenemedi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session) fetchNotifications();
  }, [session]);

  const markAsRead = async (id: string) => {
    try {
      await fetch(`/api/notifications/${id}/read`, { method: "POST" });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const deleteNotification = async (id: string) => {
    try {
      await fetch(`/api/notifications/${id}`, { method: "DELETE" });
      setNotifications(prev => prev.filter(n => n.id !== id));
      toast.success("Bildirim silindi");
    } catch (err) {
      toast.error("Silinemedi");
    }
  };

  const filteredNotifications = notifications.filter(n => {
    if (activeFilter === "unread") return !n.isRead;
    if (activeFilter === "read") return n.isRead;
    return true;
  });

  if (loading) return <div className="p-20 text-center font-black animate-pulse text-slate-400">YÜKLENİYOR...</div>;

  return (
    <div className="max-w-4xl mx-auto p-8 space-y-10 pb-32">
       <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
             <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase italic flex items-center gap-4">
                MERKEZİ <span className="text-indigo-600">İLETİŞİM HATTI</span>
             </h1>
             <p className="text-slate-500 font-medium text-sm italic tracking-tight">Tüm onaylar, görevler ve sistem uyarıları tek bir merkezde.</p>
          </div>
          
          <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200/50">
             {["all", "unread", "read"].map((f) => (
               <button 
                 key={f}
                 onClick={() => setActiveFilter(f)}
                 className={clsx(
                   "px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all italic",
                   activeFilter === f ? "bg-white text-indigo-600 shadow-lg shadow-indigo-500/10" : "text-slate-400 hover:text-slate-600"
                 )}
               >
                 {f === "all" ? "TÜMÜ" : f === "unread" ? "OKUNMAMIŞ" : "OKUNANLAR"}
               </button>
             ))}
          </div>
       </div>

       <div className="space-y-4">
          {filteredNotifications.length === 0 ? (
            <div className="py-32 text-center bg-white rounded-[3rem] border border-dashed border-slate-200">
               <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Bell className="w-10 h-10 text-slate-200" />
               </div>
               <h3 className="text-xl font-black text-slate-300 uppercase italic">Henüz bildirim yok</h3>
               <p className="text-slate-400 text-sm mt-2 italic font-medium">Burası biraz sessiz, yeni bir gelişme olduğunda size haber vereceğiz.</p>
            </div>
          ) : (
            filteredNotifications.map((notif) => (
              <div 
                key={notif.id}
                onClick={() => {
                  markAsRead(notif.id);
                  if (notif.link) router.push(notif.link);
                }}
                className={clsx(
                  "group relative p-8 bg-white border border-slate-200/60 rounded-[2.5rem] hover:shadow-2xl hover:shadow-indigo-500/5 hover:border-indigo-200 transition-all cursor-pointer overflow-hidden",
                  !notif.isRead && "border-l-4 border-l-indigo-600"
                )}
              >
                 {!notif.isRead && (
                   <div className="absolute top-8 right-8 w-3 h-3 bg-indigo-600 rounded-full animate-pulse" />
                 )}

                 <div className="flex items-start gap-6">
                    <div className={clsx(
                      "w-16 h-16 rounded-3xl flex items-center justify-center shrink-0 shadow-inner",
                      notif.type === "ALERT" ? "bg-red-50 text-red-600" :
                      notif.type === "SUCCESS" ? "bg-emerald-50 text-emerald-600" :
                      "bg-indigo-50 text-indigo-600"
                    )}>
                       {notif.type === "ALERT" ? <AlertCircle className="w-7 h-7" /> :
                        notif.type === "SUCCESS" ? <CheckCircle2 className="w-7 h-7" /> :
                        <Info className="w-7 h-7" />}
                    </div>

                    <div className="flex-1 space-y-2">
                       <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic">{notif.category || "SİSTEM BİLDİRİMİ"}</span>
                          <span className="text-[10px] font-bold text-slate-300 italic">{format(new Date(notif.createdAt), "HH:mm", { locale: tr })}</span>
                       </div>
                       <h3 className="text-lg font-black text-slate-900 uppercase italic tracking-tight leading-tight group-hover:text-indigo-600 transition-colors">{notif.title}</h3>
                       <p className="text-slate-500 text-sm font-medium italic leading-relaxed">{notif.content}</p>
                       
                       <div className="flex items-center justify-between pt-4">
                          <div className="flex items-center gap-2 text-indigo-600 font-black text-[10px] uppercase italic">
                             DETAYLARI GÖR <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                          </div>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteNotification(notif.id);
                            }}
                            className="p-2 text-slate-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                          >
                             <Trash2 className="w-4 h-4" />
                          </button>
                       </div>
                    </div>
                 </div>
              </div>
            ))
          )}
       </div>
    </div>
  );
}
