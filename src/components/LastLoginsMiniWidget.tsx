"use client";

import { useState } from "react";
import { ChevronUp, ChevronDown, Clock } from "lucide-react";

interface Login {
  id: string;
  createdAt: string | Date;
}

export default function LastLoginsMiniWidget({ initialLogins }: { initialLogins: Login[] }) {
  const [startIndex, setStartIndex] = useState(0);
  const itemsPerPage = 3;

  const handleNext = () => {
    if (startIndex + itemsPerPage < initialLogins.length) {
      setStartIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (startIndex > 0) {
      setStartIndex(prev => prev - 1);
    }
  };

  const visibleLogins = initialLogins.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 space-y-0">
        {visibleLogins.map(l => (
          <div key={l.id} className="flex justify-between text-[9px] font-bold italic border-b border-white/5 last:border-0 py-0 animate-in fade-in slide-in-from-right-1 duration-300">
            <span className="text-white/50">{new Date(l.createdAt).toLocaleDateString('tr-TR')}</span>
            <span className="text-indigo-400">{new Date(l.createdAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        ))}
        {visibleLogins.length === 0 && (
          <div className="text-[9px] text-white/30 italic py-2">Kayıt yok.</div>
        )}
      </div>

      {initialLogins.length > itemsPerPage && (
        <div className="flex flex-col gap-1 border-l border-white/10 pl-2">
          <button 
            onClick={handlePrev}
            disabled={startIndex === 0}
            className="text-white/30 hover:text-white disabled:opacity-0 transition-all p-0.5"
          >
            <ChevronUp className="w-3 h-3" />
          </button>
          <button 
            onClick={handleNext}
            disabled={startIndex + itemsPerPage >= initialLogins.length}
            className="text-white/30 hover:text-white disabled:opacity-0 transition-all p-0.5"
          >
            <ChevronDown className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}
