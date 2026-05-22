"use client";

import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { clsx } from "clsx";
import { 
  LogIn, LogOut, Trash2, ShieldAlert, UserPlus, UserCheck, 
  Briefcase, Settings, FileText, CheckCircle2, Zap
} from "lucide-react";

export function getActivityLevel(log: any) {
  const type = (log.type || "").toUpperCase();
  const category = (log.category || "").toUpperCase();
  if (type.includes("DELETE") || type.includes("REMOVE") || type.includes("CLEAR") || category === "SECURITY" || type.includes("ERROR")) {
    return "error";
  }
  if (type.includes("UPDATE") || type.includes("EDIT") || type.includes("WARNING")) {
    return "warning";
  }
  return "info";
}

export function getActivityIcon(log: any) {
  const type = (log.type || "").toUpperCase();
  const category = (log.category || "").toUpperCase();
  
  if (type.includes("LOGIN")) return <LogIn className="w-5 h-5 text-indigo-500" />;
  if (type.includes("LOGOUT")) return <LogOut className="w-5 h-5 text-slate-500" />;
  if (type.includes("DELETE") || type.includes("REMOVE") || type.includes("CLEAR")) return <Trash2 className="w-5 h-5 text-rose-500" />;
  if (type.includes("CREATE") || type.includes("ADD")) {
    if (type.includes("EMPLOYEE") || type.includes("USER")) return <UserPlus className="w-5 h-5 text-emerald-500" />;
    return <FileText className="w-5 h-5 text-emerald-500" />;
  }
  if (type.includes("UPDATE") || type.includes("EDIT")) {
    if (type.includes("EMPLOYEE") || type.includes("USER") || type.includes("PERMISSION")) return <UserCheck className="w-5 h-5 text-amber-500" />;
    return <FileText className="w-5 h-5 text-amber-500" />;
  }
  if (type.includes("SECURITY") || category === "SECURITY") return <ShieldAlert className="w-5 h-5 text-rose-500 animate-pulse" />;
  if (type.includes("ASSET")) return <Briefcase className="w-5 h-5 text-indigo-500" />;
  if (type.includes("SYSTEM") || category === "SYSTEM") return <Settings className="w-5 h-5 text-slate-500" />;
  return <CheckCircle2 className="w-5 h-5 text-sky-500" />;
}

export function AuditLogListItem({ log, isSelected, onClick }: any) {
  const logData = typeof log.metadata === "string" ? JSON.parse(log.metadata) : (log.metadata || {});
  const level = getActivityLevel(log);
  const icon = getActivityIcon(log);
  
  return (
    <div 
      onClick={onClick}
      className={clsx(
        "bg-white p-6 rounded-[2.5rem] border transition-all cursor-pointer group hover:shadow-xl relative overflow-hidden",
        isSelected ? "border-indigo-600 ring-4 ring-indigo-50 shadow-2xl" : "border-slate-100 shadow-sm"
      )}
    >
      <div className="flex items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className={clsx(
            "w-14 h-14 rounded-2xl flex items-center justify-center transition-all shadow-inner bg-slate-50",
            isSelected ? "bg-indigo-600 text-white" : "text-slate-400 group-hover:bg-indigo-50 group-hover:scale-105"
          )}>
            {isSelected ? <Zap className="w-6 h-6 animate-pulse text-white" /> : icon}
          </div>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{log.tenant?.name || 'SİSTEM'}</span>
              <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
              <span className={clsx(
                "text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border text-center font-mono",
                level === 'error' ? 'bg-rose-50 border-rose-100 text-rose-600' : 
                level === 'warning' ? 'bg-amber-50 border-amber-100 text-amber-600' : 
                'bg-emerald-50 border-emerald-100 text-emerald-600'
              )}>
                {level === 'error' ? 'Yüksek' : level === 'warning' ? 'Orta' : 'Düşük'}
              </span>
            </div>
            <h4 className="font-black text-slate-900 text-lg uppercase italic tracking-tighter line-clamp-1">
              {log.content || logData.action || 'İşlem Detayı'}
            </h4>
            <p className="text-[10px] font-bold text-slate-400 mt-0.5">
              İşlem Tipi: <span className="text-slate-600 font-mono text-[9px] font-black uppercase">{log.type}</span>
            </p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-xs font-black text-slate-900 italic tracking-tighter">
            {format(new Date(log.createdAt), 'HH:mm:ss')}
          </p>
          <p className="text-[10px] font-bold text-slate-400 uppercase">
            {format(new Date(log.createdAt), 'dd MMM yyyy', { locale: tr })}
          </p>
        </div>
      </div>
    </div>
  );
}
