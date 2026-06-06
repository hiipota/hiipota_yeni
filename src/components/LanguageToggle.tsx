"use client";

import { useLanguage } from "@/context/LanguageContext";
import { Globe } from "lucide-react";

export default function LanguageToggle() {
  const { language, setLanguage } = useLanguage();

  return (
    <button
      onClick={() => setLanguage(language === "TR" ? "EN" : "TR")}
      className="h-10 px-3 flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/10 hover:scale-[1.03] hover:-translate-y-0.5 hover:shadow-sm active:scale-95 transition-all duration-300 ease-out text-slate-600 dark:text-slate-300 bg-transparent shrink-0 group"
    >
      <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-slate-400 group-hover:text-indigo-500 transition-colors" />
      <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest italic leading-none">
        {language}
      </span>
    </button>
  );
}
