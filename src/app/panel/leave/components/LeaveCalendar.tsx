"use client";

import React, { useState, useEffect } from "react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, addMonths, subMonths, isWeekend } from "date-fns";
import { tr } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Users, AlertCircle } from "lucide-react";
import { clsx } from "clsx";

export default function LeaveCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [leaves, setLeaves] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaves();
  }, [currentDate]);

  const fetchLeaves = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/leave/calendar?month=${currentDate.toISOString()}`);
      if (res.ok) {
        const data = await res.json();
        setLeaves(data.events || []);
      }
    } catch (e) {
      console.error("Takvim yüklenemedi", e);
    } finally {
      setLoading(false);
    }
  };

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = monthStart; 
  const endDate = monthEnd;

  const dateFormat = "MMMM yyyy";
  const days = eachDayOfInterval({ start: startDate, end: endDate });

  const getLeavesForDay = (day: Date) => {
    return leaves.filter(leave => {
      const start = new Date(leave.start);
      const end = new Date(leave.end);
      return day >= start && day <= end;
    });
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col h-[700px]">
      {/* Takvim Header */}
      <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-white/5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-600">
            <CalendarIcon className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-800 dark:text-white capitalize italic tracking-tight">
              {format(currentDate, dateFormat, { locale: tr })}
            </h2>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Ekip İzin Takvimi</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setCurrentDate(subMonths(currentDate, 1))}
            className="p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 transition-colors shadow-sm"
          >
            <ChevronLeft className="w-5 h-5 text-slate-600 dark:text-slate-300" />
          </button>
          <button 
            onClick={() => setCurrentDate(new Date())}
            className="px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 transition-colors text-xs font-black uppercase italic text-slate-600 dark:text-slate-300 shadow-sm"
          >
            Bugün
          </button>
          <button 
            onClick={() => setCurrentDate(addMonths(currentDate, 1))}
            className="p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 transition-colors shadow-sm"
          >
            <ChevronRight className="w-5 h-5 text-slate-600 dark:text-slate-300" />
          </button>
        </div>
      </div>

      {/* Takvim Grid */}
      <div className="flex-1 overflow-auto custom-scrollbar p-6">
        {loading ? (
          <div className="h-full flex items-center justify-center">
            <div className="animate-pulse flex flex-col items-center">
              <CalendarIcon className="w-12 h-12 text-slate-200 dark:text-slate-700 mb-4" />
              <p className="text-xs font-black text-slate-400 uppercase tracking-widest italic">Takvim Yükleniyor...</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-7 gap-3">
            {["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"].map((d, i) => (
              <div key={i} className="text-center pb-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
                {d}
              </div>
            ))}
            
            {/* Boş günleri doldur */}
            {Array.from({ length: (startDate.getDay() + 6) % 7 }).map((_, i) => (
              <div key={`empty-${i}`} className="min-h-[120px] rounded-2xl bg-slate-50/50 dark:bg-slate-900/50 border border-transparent" />
            ))}

            {days.map((day, i) => {
              const dayLeaves = getLeavesForDay(day);
              const isTodayDate = isToday(day);
              const weekend = isWeekend(day);

              return (
                <div 
                  key={i} 
                  className={clsx(
                    "min-h-[120px] p-3 rounded-2xl border transition-all duration-300 group hover:shadow-md",
                    isTodayDate ? "bg-indigo-50/50 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-500/30" : 
                    weekend ? "bg-slate-50 dark:bg-slate-900/80 border-slate-100 dark:border-slate-800" : "bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800"
                  )}
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className={clsx(
                      "text-sm font-black italic",
                      isTodayDate ? "text-indigo-600 dark:text-indigo-400" : 
                      weekend ? "text-rose-400" : "text-slate-700 dark:text-slate-300"
                    )}>
                      {format(day, "d")}
                    </span>
                    {dayLeaves.length > 0 && (
                      <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[9px] font-bold text-slate-500">
                        {dayLeaves.length}
                      </span>
                    )}
                  </div>
                  
                  <div className="space-y-1.5 mt-2">
                    {dayLeaves.map((leave, idx) => (
                      <div 
                        key={idx} 
                        className={clsx(
                          "px-2 py-1.5 rounded-lg text-[9px] font-bold uppercase truncate transition-all cursor-pointer hover:opacity-80 border-l-2",
                          leave.status === "APPROVED" ? "bg-emerald-50 text-emerald-700 border-emerald-500 dark:bg-emerald-500/10 dark:text-emerald-400" :
                          "bg-amber-50 text-amber-700 border-amber-500 dark:bg-amber-500/10 dark:text-amber-400"
                        )}
                        title={`${leave.title} (${leave.status})`}
                      >
                        {leave.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
