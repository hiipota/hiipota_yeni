"use client";

import { Printer } from "lucide-react";

export default function PrintReportButton() {
  return (
    <button 
      onClick={() => window.print()}
      className="flex items-center gap-2 px-8 py-5 bg-slate-900 text-white rounded-[2.5rem] font-black text-xs uppercase italic shadow-2xl hover:scale-105 transition-all print:hidden"
    >
       <Printer className="w-5 h-5" /> YAZDIR / PDF OLARAK KAYDET
    </button>
  );
}
