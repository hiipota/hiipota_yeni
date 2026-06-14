import React from 'react';
import { Lock } from 'lucide-react';

export default function UpsellCard({ title, description }: { title: string, description: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-6 flex flex-col items-center justify-center text-center shadow-2xl">
      <div className="absolute inset-0 bg-gradient-to-br from-primaryTheme/20 to-transparent pointer-events-none" />
      <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center mb-4">
        <Lock className="w-6 h-6 text-white" />
      </div>
      <h3 className="text-lg font-black text-white mb-2">{title}</h3>
      <p className="text-sm text-slate-300 mb-6 max-w-sm">{description}</p>
      <button className="px-6 py-2 bg-gradient-to-r from-primaryTheme to-slate-800 rounded-full text-white font-bold hover:scale-105 transition-transform shadow-lg shadow-primaryTheme/30">
        Paketi Yükselt
      </button>
    </div>
  );
}