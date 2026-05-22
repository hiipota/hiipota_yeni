"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { 
  History, Search, Filter, Shield, 
  User as UserIcon, Calendar, Info, 
  AlertTriangle, ShieldAlert, Clock,
  ArrowLeft
} from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";

export default function AuditLogsPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const fetchLogs = async () => {
    try {
      const res = await fetch("/api/admin/audit-logs");
      if (res.ok) setLogs(await res.json());
    } catch (error) {
      console.error("Logs fetch error", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session?.user?.role === "SUPER_ADMIN") fetchLogs();
  }, [session]);

  const filteredLogs = logs.filter(log => 
    log.message?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.user?.username?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (session?.user?.role !== "SUPER_ADMIN") {
    return <div className="p-20 text-center font-black text-red-500 italic">YETKİSİZ ERİŞİM</div>;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-20">
      <div className="bg-white/80 backdrop-blur-xl border-b border-slate-200/60 sticky top-0 z-40 p-6 sm:p-8">
        <div className="max-w-[1600px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-6">
               <button onClick={() => router.back()} className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 hover:text-indigo-600 transition-all">
                  <ArrowLeft className="w-5 h-5" />
               </button>
               <div className="space-y-1">
                  <h1 className="text-3xl font-black text-slate-900 tracking-tighter uppercase italic drop-shadow-sm flex items-center gap-3">
                    DENETİM <span className="text-indigo-600">İZELEME (AUDIT)</span>
                  </h1>
                  <p className="text-slate-500 font-medium text-xs italic tracking-tight">Sistem genelindeki tüm kritik aktivitelerin şeffaf ve geriye dönük takibi.</p>
               </div>
            </div>

            <div className="flex items-center gap-4">
               <div className="relative group">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
                  <input 
                    placeholder="Loglarda ara..."
                    className="pl-12 pr-6 py-3 bg-slate-100/50 border-2 border-transparent rounded-2xl outline-none focus:bg-white focus:border-indigo-600 font-bold italic text-xs transition-all w-64 shadow-sm"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
               </div>
               <button className="flex items-center gap-2 px-6 py-3 bg-white border-2 border-slate-100 rounded-2xl font-black text-[10px] text-slate-600 uppercase tracking-widest hover:border-indigo-200 transition-all shadow-sm">
                  <Filter className="w-4 h-4" /> FİLTRELE
               </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-[1600px] mx-auto p-6 sm:p-8">
         <div className="bg-white rounded-[3rem] border border-slate-200/60 overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse">
               <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100">
                     <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">ZAMAN damgası</th>
                     <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">KULLANICI</th>
                     <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">MODÜL / İŞLEM</th>
                     <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">MESAJ</th>
                     <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">ÖNEM</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-slate-50">
                  {loading ? (
                    Array.from({ length: 10 }).map((_, i) => (
                      <tr key={i} className="animate-pulse">
                         <td colSpan={5} className="p-6"><div className="h-4 bg-slate-100 rounded-full w-full" /></td>
                      </tr>
                    ))
                  ) : filteredLogs.length === 0 ? (
                    <tr>
                       <td colSpan={5} className="p-20 text-center text-slate-400 font-black italic uppercase">Log kaydı bulunamadı.</td>
                    </tr>
                  ) : (
                    filteredLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/50 transition-colors group">
                         <td className="p-6">
                            <div className="flex items-center gap-2 text-slate-500 font-bold text-xs italic">
                               <Clock className="w-3.5 h-3.5 text-slate-300" />
                               {format(new Date(log.createdAt), "dd MMM yyyy HH:mm:ss", { locale: tr })}
                            </div>
                         </td>
                         <td className="p-6">
                            <div className="flex items-center gap-3">
                               <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                                  <UserIcon className="w-4 h-4" />
                               </div>
                               <div>
                                  <div className="text-xs font-black text-slate-900 uppercase italic leading-none">{log.user?.firstName} {log.user?.lastName}</div>
                                  <div className="text-[9px] text-slate-400 font-bold uppercase mt-1 tracking-tighter">@{log.user?.username}</div>
                               </div>
                            </div>
                         </td>
                         <td className="p-6">
                            <span className="px-3 py-1 bg-slate-100 text-slate-600 text-[9px] font-black rounded-lg uppercase tracking-widest border border-slate-200">
                               {log.module || "SİSTEM"}
                            </span>
                         </td>
                         <td className="p-6">
                            <div className="text-xs font-medium text-slate-600 italic line-clamp-1 group-hover:line-clamp-none transition-all duration-300 max-w-md">
                               {log.message}
                            </div>
                         </td>
                         <td className="p-6 text-right">
                            <div className={clsx(
                              "inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[9px] font-black uppercase italic tracking-widest",
                              log.level === "ERROR" ? "bg-red-50 text-red-600 border border-red-100" :
                              log.level === "WARNING" ? "bg-amber-50 text-amber-600 border border-amber-100" :
                              "bg-emerald-50 text-emerald-600 border border-emerald-100"
                            )}>
                               {log.level === "ERROR" && <ShieldAlert className="w-3 h-3" />}
                               {log.level === "WARNING" && <AlertTriangle className="w-3 h-3" />}
                               {log.level === "INFO" && <Info className="w-3 h-3" />}
                               {log.level || "INFO"}
                            </div>
                         </td>
                      </tr>
                    ))
                  )}
               </tbody>
            </table>
         </div>
      </div>
    </div>
  );
}
