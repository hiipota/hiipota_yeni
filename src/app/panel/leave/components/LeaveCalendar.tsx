"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, User, Loader2 } from "lucide-react";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths } from "date-fns";
import { tr } from "date-fns/locale";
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
      const start = startOfMonth(currentDate);
      const end = endOfMonth(currentDate);
      const res = await fetch(`/api/leave/requests?startDate=${start.toISOString()}&endDate=${end.toISOString()}&status=APPROVED`);
      const d = await res.json();
      setLeaves(d.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const getDayLeaves = (day: Date) => {
    return leaves.filter(l => {
      const s = new Date(l.startDate);
      const e = new Date(l.endDate);
      s.setHours(0,0,0,0);
      e.setHours(23,59,59,999);
      return day >= s && day <= e;
    });
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-8 border border-slate-100 dark:border-white/5 shadow-sm">
      <div className="flex items-center justify-between mb-8">
        <h3 className="text-xl font-black italic uppercase tracking-tighter text-slate-900 dark:text-white">
          {format(currentDate, "MMMM yyyy", { locale: tr })}
        </h3>
        <div className="flex gap-2">
          <button onClick={() => setCurrentDate(subMonths(currentDate, 1))} className="p-3 bg-slate-50 dark:bg-white/5 rounded-2xl hover:bg-indigo-50 dark:hover:bg-indigo-500/10 text-slate-400 hover:text-indigo-600 transition-all">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button onClick={() => setCurrentDate(new Date())} className="px-6 py-3 bg-slate-50 dark:bg-white/5 rounded-2xl text-[10px] font-black uppercase italic text-slate-400 hover:text-indigo-600 transition-all">BUGÜN</button>
          <button onClick={() => setCurrentDate(addMonths(currentDate, 1))} className="p-3 bg-slate-50 dark:bg-white/5 rounded-2xl hover:bg-indigo-50 dark:hover:bg-indigo-500/10 text-slate-400 hover:text-indigo-600 transition-all">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-px bg-slate-100 dark:bg-white/5 rounded-[2rem] overflow-hidden border border-slate-100 dark:border-white/5">
        {["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"].map(d => (
          <div key={d} className="bg-slate-50 dark:bg-slate-800/50 py-4 text-center text-[10px] font-black uppercase italic text-slate-400 tracking-widest">{d}</div>
        ))}
        {days.map((day, i) => {
          const dayLeaves = getDayLeaves(day);
          const isToday = isSameDay(day, new Date());
          const isCurrentMonth = isSameMonth(day, monthStart);

          return (
            <div key={i} className={clsx("min-h-[120px] bg-white dark:bg-slate-900 p-3 flex flex-col gap-2 transition-all", !isCurrentMonth && "opacity-25 grayscale")}>
              <div className="flex items-center justify-between">
                <span className={clsx("text-[10px] font-black italic px-2 py-1 rounded-lg", isToday ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/30" : "text-slate-400")}>
                  {format(day, "d")}
                </span>
              </div>
              <div className="flex-1 space-y-1">
                {loading ? null : dayLeaves.slice(0, 3).map((l, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 p-1.5 bg-indigo-50/50 dark:bg-indigo-500/5 rounded-lg border border-indigo-100/50 dark:border-indigo-500/10 group cursor-pointer hover:bg-indigo-600 transition-all overflow-hidden" title={`${l.employee.firstName} ${l.employee.lastName}`}>
                    <div className="w-3.5 h-3.5 rounded-md flex items-center justify-center shrink-0" style={{ backgroundColor: l.leaveType?.color || '#4f46e5' }}>
                      <User className="w-2 h-2 text-white" />
                    </div>
                    <span className="text-[8px] font-black uppercase italic group-hover:text-white truncate" style={{ color: l.leaveType?.color || '#4f46e5' }}>
                      {l.employee.firstName}
                    </span>
                  </div>
                ))}
                {dayLeaves.length > 3 && (
                  <div className="text-[8px] font-black text-slate-400 italic pl-2">+{dayLeaves.length - 3} Diğer</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
