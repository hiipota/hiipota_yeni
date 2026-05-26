"use client";

import Link from "next/link";
import { Zap } from "lucide-react";
import { DynamicText } from "@/components/shared/DynamicText";

export function QuickActions() {
  return (
    <div className="bg-white dark:bg-slate-900/50 p-8 rounded-[3rem] border border-slate-100 dark:border-white/5 shadow-sm h-full group">
      <h3 className="text-[10px] font-black text-slate-400 mb-6 uppercase tracking-[0.2em] italic flex items-center gap-2">
        <Zap className="w-4 h-4 text-amber-500" /> Hızlı İşlemler
      </h3>
      <div className="grid grid-cols-2 gap-3">
        <Link href="/panel/leave" className="p-4 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 rounded-2xl hover:bg-emerald-600 hover:text-white transition-all font-black text-center uppercase italic shadow-sm border border-emerald-100 flex items-center justify-center min-h-[48px]">
          <DynamicText minFontSize={7} maxFontSize={10}>İzin Al</DynamicText>
        </Link>
        <Link href="/panel/announcements" className="p-4 bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 rounded-2xl hover:bg-amber-600 hover:text-white transition-all font-black text-center uppercase italic shadow-sm border border-amber-100 flex items-center justify-center min-h-[48px]">
          <DynamicText minFontSize={7} maxFontSize={10}>Duyurular</DynamicText>
        </Link>
        <Link href="/panel/employees" className="p-4 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 rounded-2xl hover:bg-indigo-600 hover:text-white transition-all font-black text-center uppercase italic shadow-sm border border-indigo-100 flex items-center justify-center min-h-[48px]">
          <DynamicText minFontSize={7} maxFontSize={10}>Personel</DynamicText>
        </Link>
        <Link href="/panel/assets" className="p-4 bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 rounded-2xl hover:bg-purple-600 hover:text-white transition-all font-black text-center uppercase italic shadow-sm border border-purple-100 flex items-center justify-center min-h-[48px]">
          <DynamicText minFontSize={7} maxFontSize={10}>Zimmet Yönetimi</DynamicText>
        </Link>
      </div>
    </div>
  );
}
