"use client";

import { useState } from "react";
import { Info } from "lucide-react";

const DEPT_COLORS = [
  "bg-blue-100 text-blue-700",
  "bg-purple-100 text-purple-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-teal-100 text-teal-700",
  "bg-indigo-100 text-indigo-700",
];

export function deptColor(dept: string) {
  let hash = 0;
  for (let i = 0; i < dept.length; i++) hash = dept.charCodeAt(i) + ((hash << 5) - hash);
  return DEPT_COLORS[Math.abs(hash) % DEPT_COLORS.length];
}

export function Avatar({ name, size = "md", photoUrl }: { name: string; size?: "sm" | "md" | "lg"; photoUrl?: string | null }) {
  const initials = name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  const colors = ["from-blue-500 to-indigo-600", "from-purple-500 to-pink-600", "from-emerald-500 to-teal-600", "from-amber-500 to-orange-600", "from-rose-500 to-red-600"];
  const color = colors[name.charCodeAt(0) % colors.length];
  const sizes = { sm: "w-7 h-7 text-[10px]", md: "w-10 h-10 text-sm", lg: "w-12 h-12 text-base" };
  if (photoUrl) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img src={photoUrl} alt={name} className={`${sizes[size]} rounded-xl object-cover shrink-0 border-2 border-white shadow-sm`} />
    );
  }
  return (
    <div className={`${sizes[size]} rounded-xl bg-gradient-to-br ${color} flex items-center justify-center text-white font-bold shrink-0`}>
      {initials}
    </div>
  );
}

export function InfoTooltip({ text }: { text: string }) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative inline-flex items-center ml-1">
      <button
        type="button"
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
        className="text-slate-300 hover:text-blue-500 transition-colors"
      >
        <Info className="w-3 h-3" />
      </button>
      {show && (
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-50 w-48 bg-slate-800 text-white text-[10px] rounded-lg px-2 py-1.5 shadow-xl pointer-events-none leading-relaxed normal-case font-medium">
          {text}
          <span className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800" />
        </span>
      )}
    </span>
  );
}

export interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  department?: string;
  title?: string;
  employmentStatus: string;
  hireDate?: string;
  contractType?: string;
  tenantId: string;
  photoUrl?: string | null;
  [key: string]: any;
}
