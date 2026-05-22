"use client";

import { Car, ChevronRight } from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";

export function FleetVehicleItem({ vehicle }: { vehicle: any }) {
  return (
    <Link 
      href={`/panel/fleet/${vehicle.id}`} 
      className="group flex items-center justify-between p-6 bg-slate-50/50 hover:bg-white rounded-[2rem] border border-transparent hover:border-slate-100 hover:shadow-2xl transition-all duration-500 cursor-pointer"
    >
      <div className="flex items-center gap-5">
         <div className={clsx(
           "w-14 h-14 rounded-2xl flex items-center justify-center transition-transform group-hover:rotate-12",
           vehicle.vehicleDetail?.riskLevel === "CRITICAL" ? "bg-rose-50 text-rose-600" : "bg-indigo-50 text-indigo-600"
         )}>
           <Car className="w-7 h-7" />
         </div>
         <div>
            <div className="flex items-center gap-2">
               <p className="text-lg font-black text-slate-900 tracking-tight italic uppercase">{vehicle.vehicleDetail?.plate || vehicle.name}</p>
               <span className="px-2 py-0.5 bg-slate-100 text-[8px] font-black rounded text-slate-400 uppercase italic">{vehicle.vehicleDetail?.ownershipType || "Özmal"}</span>
            </div>
            <div className="flex items-center gap-3 mt-1">
               <span className={clsx(
                 "px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border",
                 vehicle.vehicleDetail?.riskLevel === "CRITICAL" ? "bg-rose-100 text-rose-600 border-rose-200" : "bg-emerald-100 text-emerald-600 border-emerald-200"
               )}>{vehicle.vehicleDetail?.riskLevel === "CRITICAL" ? "Uyumsuz" : "Uyumlu"}</span>
               <span className="text-[10px] text-slate-400 font-bold uppercase italic">{vehicle.category}</span>
            </div>
         </div>
      </div>
      <div className="flex items-center gap-8">
         <div className="hidden md:block text-right">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 italic">Mali Yük</p>
            <p className="text-sm font-black text-slate-700">{vehicle.vehicleDetail?.delayedAmount?.toLocaleString()} ₺</p>
         </div>
         <div className="p-3 bg-white border border-slate-100 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-all">
            <ChevronRight className="w-5 h-5" />
         </div>
      </div>
    </Link>
  );
}
