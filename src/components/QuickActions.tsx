"use client";

import { useState } from "react";
import { Plus, Plane, Receipt, AlertCircle, X } from "lucide-react";
import { clsx } from "clsx";
import Link from "next/link";

export default function QuickActions() {
  const [isOpen, setIsOpen] = useState(false);

  const actions = [
    { href: "/panel/leave?new=true", icon: Plane, label: "İİzin İste", color: "text-green-600 bg-green-100", hover: "hover:bg-green-50" },
    { href: "/panel/expense?new=true", icon: Receipt, label: "Masraf Gir", color: "text-orange-600 bg-orange-100", hover: "hover:bg-orange-50" },
    { href: "/panel/tickets?new=true", icon: AlertCircle, label: "Talep/Arıza Bildir", color: "text-red-600 bg-red-100", hover: "hover:bg-red-50" },
  ];

  return (
    <div className="fixed bottom-9 right-8 z-[100] flex flex-col items-end gap-3" id="quick-action-btn">
      {/* Expanded Menu */}
      <div 
        className={clsx(
          "flex flex-col gap-2 transition-all duration-300 origin-bottom-right",
          isOpen ? "scale-100 opacity-100 translate-y-0" : "scale-50 opacity-0 translate-y-10 pointer-events-none"
        )}
      >
        {actions.map((action, idx) => {
          const Icon = action.icon;
          return (
            <Link 
              key={idx}
              href={action.href}
              onClick={() => setIsOpen(false)}
              className={clsx(
                "flex items-center gap-3 bg-white dark:bg-slate-800 px-4 py-3 rounded-2xl shadow-xl shadow-slate-200/50 dark:shadow-none border border-slate-100 dark:border-white/10 transition-all hover:scale-105 group",
                action.hover
              )}
            >
              <span className="text-xs font-black uppercase italic tracking-widest text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                {action.label}
              </span>
              <div className={clsx("p-2 rounded-xl", action.color)}>
                <Icon className="w-4 h-4" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Main Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          "w-14 h-14 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 hover:scale-110 border-4 border-white dark:border-slate-800",
          isOpen ? "bg-slate-800 text-white rotate-45" : "bg-slate-800 text-white hover:bg-slate-1000 shadow-slate-1000/30"
        )}
      >
        <Plus className="w-6 h-6" strokeWidth={3} />
      </button>
    </div>
  );
}
