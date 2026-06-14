import React from "react";
import { CalendarDays, Clock, Users, ChevronRight, Sparkles } from "lucide-react";

export interface LeaveOverviewProps {
  annualLeaveBalance: number;
  annualLeaveTotal: number;
  pendingRequestsCount: number;
  upcomingTeamLeaves: { id: string; name: string; initials: string; startDate: string; endDate: string }[];
  role: string;
}

export default function LeaveOverviewCards({
  annualLeaveBalance,
  annualLeaveTotal,
  pendingRequestsCount,
  upcomingTeamLeaves,
  role
}: LeaveOverviewProps) {
  const percentage = annualLeaveTotal > 0 ? (annualLeaveBalance / annualLeaveTotal) * 100 : 0;
  
  let progressColor = "bg-emerald-500";
  if (percentage <= 30 && percentage > 10) progressColor = "bg-amber-500";
  else if (percentage <= 10) progressColor = "bg-rose-500";

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      
      {/* Kart 1: Yıllık İzin Bakiyesi */}
      <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-800 dark:to-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] relative overflow-hidden group hover:-translate-y-1 transition-all duration-300">
        <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 group-hover:scale-110 transition-all duration-500">
          <Sparkles className="w-24 h-24 text-indigo-500" />
        </div>
        
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <CalendarDays className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-slate-700 dark:text-slate-200">Kalan Yıllık İzniniz</h3>
            </div>
            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-4xl font-black text-slate-800 dark:text-white tracking-tight">{annualLeaveBalance}</span>
              <span className="text-sm font-medium text-slate-500">/ {annualLeaveTotal} Gün</span>
            </div>
          </div>
          
          <div className="mt-6">
            <div className="flex justify-between text-xs font-semibold text-slate-500 mb-2">
              <span>Kullanılabilir</span>
              <span>{Math.round(percentage)}%</span>
            </div>
            <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-1000 ease-out ${progressColor}`}
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Kart 2: Bekleyen Talepler */}
      <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-800 dark:to-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] relative overflow-hidden group hover:-translate-y-1 transition-all duration-300">
        <div className="absolute -bottom-4 -right-4 p-6 opacity-5 group-hover:opacity-10 group-hover:-translate-x-2 group-hover:-translate-y-2 transition-all duration-500">
          <Clock className="w-32 h-32 text-amber-500" />
        </div>
        
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-slate-700 dark:text-slate-200">Bekleyen Taleplerim</h3>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-4xl font-black text-slate-800 dark:text-white tracking-tight">{pendingRequestsCount}</span>
              {pendingRequestsCount > 0 && (
                <span className="inline-flex animate-pulse items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 uppercase tracking-widest">
                  Onay Bekliyor
                </span>
              )}
            </div>
          </div>
          
          <div className="mt-6">
            <p className="text-sm text-slate-500 leading-relaxed font-medium">
              {pendingRequestsCount > 0 
                ? "Talepleriniz yöneticiniz tarafından inceleniyor. Sonuçlandığında bildirim alacaksınız." 
                : "Şu anda onay bekleyen herhangi bir izin talebiniz bulunmamaktadır."}
            </p>
          </div>
        </div>
      </div>

      {/* Kart 3: Yaklaşan Ekip İzinleri */}
      <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-800 dark:to-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] relative overflow-hidden group hover:-translate-y-1 transition-all duration-300 flex flex-col">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-50 dark:bg-sky-500/10 flex items-center justify-center text-sky-600 dark:text-sky-400">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-700 dark:text-slate-200">
              {role === "MANAGER" ? "Ekip İzinleri" : "Yaklaşan İzinler"}
            </h3>
          </div>
          <button className="text-slate-400 hover:text-indigo-600 transition-colors">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex-1 flex flex-col justify-center">
          {upcomingTeamLeaves.length === 0 ? (
            <div className="text-center">
              <p className="text-sm font-medium text-slate-400 dark:text-slate-500">Yakında izne çıkacak<br/>kimse yok.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingTeamLeaves.slice(0, 3).map(leaf => (
                <div key={leaf.id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/50 dark:to-purple-900/50 text-indigo-700 dark:text-indigo-300 flex items-center justify-center text-xs font-bold shadow-sm">
                    {leaf.initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{leaf.name}</p>
                    <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 truncate">
                      {new Date(leaf.startDate).toLocaleDateString("tr-TR", { month: "short", day: "numeric" })} - {new Date(leaf.endDate).toLocaleDateString("tr-TR", { month: "short", day: "numeric" })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
