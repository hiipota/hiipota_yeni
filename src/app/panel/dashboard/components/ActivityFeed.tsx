import { Activity } from "lucide-react";
import NotificationSimulatorTrigger from "@/components/NotificationSimulatorTrigger";

export function ActivityFeed({ activityData }: { activityData: any[] }) {
  return (
    <div className="bg-white dark:bg-slate-900/50 p-6 rounded-[3rem] border border-slate-100 dark:border-white/5 shadow-sm h-full group flex flex-col">
      <h3 className="text-[10px] font-bold text-slate-400 mb-6 uppercase tracking-[0.2em] italic flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-indigo-500" /> Aktivite Akışı
        </div>
        <NotificationSimulatorTrigger />
      </h3>
      <div className="space-y-3 overflow-y-auto flex-1 pr-1 custom-scrollbar">
        {(activityData || []).map((a: any) => (
          <div key={a.id} className="flex items-center gap-2 group/item">
            <div className="w-1 h-1 rounded-full bg-indigo-500 shrink-0 group-hover/item:scale-150 transition-all duration-300 shadow-[0_0_10px_rgba(99,102,241,0.5)]"></div>
            <div className="flex-1 min-w-0 flex items-center justify-between gap-2 relative group/tooltip">
              <p 
                className="text-[11px] font-semibold text-slate-800 dark:text-white truncate italic"
                title={a.content}
              >
                {a.content.charAt(0).toUpperCase() + a.content.slice(1).toLowerCase()}
              </p>
              
              {/* Custom Tooltip Pop-up */}
              <div className="absolute left-0 bottom-full mb-2 invisible opacity-0 group-hover/tooltip:visible group-hover/tooltip:opacity-100 bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[10px] p-2 rounded-xl shadow-2xl z-[100] w-max max-w-[200px] break-words pointer-events-none transition-all duration-200 border border-white/10 dark:border-slate-200 transform translate-y-1 group-hover/tooltip:translate-y-0">
                {a.content}
              </div>

              <span className="text-[9px] text-slate-400 whitespace-nowrap font-bold opacity-60 group-hover/item:opacity-100 transition-opacity">
                {(() => {
                  const date = new Date(a.createdAt);
                  const now = new Date();
                  const isToday = date.toDateString() === now.toDateString();
                  if (isToday) return date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
                  return date.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' ' + date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
                })()}
              </span>
            </div>
          </div>
        ))}
        {(!activityData || activityData.length === 0) && (
          <div className="text-center py-10 opacity-40">
             <p className="text-[10px] text-slate-400 font-black uppercase italic tracking-widest text-center">Henüz aktivite yok</p>
          </div>
        )}
      </div>
    </div>
  );
}
