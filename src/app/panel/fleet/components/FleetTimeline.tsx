import { Clock } from "lucide-react";
import { clsx } from "clsx";

export function FleetTimeline({ events }: { events: any[] }) {
  return (
    <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl h-full">
      <h3 className="text-[10px] font-black text-slate-400 mb-8 uppercase tracking-[0.2em] italic flex items-center gap-2">
        <Clock className="w-4 h-4 text-indigo-500" /> Yaklaşan Terminter
      </h3>
      <div className="space-y-6 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-px before:bg-slate-100">
        {events.map((event, i) => (
          <div key={i} className="flex gap-6 relative group">
            <div className={clsx(
              "w-6 h-6 rounded-lg flex items-center justify-center shrink-0 z-10 border-2 border-white shadow-sm transition-transform group-hover:scale-110",
              event.color === "indigo" ? "bg-indigo-500 text-white" :
              event.color === "amber" ? "bg-amber-500 text-white" :
              event.color === "rose" ? "bg-rose-500 text-white" :
              "bg-blue-500 text-white"
            )}>
              <span className="text-[8px] font-black">{event.type[0]}</span>
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-slate-900 italic uppercase tracking-tight">{event.plate}</span>
                <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">
                  {new Date(event.date).toLocaleDateString('tr-TR')}
                </span>
              </div>
              <p className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">{event.type} Bitiş Tarihi</p>
            </div>
          </div>
        ))}
        {events.length === 0 && (
          <div className="text-center py-10 opacity-30">
            <p className="text-[10px] font-black uppercase italic tracking-widest">Yakın zamanda olay yok</p>
          </div>
        )}
      </div>
    </div>
  );
}
