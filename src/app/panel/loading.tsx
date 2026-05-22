"use client";

import PremiumLoader from "@/components/PremiumLoader";

export default function Loading() {
  return (
    <div className="space-y-8 p-4 animate-in fade-in duration-300">
      {/* Banner Skeleton */}
      <div className="w-full h-32 rounded-3xl bg-slate-200/50 dark:bg-slate-800/50 animate-pulse" />
      
      {/* Stats Cards Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-40 rounded-3xl bg-slate-200/50 dark:bg-slate-800/50 animate-pulse relative overflow-hidden">
             <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/40 dark:via-white/10 to-transparent" />
          </div>
        ))}
      </div>

      {/* Content Area Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
         <div className="lg:col-span-1 h-96 rounded-3xl bg-slate-200/50 dark:bg-slate-800/50 animate-pulse" />
         <div className="lg:col-span-2 h-96 rounded-3xl bg-slate-200/50 dark:bg-slate-800/50 animate-pulse relative overflow-hidden">
             <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/40 dark:via-white/10 to-transparent" />
         </div>
         <div className="lg:col-span-1 h-96 rounded-3xl bg-slate-200/50 dark:bg-slate-800/50 animate-pulse" />
      </div>
    </div>
  );
}
