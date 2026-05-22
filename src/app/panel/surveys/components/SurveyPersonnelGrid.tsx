"use client";

import { CheckCircle2, Award, Search, Bell } from "lucide-react";
import { clsx } from "clsx";

export function SurveyPersonnelGrid({ surveys, participationBadge, onFill, onShowHistory }: any) {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="bg-white rounded-[2.5rem] p-10 border border-indigo-100 shadow-xl space-y-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full blur-3xl -mr-32 -mt-32"></div>
        
        <div className="flex items-center justify-between relative z-10">
           <div className="space-y-1">
              <h2 className="text-2xl font-black text-slate-900 italic uppercase tracking-tighter">Anket Merkezi</h2>
              <p className="text-sm text-slate-500 font-medium">Katılım durumunuzu ve size atanan anketleri yönetin.</p>
           </div>
           <button 
             onClick={onShowHistory}
             className="px-5 py-2.5 bg-amber-50 text-amber-700 rounded-2xl text-[10px] font-black uppercase hover:bg-amber-100 transition-all flex items-center gap-2 border border-amber-100"
           >
             <Bell className="w-4 h-4" /> Hatırlatma Geçmişim
           </button>
        </div>

        {participationBadge && (
          <div className="p-8 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-[2rem] text-white flex items-center justify-between shadow-2xl shadow-emerald-200/50 animate-in zoom-in-95 duration-700 relative overflow-hidden group">
             <div className="absolute inset-0 bg-[url('/noise.png')] opacity-10 mix-blend-overlay"></div>
             <div className="flex items-center gap-6 relative z-10">
                <div className="w-20 h-20 bg-white/20 rounded-3xl flex items-center justify-center backdrop-blur-xl border border-white/30 group-hover:scale-110 transition-transform">
                   <Award className="w-12 h-12 text-white" />
                </div>
                <div>
                   <h4 className="text-xl font-black italic uppercase tracking-tighter">Katılımınız Onaylandı</h4>
                   <p className="text-emerald-50 text-sm font-medium opacity-80">{participationBadge.title} • {participationBadge.date}</p>
                </div>
             </div>
             <div className="relative z-10">
                <div className="px-6 py-3 bg-white text-emerald-700 rounded-2xl text-[10px] font-black uppercase shadow-xl">
                   Teşekkür Ederiz
                </div>
             </div>
          </div>
        )}
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
            {surveys.filter((s: any) => s.status?.trim().toUpperCase() === "ACTIVE").map((s: any) => {
               const now = new Date();
               const startDate = s.startDate ? new Date(s.startDate) : null;
               const isFuture = startDate && startDate > now;
               
               return (
                  <div key={s.id} className="group p-8 bg-slate-50/50 rounded-[2rem] border border-slate-100 flex items-center justify-between hover:bg-white hover:border-indigo-200 hover:shadow-xl transition-all duration-500">
                     <div className="space-y-1">
                        <div className="flex items-center gap-2">
                           <h3 className="font-black text-slate-800 text-lg group-hover:text-indigo-600 transition-colors">{s.title}</h3>
                           {isFuture && (
                              <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-[8px] font-black uppercase rounded-md">Yakında</span>
                           )}
                           {s.hasResponded && (
                              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[8px] font-black uppercase rounded-md flex items-center gap-1">
                                <CheckCircle2 className="w-2.5 h-2.5" /> Tamamlandı
                              </span>
                           )}
                        </div>
                        <p className="text-xs text-slate-500 font-medium">
                          {s.hasResponded 
                            ? "Bu anketi başarıyla doldurdunuz. Katılımınız için teşekkür ederiz." 
                            : (isFuture ? `Bu anket ${new Date(s.startDate!).toLocaleDateString("tr-TR")} tarihinde başlayacaktır.` : (s.description || "Aktif katılım süreci"))}
                        </p>
                     </div>
                     {s.hasResponded ? (
                       <div className="px-8 py-3.5 bg-emerald-50 text-emerald-600 rounded-2xl text-xs font-black uppercase border border-emerald-100">Dolduruldu</div>
                     ) : (
                       <button 
                         disabled={!!isFuture}
                         onClick={() => onFill(s.id)} 
                         className={clsx(
                           "px-8 py-3.5 rounded-2xl text-xs font-black uppercase transition-all",
                           isFuture 
                             ? "bg-slate-200 text-slate-400 cursor-not-allowed" 
                             : "bg-indigo-600 text-white shadow-lg shadow-indigo-100 hover:bg-indigo-700 hover:-translate-y-0.5"
                         )}
                       >
                         {isFuture ? "Hazırlanıyor" : "Anketi Doldur"}
                       </button>
                     )}
                  </div>
               );
            })}
            {surveys.filter((s: any) => s.status?.trim().toUpperCase() === "ACTIVE").length === 0 && (
              <div className="col-span-full p-20 text-center space-y-4 bg-slate-50/50 rounded-[2.5rem] border border-dashed border-slate-200">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-300">
                   <Search className="w-8 h-8" />
                </div>
                <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Şu an size atanan aktif bir anket bulunmuyor.</p>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
