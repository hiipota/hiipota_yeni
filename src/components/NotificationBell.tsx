"use client";

import { useState, useEffect, useRef } from "react";
import { Bell, CheckCircle2, AlertTriangle, Info, Clock, ExternalLink, Check, X, ArrowRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { tr } from "date-fns/locale";
import Link from "next/link";
import { clsx } from "clsx";
import { toast } from "sonner";

export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000); // Poll every minute
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
        setUnreadCount(data.filter((n: any) => !n.isRead).length);
      }
    } catch (e) {}
  };

  const markAllAsRead = async () => {
    try {
      const unreadIds = notifications.filter(n => !n.isRead).map(n => n.id);
      if (unreadIds.length === 0) return;

      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: unreadIds })
      });
      setUnreadCount(0);
      setNotifications(notifications.map(n => ({ ...n, isRead: true })));
    } catch (e) {}
  };

  const markAsRead = async (id: string) => {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [id] })
      });
      setUnreadCount(prev => Math.max(0, prev - 1));
      setNotifications(notifications.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch (e) {}
  };

  const handleAction = async (id: string, action: 'APPROVE' | 'REJECT', category: string, targetId: string) => {
    setProcessingId(id);
    try {
      // Bu kısım simülasyondur, gerçek projede ilgili modülün API'sine gider
      const endpoint = category === 'LEAVE' ? '/api/leave/approvals' : '/api/expense/approvals';
      
      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: targetId, status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED' })
      });

      if (res.ok) {
        toast.success(action === 'APPROVE' ? "İşlem başarıyla onaylandı" : "İşlem reddedildi");
        markAsRead(id);
        // Bildirimi listeden kaldır veya "İşlem Yapıldı" olarak işaretle
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, type: 'SUCCESS', content: `İşlem ${action === 'APPROVE' ? 'Onaylandı' : 'Reddedildi'}`, hasAction: false } : n));
      } else {
        toast.error("İşlem sırasında bir hata oluştu");
      }
    } catch (e) {
      toast.error("Bağlantı hatası");
    } finally {
      setProcessingId(null);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "SUCCESS": return <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-500" />;
      case "WARNING": return <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500" />;
      case "ERROR": return <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-red-500" />;
      case "ACTION": return <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-500 animate-pulse" />;
      default: return <Info className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500" />;
    }
  };

  return (
    <div className="relative" ref={bellRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-10 h-10 flex items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/10 hover:scale-[1.03] hover:-translate-y-0.5 hover:shadow-sm active:scale-95 transition-all duration-300 ease-out text-slate-600 dark:text-slate-300 bg-transparent relative group shrink-0"
      >
        <Bell className={clsx("w-4 h-4 sm:w-5 sm:h-5 transition-transform group-hover:rotate-12", unreadCount > 0 && "text-indigo-600 dark:text-indigo-400")} />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 -mr-1 -mt-1 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-4 w-4 bg-rose-500 border-2 border-white dark:border-slate-800 text-[8px] font-black text-white items-center justify-center">
              {unreadCount}
            </span>
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute top-16 right-0 w-[400px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-100 dark:border-white/10 shadow-2xl rounded-xl overflow-hidden z-[100] animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="p-6 border-b border-slate-50 dark:border-white/5 flex items-center justify-between bg-slate-50/50 dark:bg-white/5">
            <div>
              <h3 className="font-black text-slate-900 dark:text-white text-base uppercase tracking-tighter italic">Bildirim Merkezi</h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">SİZE ÖZEL GÜNCELLEMELER</p>
            </div>
            {unreadCount > 0 && (
              <button 
                onClick={markAllAsRead}
                className="px-4 py-2 bg-indigo-50 dark:bg-indigo-500/10 text-[9px] font-black text-indigo-600 dark:text-indigo-400 rounded-xl hover:bg-indigo-600 hover:text-white transition-all uppercase italic"
              >
                HEPSİNİ OKU
              </button>
            )}
          </div>

          <div className="max-h-[500px] overflow-y-auto scrollbar-hide">
            {notifications.length > 0 ? (
              notifications.map((n) => (
                <div 
                  key={n.id}
                  onClick={() => !n.isRead && markAsRead(n.id)}
                  className={clsx(
                    "p-6 border-b border-slate-50 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-white/10 hover:scale-[1.03] hover:-translate-y-0.5 hover:shadow-sm active:scale-95 transition-all duration-300 ease-out cursor-pointer relative group/item",
                    !n.isRead && "bg-indigo-50/20 dark:bg-indigo-500/5"
                  )}
                >
                  {!n.isRead && (
                    <div className="absolute left-0 top-6 bottom-6 w-1 bg-indigo-600 rounded-r-full" />
                  )}
                  <div className="flex gap-4">
                    <div className={clsx(
                      "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-inner group-hover/item:scale-110 transition-transform",
                      n.type === 'ACTION' ? 'bg-indigo-50 dark:bg-indigo-500/10' : 'bg-slate-50 dark:bg-white/5'
                    )}>
                      {getTypeIcon(n.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className={clsx(
                          "text-xs font-black uppercase italic tracking-tight",
                          n.isRead ? "text-slate-500" : "text-slate-900 dark:text-white"
                        )}>
                          {n.title}
                        </p>
                        <div className="flex items-center gap-1.5 text-[9px] font-bold text-slate-400 uppercase italic">
                          <Clock className="w-3 h-3" />
                          {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true, locale: tr })}
                        </div>
                      </div>
                      
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                        {n.content}
                      </p>

                      {/* Action Buttons for specific types */}
                      {n.hasAction && (
                        <div className="flex items-center gap-2 mt-4">
                          <button 
                            disabled={processingId === n.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAction(n.id, 'APPROVE', n.category, n.targetId);
                            }}
                            className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-[9px] font-black uppercase italic shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2"
                          >
                            <Check className="w-3.5 h-3.5" /> ONAYLA
                          </button>
                          <button 
                            disabled={processingId === n.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAction(n.id, 'REJECT', n.category, n.targetId);
                            }}
                            className="flex-1 py-2.5 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-xl text-[9px] font-black uppercase italic border border-rose-100 dark:border-rose-500/20 hover:bg-rose-600 hover:text-white transition-all flex items-center justify-center gap-2"
                          >
                            <X className="w-3.5 h-3.5" /> REDDET
                          </button>
                        </div>
                      )}

                      {n.link && !n.hasAction && (
                        <Link 
                          href={n.link}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-2 mt-3 text-[10px] font-black text-indigo-600 dark:text-indigo-400 hover:gap-3 transition-all uppercase italic"
                        >
                          DETAYLARI GÖR <ArrowRight className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-20 text-center space-y-4">
                <div className="w-20 h-20 bg-slate-50 dark:bg-white/5 rounded-[2rem] flex items-center justify-center mx-auto shadow-inner">
                  <Bell className="w-8 h-8 text-slate-200 dark:text-slate-800" />
                </div>
                <div>
                  <p className="text-sm font-black text-slate-400 uppercase italic tracking-widest">Bildiriminiz Bulunmuyor</p>
                  <p className="text-[10px] text-slate-400 font-bold mt-1">HER ŞEY YOLUNDA GÖRÜNÜYOR</p>
                </div>
              </div>
            )}
          </div>

          <div className="p-6 border-t border-slate-50 dark:border-white/5 bg-slate-50/50 dark:bg-white/5 flex flex-col gap-3 items-center justify-center">
             <button className="text-[10px] font-black text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all tracking-[0.2em] uppercase italic flex items-center justify-center gap-2 mx-auto">
                TÜM BİLDİRİMLERİ YÖNET <ExternalLink className="w-3 h-3" />
             </button>
             <button 
               onClick={async (e) => {
                 e.stopPropagation();
                 try {
                   const res = await fetch("/api/notifications/simulate");
                   if (res.ok) {
                     toast.success("Simülasyon bildirimleri oluşturuldu!");
                     fetchNotifications();
                   }
                 } catch (err) {
                   toast.error("Simülasyon başarısız.");
                 }
               }}
               className="text-[9px] font-black text-indigo-400 hover:text-indigo-600 transition-all uppercase italic"
             >
               [ TEST AMAÇLI BİLDİRİM SİMÜLE ET ]
             </button>
          </div>
        </div>
      )}
    </div>
  );
}


