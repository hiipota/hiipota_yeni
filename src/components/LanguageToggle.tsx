"use client";

import { useLanguage } from "@/context/LanguageContext";
import { Globe } from "lucide-react";

export default function LanguageToggle() {
  const { language, setLanguage } = useLanguage();

  return (
    <button
      onClick={() => setLanguage(language === "TR" ? "EN" : "TR")}
      className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 transition-all group"
    >
      <Globe className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
      <span className="text-[10px] font-black text-slate-600 dark:text-slate-300 uppercase tracking-widest italic">
        {language}
      </span>
    </button>
  );
}
