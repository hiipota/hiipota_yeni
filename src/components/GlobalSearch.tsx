"use client";

import { useState, useEffect, useRef } from "react";
import { Search, User, Briefcase, FileText, X, Command, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";

export default function GlobalSearch() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsOpen(true);
      }
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query) {
      setResults([]);
      return;
    }
    const delay = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/employees?search=${query}&limit=5`);
        const data = await res.json();
        setResults(data.employees || []);
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    }, 300);
    return () => clearTimeout(delay);
  }, [query]);

  const handleSelect = (url: string) => {
    router.push(url);
    setIsOpen(false);
    setQuery("");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-start justify-center pt-24 px-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsOpen(false)} />
      <div className="relative w-full max-w-2xl bg-white rounded-[2rem] shadow-2xl border border-slate-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center gap-3">
          <Search className="w-5 h-5 text-slate-400" />
          <input 
            ref={inputRef}
            type="text" 
            placeholder="Personel, cihaz veya özellik ara... (Ctrl+K)" 
            className="flex-1 bg-transparent border-none outline-none text-slate-800 font-medium placeholder:text-slate-400"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="flex items-center gap-1.5 px-2 py-1 bg-slate-100 rounded-lg text-[10px] font-black text-slate-500 uppercase">
             <Command className="w-2.5 h-2.5" /> K
          </div>
          <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-slate-50 rounded-full text-slate-400">
             <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 custom-scrollbar">
          {loading && (
            <div className="py-12 flex flex-col items-center justify-center text-slate-400">
               <Loader2 className="w-6 h-6 animate-spin mb-2" />
               <p className="text-[10px] font-black uppercase tracking-widest italic">Hiipota Arıyor...</p>
            </div>
          )}

          {!loading && results.length === 0 && query && (
             <div className="py-12 text-center text-slate-400">
                <p className="text-xs font-bold uppercase italic">Sonuç bulunamadı.</p>
             </div>
          )}

          {!loading && results.length > 0 && (
            <div className="space-y-1">
               <h4 className="px-3 py-2 text-[9px] font-black text-slate-400 uppercase tracking-widest italic">Personeller</h4>
               {results.map(emp => (
                 <button 
                   key={emp.id}
                   onClick={() => handleSelect(`/panel/employees/${emp.id}`)}
                   className="w-full flex items-center gap-3 p-3 hover:bg-slate-50 rounded-xl transition-all group"
                 >
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                       <User className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                       <p className="text-xs font-black text-slate-900 uppercase italic leading-none">{emp.firstName} {emp.lastName}</p>
                       <p className="text-[10px] font-bold text-slate-500 uppercase mt-1">{emp.title} · {emp.department}</p>
                    </div>
                 </button>
               ))}
            </div>
          )}

          {!query && (
             <div className="p-4 space-y-4">
                <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest italic">Hızlı Navigasyon</h4>
                <div className="grid grid-cols-2 gap-2">
                   {[
                     { icon: <User />, label: "Personeller", url: "/panel/employees" },
                     { icon: <Briefcase />, label: "Zimmetler", url: "/panel/assets" },
                     { icon: <FileText />, label: "Duyurular", url: "/panel/announcements" },
                     { icon: <Command />, label: "Ayarlar", url: "/panel/settings" },
                   ].map(item => (
                     <button 
                       key={item.url}
                       onClick={() => handleSelect(item.url)}
                       className="flex items-center gap-3 p-3 border border-slate-100 rounded-2xl hover:border-blue-200 hover:bg-blue-50/30 transition-all text-left"
                     >
                        <div className="w-8 h-8 rounded-xl bg-slate-50 text-slate-500 flex items-center justify-center">
                           {item.icon}
                        </div>
                        <span className="text-[10px] font-black text-slate-900 uppercase italic">{item.label}</span>
                     </button>
                   ))}
                </div>
             </div>
          )}
        </div>
      </div>
    </div>
  );
}
