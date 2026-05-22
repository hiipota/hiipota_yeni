"use client";

import { useEffect, useState } from "react";
import { Mail, Smartphone, X, Bell, ExternalLink, Send } from "lucide-react";
import { clsx } from "clsx";

export default function NotificationSimulator() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [lastCount, setLastCount] = useState(0);

  useEffect(() => {
    const interval = setInterval(fetchNotifications, 5000); // 5 saniyede bir kontrol et
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/performance/360/cron?simulate_only=true");
      // Not: Bu API gerçek cron'u tetikler, biz sadece son gönderilenleri çekmek için kullanabiliriz.
      // Şimdilik simülasyon amacıyla EvalNotificationQueue'dan status=SENT olanları çekelim.
      // Ama burada sadece "yeni" olanları toast olarak göstermek daha WOW olur.
    } catch (e) {}
  };

  // Demo amaçlı simüle edilmiş bildirimler ekleyelim (Gerçekte DB'den çekilecek)
  useEffect(() => {
    const handleEvent = (e: any) => {
      if (e.detail) {
        setNotifications(prev => [e.detail, ...prev].slice(0, 5));
        setIsOpen(true);
      }
    };
    window.addEventListener("SIMULATED_NOTIFICATION", handleEvent);
    return () => window.removeEventListener("SIMULATED_NOTIFICATION", handleEvent);
  }, []);

  if (notifications.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col items-end gap-4 pointer-events-none">
      {isOpen && notifications.map((notif, idx) => (
        <div 
          key={idx}
          className="w-96 bg-slate-900 text-white rounded-[2rem] shadow-2xl border border-white/10 p-6 animate-in slide-in-from-right-10 duration-500 pointer-events-auto relative group overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500" />
          
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center text-indigo-400 shrink-0">
              {notif.channel === "EMAIL" ? <Mail className="w-6 h-6" /> : <Smartphone className="w-6 h-6" />}
            </div>
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">{notif.channel} SİMÜLASYONU</span>
                <button onClick={() => setNotifications(prev => prev.filter((_, i) => i !== idx))} className="text-white/20 hover:text-white"><X className="w-4 h-4" /></button>
              </div>
              <h4 className="font-black text-sm">{notif.subject}</h4>
              <p className="text-xs text-white/60 line-clamp-3 leading-relaxed">{notif.body}</p>
              
              <div className="pt-4 flex items-center justify-between">
                <span className="text-[9px] text-white/30 font-medium">Şu an gönderildi</span>
                <div className="flex items-center gap-2">
                   <button className="text-[9px] font-black text-indigo-400 hover:text-white uppercase tracking-widest flex items-center gap-1">
                      ÖNİZLE <ExternalLink className="w-3 h-3" />
                   </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}

      {!isOpen && notifications.length > 0 && (
        <button 
          onClick={() => setIsOpen(true)}
          className="w-16 h-16 bg-indigo-600 text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 transition-all pointer-events-auto relative"
        >
          <Bell className="w-7 h-7" />
          <span className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white">
            {notifications.length}
          </span>
        </button>
      )}
    </div>
  );
}
