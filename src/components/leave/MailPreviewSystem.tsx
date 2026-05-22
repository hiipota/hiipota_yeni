"use client";

import { useEffect, useState } from "react";
import { Mail, X, Check, ExternalLink } from "lucide-react";
import { clsx } from "clsx";

export default function MailPreviewSystem() {
  const [pendingMails, setPendingMails] = useState<any[]>([]);
  const [activeMail, setActiveMail] = useState<any>(null);

  useEffect(() => {
    const interval = setInterval(fetchPendingMails, 5000);
    fetchPendingMails();
    return () => clearInterval(interval);
  }, []);

  const fetchPendingMails = async () => {
    try {
      const res = await fetch("/api/leave/mail-logs?status=PENDING_PREVIEW");
      const data = await res.json();
      if (data.logs && data.logs.length > 0) {
        setPendingMails(data.logs);
        if (!activeMail) setActiveMail(data.logs[0]);
      }
    } catch (e) {}
  };

  const markAsSeen = async (id: string) => {
    try {
      await fetch(`/api/leave/mail-logs?id=${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "SEEN_IN_PREVIEW" })
      });
      setPendingMails(prev => prev.filter(m => m.id !== id));
      setActiveMail(null);
    } catch (e) {}
  };

  if (pendingMails.length === 0) return null;

  const mail = activeMail || pendingMails[0];

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-950/60 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-[3rem] shadow-2xl overflow-hidden border border-white/10 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-indigo-600 px-10 py-8 text-white relative">
          <div className="flex items-center gap-4 mb-2">
            <Mail className="w-6 h-6 opacity-80" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80 italic">Sistem Mail Önizleme (Test Modu)</span>
          </div>
          <h2 className="text-2xl font-black uppercase italic tracking-tighter leading-tight">
            {mail.subject}
          </h2>
          <button 
            onClick={() => markAsSeen(mail.id)}
            className="absolute top-8 right-10 p-2 hover:bg-white/10 rounded-xl transition-all"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Info Bar */}
        <div className="px-10 py-4 bg-slate-50 dark:bg-white/5 border-b border-slate-100 dark:border-white/5 flex justify-between items-center">
           <div className="flex items-center gap-3">
              <span className="text-[10px] font-black text-slate-400 uppercase italic">Alıcı:</span>
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 italic">{mail.recipient}</span>
           </div>
           <div className="text-[10px] font-black text-slate-400 uppercase italic">
              Tip: {mail.type}
           </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-10 bg-white dark:bg-slate-900">
           <div className="prose dark:prose-invert max-w-none">
              <pre className="whitespace-pre-wrap font-sans text-sm text-slate-600 dark:text-slate-300 font-bold italic leading-relaxed">
                {mail.body}
              </pre>
           </div>
           
           {/* Mock Approval Links */}
           <div className="mt-10 pt-10 border-t border-slate-100 dark:border-white/5">
              <p className="text-[10px] font-black text-slate-400 uppercase italic mb-4">Mail İçindeki Butonlar:</p>
              <div className="flex gap-4">
                 <button className="px-6 py-3 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase italic shadow-lg shadow-indigo-600/20 flex items-center gap-2">
                    <ExternalLink className="w-3 h-3" /> İzin Talebini Aç
                 </button>
              </div>
           </div>
        </div>

        {/* Footer */}
        <div className="p-8 bg-slate-50 dark:bg-white/5 flex gap-4">
           <button 
             onClick={() => markAsSeen(mail.id)}
             className="flex-1 py-4 bg-emerald-500 text-white rounded-2xl text-[11px] font-black uppercase italic shadow-xl shadow-emerald-500/20 flex items-center justify-center gap-2"
           >
             <Check className="w-4 h-4" /> Gördüm, Kapat
           </button>
        </div>
      </div>
    </div>
  );
}
