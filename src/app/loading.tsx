"use client";

import PremiumLoader from "@/components/PremiumLoader";

export default function Loading() {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950 backdrop-blur-xl animate-in fade-in duration-500">
       <PremiumLoader />
    </div>
  );
}
