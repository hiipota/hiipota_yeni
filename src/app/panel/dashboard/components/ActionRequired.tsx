import Link from "next/link";
import { ShieldCheck, Clock, CreditCard, FileWarning, Megaphone } from "lucide-react";

export function ActionRequired({ isEmployee, pendingLeaves, pendingExpenses, unreadAnns, missingDocsCount }: any) {
  return (
    <div className="lg:col-span-1 bg-slate-900 dark:bg-black/40 p-8 rounded-[3rem] text-white border border-white/5 shadow-2xl relative overflow-hidden group">
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full -mr-16 -mt-16 blur-2xl group-hover:bg-indigo-500/20 transition-all duration-1000"></div>
      <h3 className="text-[10px] font-black text-indigo-400 mb-6 uppercase tracking-[0.2em] italic flex items-center gap-2 relative z-10">
        <ShieldCheck className="w-4 h-4" /> Aksiyon Bekleyenler
      </h3>
      <div className="space-y-3 relative z-10">
        {!isEmployee && (
          <>
            <Link href="/panel/leave" className="flex items-center justify-between p-4 bg-white/5 rounded-2xl hover:bg-indigo-600 transition-all group/item border border-white/5">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-400 group-hover/item:bg-white group-hover/item:text-indigo-600 transition-all">
                  <Clock className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-black uppercase italic tracking-tight">İzin Onayları</span>
              </div>
              <span className="px-2 py-0.5 bg-indigo-500 rounded-lg text-[9px] font-black">{(pendingLeaves || 0)}</span>
            </Link>
            <Link href="/panel/expense" className="flex items-center justify-between p-4 bg-white/5 rounded-2xl hover:bg-emerald-600 transition-all group/item border border-white/5">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover/item:bg-white group-hover/item:text-emerald-600 transition-all">
                  <CreditCard className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-black uppercase italic tracking-tight">Masraf Onayları</span>
              </div>
              <span className="px-2 py-0.5 bg-emerald-500 rounded-lg text-[9px] font-black">{(pendingExpenses || 0)}</span>
            </Link>
          </>
        )}
        {isEmployee && missingDocsCount > 0 && (
          <Link href="/panel/onboarding/tracking" className="flex items-center justify-between p-4 bg-rose-500 rounded-2xl hover:bg-rose-600 transition-all group/item shadow-lg shadow-rose-500/20">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center text-white">
                <FileWarning className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-black uppercase italic tracking-tight">Eksik Evraklarım</span>
            </div>
            <span className="px-2 py-0.5 bg-white text-rose-600 rounded-lg text-[9px] font-black">{(missingDocsCount || 0)}</span>
          </Link>
        )}
        <Link href="/panel/announcements" className="flex items-center justify-between p-4 bg-white/5 rounded-2xl hover:bg-amber-600 transition-all group/item border border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-400 group-hover/item:bg-white group-hover/item:text-amber-600 transition-all">
              <Megaphone className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-black uppercase italic tracking-tight">Okunmamış Duyuru</span>
          </div>
          <span className="px-2 py-0.5 bg-amber-500 rounded-lg text-[9px] font-black">{(unreadAnns || 0)}</span>
        </Link>
      </div>
    </div>
  );
}
