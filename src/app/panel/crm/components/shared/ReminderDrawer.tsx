"use client";

import React, { useState, useEffect } from 'react';
import SlideDrawer from "@/components/shared/SlideDrawer";
import { 
  Bell, Clock, Phone, Mail, 
  AlertCircle, CheckCircle2, Plus
} from "lucide-react";
import { toast } from 'react-hot-toast';

interface ReminderDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ReminderDrawer({ isOpen, onClose }: ReminderDrawerProps) {
  const [reminders, setReminders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      fetchReminders();
    }
  }, [isOpen]);

  const fetchReminders = async () => {
    try {
      const res = await fetch('/api/crm/reminders');
      const data = await res.json();
      setReminders(data);
      setLoading(false);
    } catch (error) {
      console.error(error);
    }
  };

  const handleComplete = async (id: string) => {
    try {
      const res = await fetch(`/api/crm/reminders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isCompleted: true })
      });
      if (res.ok) {
        toast.success("Görev tamamlandı");
        fetchReminders();
      }
    } catch (error) {
      toast.error("Hata oluştu");
    }
  };

  return (
    <SlideDrawer isOpen={isOpen} onClose={onClose} title="HATIRLATMA MOTORU" width="max-w-md">
      <div className="space-y-8">
        <div className="bg-indigo-600 rounded-2xl p-6 text-white shadow-xl shadow-indigo-500/20">
           <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                 <Bell className="w-5 h-5" />
              </div>
              <div>
                 <h3 className="font-bold">Bugün {reminders.length} Hatırlatma</h3>
                 <p className="text-xs text-indigo-100">Bekleyen tüm görevleriniz burada listelenir.</p>
              </div>
           </div>
           <button className="w-full bg-white text-indigo-600 font-bold py-2 rounded-xl text-sm hover:bg-indigo-50 transition-colors flex items-center justify-center gap-2">
              <Plus className="w-4 h-4" /> Yeni Hatırlatma
           </button>
        </div>

        <div className="space-y-4">
           <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2 mb-4">
              <Clock className="w-3 h-3" /> SIRADAKİ GÖREVLER
           </h4>
           
           {reminders.map((reminder) => (
             <div key={reminder.id} className="group relative bg-white dark:bg-white/5 border border-gray-100 dark:border-white/10 p-4 rounded-2xl hover:shadow-lg transition-all">
                <div className="flex items-start gap-4">
                   <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                     reminder.priority === 'CRITICAL' ? 'bg-rose-100 text-rose-600' : 'bg-indigo-100 text-indigo-600'
                   }`}>
                      <Phone className="w-5 h-5" />
                   </div>
                   <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start mb-1">
                         <h5 className="text-sm font-bold truncate">{reminder.title}</h5>
                         <span className="text-[10px] font-black text-muted-foreground whitespace-nowrap">
                           {new Date(reminder.dueDate).toLocaleDateString('tr-TR')}
                         </span>
                      </div>
                      <div className="flex items-center gap-2">
                         <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                           reminder.priority === 'CRITICAL' ? 'bg-rose-500 text-white' : 'bg-indigo-500 text-white'
                         }`}>
                           {reminder.priority}
                         </span>
                         <span className="text-[10px] text-muted-foreground font-medium italic">{reminder.lead?.companyName}</span>
                      </div>
                   </div>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-50 dark:border-white/5 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                   <button 
                    onClick={() => handleComplete(reminder.id)}
                    className="flex-1 bg-emerald-500 text-white py-1.5 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 hover:brightness-110"
                   >
                      <CheckCircle2 className="w-3 h-3" /> TAMAMLA
                   </button>
                   <button className="flex-1 bg-gray-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 py-1.5 rounded-lg text-[10px] font-black hover:bg-gray-200 transition-colors">
                      ERTELE
                   </button>
                </div>
             </div>
           ))}

           {reminders.length === 0 && !loading && (
             <div className="text-center py-10 text-muted-foreground italic text-sm">Harika! Bekleyen görev yok.</div>
           )}
        </div>

        <div className="p-6 bg-amber-50 dark:bg-amber-500/5 rounded-3xl border border-amber-100 dark:border-amber-500/10 flex items-start gap-4">
           <AlertCircle className="w-6 h-6 text-amber-600 shrink-0" />
           <div>
              <h4 className="text-sm font-bold text-amber-800 dark:text-amber-400">Akıllı Uyarı</h4>
              <p className="text-xs text-amber-700/70 dark:text-amber-400/60 leading-relaxed">
                Sistem otomatik analiz yapıyor. Takipsiz kalan müşteriler için hatırlatma oluşturmanızı önerir.
              </p>
           </div>
        </div>
      </div>
    </SlideDrawer>
  );
}
