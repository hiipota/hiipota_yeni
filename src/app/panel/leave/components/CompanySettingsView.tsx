"use client";

import { useState, useEffect } from "react";
import { Settings, ShieldCheck, Clock, CheckCircle2 } from "lucide-react";
import { clsx } from "clsx";
import MailSettingsView from "./MailSettingsView";

interface Props {
  tenantId?: string;
  settings: any;
  onEditMail: (type: any) => void;
}

export default function CompanySettingsView({ tenantId, settings, onEditMail }: Props) {
  const [activeSubTab, setActiveSubTab] = useState<"mails" | "rules" | "holidays" | "general">("general");
  const [holidays, setHolidays] = useState<any[]>([]);
  const [rules, setRules] = useState<any[]>([]);
  const [config, setConfig] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/leave/config").then(res => res.json()).then(d => setConfig(d.config));
    if (activeSubTab === "holidays") fetch("/api/leave/holidays").then(res => res.json()).then(d => setHolidays(d.holidays || []));
    if (activeSubTab === "rules") fetch("/api/leave/entitlement-rules").then(res => res.json()).then(d => setRules(d.rules || []));
  }, [activeSubTab]);
  
  const handleToggleConfig = async (key: string) => {
    if (!config) return;
    const newVal = !config[key];
    setSaving(true);
    try {
      const res = await fetch("/api/leave/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: { ...config, [key]: newVal }, rules })
      });
      if (res.ok) setConfig({ ...config, [key]: newVal });
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
       <div className="flex gap-4 p-1.5 bg-slate-50 dark:bg-white/5 rounded-[1.5rem] w-fit border border-slate-100 dark:border-white/10 shadow-inner">
          {[
            { id: "general", name: "Genel Ayarlar", icon: Settings },
            { id: "mails", name: "Mail Şablonları", icon: Clock },
            { id: "rules", name: "Hakediş Kuralları", icon: ShieldCheck },
            { id: "holidays", name: "Resmi Tatiller", icon: Settings }
          ].map(tab => (
            <button 
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as any)} 
              className={clsx(
                "px-6 py-2.5 rounded-[1.2rem] text-[10px] font-black uppercase italic transition-all flex items-center gap-2", 
                activeSubTab === tab.id ? "bg-white dark:bg-white/10 text-indigo-600 shadow-sm" : "text-slate-400 hover:text-slate-600"
              )}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.name}
            </button>
          ))}
       </div>

       <div className="animate-in fade-in slide-in-from-top-2 duration-500">
         {activeSubTab === "general" && (
           <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-100 dark:border-white/5 shadow-sm space-y-6">
                <div className="flex items-center gap-3 mb-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-600" />
                  <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase italic">Güvenlik & Politika</h4>
                </div>
                
                <div className="space-y-4">
                  <div className="p-5 bg-slate-50 dark:bg-white/5 rounded-2xl flex items-center justify-between group transition-all hover:bg-slate-100/50">
                    <div>
                      <p className="text-[10px] font-black uppercase italic text-slate-900 dark:text-white">Geçmiş Ay Kilidi</p>
                      <p className="text-[9px] text-slate-400 italic">Bordrosu kapanmış aylara izin girişini engeller</p>
                    </div>
                    <button 
                      onClick={() => handleToggleConfig("pastMonthLock")}
                      disabled={saving}
                      className={clsx("w-12 h-6 rounded-full relative transition-all", config?.pastMonthLock ? "bg-rose-600" : "bg-slate-300")}
                    >
                      <div className={clsx("absolute top-1 w-4 h-4 bg-white rounded-full transition-all", config?.pastMonthLock ? "left-7" : "left-1")} />
                    </button>
                  </div>

                  <div className="p-5 bg-slate-50 dark:bg-white/5 rounded-2xl flex items-center justify-between group transition-all hover:bg-slate-100/50">
                    <div>
                      <p className="text-[10px] font-black uppercase italic text-slate-900 dark:text-white">Geçmiş İzin İptali</p>
                      <p className="text-[9px] text-slate-400 italic">Başlamış izinlerin iptaline izin ver</p>
                    </div>
                    <button 
                      onClick={() => handleToggleConfig("allowPastLeaveCancellation")}
                      disabled={saving}
                      className={clsx("w-12 h-6 rounded-full relative transition-all", config?.allowPastLeaveCancellation ? "bg-amber-500" : "bg-slate-300")}
                    >
                      <div className={clsx("absolute top-1 w-4 h-4 bg-white rounded-full transition-all", config?.allowPastLeaveCancellation ? "left-7" : "left-1")} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-100 dark:border-white/5 shadow-sm space-y-6">
                <div className="flex items-center gap-3 mb-2">
                  <Clock className="w-5 h-5 text-indigo-600" />
                  <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase italic">Çalışma Kuralları</h4>
                </div>
                
                <div className="space-y-4">
                  <div className="p-5 bg-slate-50 dark:bg-white/5 rounded-2xl flex items-center justify-between group transition-all hover:bg-slate-100/50">
                    <div>
                      <p className="text-[10px] font-black uppercase italic text-slate-900 dark:text-white">Cumartesi İş Günü</p>
                      <p className="text-[9px] text-slate-400 italic">Cumartesi günlerini izinden düşer</p>
                    </div>
                    <button 
                      onClick={() => handleToggleConfig("workOnSaturday")}
                      disabled={saving}
                      className={clsx("w-12 h-6 rounded-full relative transition-all", config?.workOnSaturday ? "bg-indigo-600" : "bg-slate-300")}
                    >
                      <div className={clsx("absolute top-1 w-4 h-4 bg-white rounded-full transition-all", config?.workOnSaturday ? "left-7" : "left-1")} />
                    </button>
                  </div>

                  <div className="p-5 bg-slate-50 dark:bg-white/5 rounded-2xl">
                    <p className="text-[10px] font-black uppercase italic text-slate-900 dark:text-white mb-2">Maks. Departman Yokluk Oranı</p>
                    <div className="flex items-center gap-4">
                      <input type="range" min="0" max="100" step="5" value={config?.maxTeamAbsencePercent || 30} className="flex-1 accent-indigo-600" readOnly />
                      <span className="text-lg font-black text-indigo-600 italic">%{config?.maxTeamAbsencePercent || 30}</span>
                    </div>
                  </div>
                </div>
              </div>
           </div>
         )}

         {activeSubTab === "mails" && <MailSettingsView />}

         {activeSubTab === "rules" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
               {rules.map(rule => (
                 <div key={rule.id} className="p-8 bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-white/5 flex justify-between items-center shadow-sm hover:border-indigo-500/30 transition-all">
                    <div>
                       <span className="text-[10px] font-black text-slate-400 uppercase italic block mb-2">{rule.minYearsService} - {rule.maxYearsService || '∞'} Yıl Kıdem</span>
                       <div className="flex items-center gap-2 text-indigo-600">
                          <CheckCircle2 className="w-5 h-5" />
                          <span className="text-xl font-black uppercase italic tracking-tighter">{rule.daysEntitled} Gün</span>
                       </div>
                    </div>
                 </div>
               ))}
            </div>
         )}

         {activeSubTab === "holidays" && (
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
               {holidays.map(holiday => (
                 <div key={holiday.id} className="p-8 bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-white/5 shadow-sm group hover:border-indigo-500/30 transition-all">
                    <span className="text-[10px] font-black text-slate-400 uppercase italic block mb-3 group-hover:text-indigo-500 transition-colors">{new Date(holiday.date).toLocaleDateString('tr-TR')}</span>
                    <h5 className="text-xs font-black text-slate-900 dark:text-white uppercase italic leading-tight">{holiday.name}</h5>
                 </div>
               ))}
            </div>
         )}
       </div>
    </div>
  );
}
