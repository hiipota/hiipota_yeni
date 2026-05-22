"use client";

import { clsx } from "clsx";
import Link from "next/link";
import { ChevronRight, ArrowRight } from "lucide-react";
import { usePathname } from "next/navigation";

interface StatCardProps {
  title?: string;
  label?: string;
  value: string | number;
  subtitle?: string;
  subText?: string;
  trend?: string;
  icon?: any;
  colorClass?: string;
  color?: string; 
  href?: string;
  onClick?: () => void;
  isUrgent?: boolean;
  className?: string;
  nextDate?: string; // İzin modülü için
}

export default function StatCard({
  title, label, value, subtitle, subText, trend, icon: Icon, colorClass, color, href, onClick, isUrgent, className, nextDate
}: StatCardProps) {
  const pathname = usePathname();
  const isEmployeesModule = pathname?.includes("/panel/employees");
  const isCompact = !isEmployeesModule;
  const hasCount = (typeof value === "number" && value > 0) || (typeof value === "string" && value !== "0" && !value.includes("0%") && value !== "");

  // Normalize title/subtitle
  const displayTitle = title || label;
  const displaySubtitle = subtitle || subText;
  
  const isClickable = !!(href || onClick);

  // Renk eşleme (Modüllerdeki farklı kullanım stilleri için)
  const colorMap: any = { 
    indigo: "from-indigo-500 to-indigo-700 shadow-indigo-500/30", 
    amber: "from-amber-400 to-amber-600 shadow-amber-500/30", 
    emerald: "from-emerald-400 to-emerald-600 shadow-emerald-500/30", 
    rose: "from-rose-500 to-rose-700 shadow-rose-500/30",
    green: "from-emerald-400 to-emerald-600 shadow-emerald-500/30",
    blue: "from-blue-500 to-blue-700 shadow-blue-500/30",
    red: "from-rose-500 to-rose-700 shadow-rose-500/30"
  };

  const finalGradient = colorMap[color || "indigo"] || colorMap["indigo"];
  const IconComponent = Icon;

  const content = (
    <div className={clsx(
      "premium-card group h-full relative transition-all duration-300",
      isClickable ? "cursor-pointer active:scale-[0.98]" : "cursor-default",
      isUrgent ? "border-rose-500/50 bg-rose-50/50 dark:bg-rose-500/5" : "",
      isCompact ? "p-3.5 flex items-center justify-between" : "p-8 flex flex-col justify-between",
      isCompact && hasCount ? "ring-1 ring-indigo-500/20 shadow-[0_0_15px_rgba(99,102,241,0.06)]" : "",
      isClickable ? "cursor-pointer active:scale-[0.98]" : "cursor-default",
      isUrgent ? "border-rose-500/50 bg-rose-50/50 dark:bg-rose-500/5" : "",
      className
    )}>
      {/* Decorative Gradient Blob */}
      <div className={clsx(
        "absolute -right-4 -top-4 w-32 h-32 blur-3xl opacity-0 group-hover:opacity-10 transition-opacity duration-500 rounded-full bg-gradient-to-br",
        finalGradient
      )} />

      <div className="flex-1 flex flex-col relative z-10">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            {Icon && (
               <div className={clsx(
                 "w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg transition-all duration-500 group-hover:scale-110 group-hover:rotate-6 bg-gradient-to-br", 
                 finalGradient
               )}>
                  {typeof Icon === 'function' || (typeof Icon === 'object' && Icon !== null && 'render' in Icon) ? (
                    <IconComponent className="w-6 h-6" />
                  ) : (
                    Icon
                  )}
               </div>
            )}
            <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em]">{displayTitle}</span>
          </div>
          
          {trend && (
            <div className="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-1 rounded-lg text-[10px] font-black flex items-center gap-1">
              {trend}
            </div>
          )}
        </div>
        
        <div className="flex items-end justify-between mt-auto">
           <div className="flex flex-col">
             <p className={clsx(
               "text-5xl font-black tracking-tighter italic transition-all duration-500 group-hover:translate-x-1", 
               isUrgent ? "text-rose-600 dark:text-rose-400" : "text-slate-900 dark:text-white"
             )}>
               {(typeof value === 'number' && isNaN(value)) ? "0" : (value ?? "0")}
             </p>
             {displaySubtitle && (
               <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-tight mt-2 flex items-center gap-2">
                 <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
                 {displaySubtitle}
               </p>
             )}
           </div>
           
           {isClickable && (
             <div className="w-12 h-12 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 flex items-center justify-center text-slate-300 group-hover:text-indigo-600 group-hover:bg-indigo-50 dark:group-hover:text-indigo-400 dark:group-hover:bg-indigo-500/10 transition-all duration-300">
               <ChevronRight className="w-6 h-6 group-hover:translate-x-0.5 transition-transform" />
             </div>
           )}
        </div>

        {nextDate && (
          <div className="mt-6 pt-6 border-t border-slate-50 dark:border-white/5 flex items-center justify-between">
            <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Sonraki Hak Ediş</span>
            <span className="text-[11px] font-black text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-3 py-1 rounded-xl shadow-sm">{nextDate}</span>
          </div>
        )}
      </div>
    </div>
  );

  if (href && isClickable) {
    return <Link href={href} className="block h-full group/link">{content}</Link>;
  }

  return (
    <div onClick={isClickable ? onClick : undefined} className="h-full">
      {content}
    </div>
  );
}

