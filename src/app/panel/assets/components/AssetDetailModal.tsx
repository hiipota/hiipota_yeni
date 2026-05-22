"use client";

import { useState } from "react";
import { X, Package } from "lucide-react";
import { clsx } from "clsx";

export function AssetDetailModal({ asset, onClose }: { asset: any, onClose: () => void }) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const images = JSON.parse(asset.images || "[]");

  const nextImage = () => setCurrentImageIndex((prev) => (prev + 1) % images.length);
  const prevImage = () => setCurrentImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-xl rounded-[3rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
        <div className="bg-slate-900 p-8 text-white flex justify-between items-center relative overflow-hidden">
           <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl"></div>
           <div className="flex items-center gap-3 relative z-10">
             <Package className="w-8 h-8 text-indigo-400" />
             <div>
               <h2 className="font-black text-xl">Zimmet Detayı</h2>
               <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">{asset.category}</p>
             </div>
           </div>
           <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-2xl transition-all relative z-10"><X className="w-6 h-6" /></button>
        </div>
        
        <div className="p-8 space-y-6">
          {images.length > 0 ? (
            <div className="relative w-full h-64 bg-slate-100 rounded-[2rem] overflow-hidden group border-2 border-slate-50">
              <img src={images[currentImageIndex]} className="w-full h-full object-contain" />
              
              {images.length > 1 && (
                <>
                  <button onClick={prevImage} className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 hover:bg-white rounded-full flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 transition-all text-slate-800 font-bold">{"<"}</button>
                  <button onClick={nextImage} className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 hover:bg-white rounded-full flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 transition-all text-slate-800 font-bold">{">"}</button>
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 bg-black/50 px-3 py-1.5 rounded-full backdrop-blur-md">
                    {images.map((_: any, idx: number) => (
                      <div key={idx} className={clsx("w-2 h-2 rounded-full transition-all", idx === currentImageIndex ? "bg-white scale-125" : "bg-white/50")} />
                    ))}
                  </div>
                </>
              )}
            </div>
          ) : (
             <div className="w-full h-40 bg-slate-50 rounded-[2rem] flex flex-col items-center justify-center border-2 border-dashed border-slate-200 text-slate-400">
                <Package className="w-10 h-10 mb-2 opacity-20" />
                <p className="text-xs font-bold uppercase tracking-widest">FOTOĞRAF YOK</p>
             </div>
          )}

          <div className="space-y-4">
             <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Cihaz Adı</p>
                <p className="font-black text-slate-800 text-xl">{asset.name}</p>
             </div>
             
             <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Seri No</p>
                   <p className="font-mono text-sm font-bold text-slate-700">{asset.serialNumber || "-"}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Durum</p>
                   <p className="font-bold text-sm text-slate-700">{asset.status}</p>
                </div>
             </div>

             {asset.condition && (
               <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100 text-amber-800">
                  <p className="text-[10px] font-black uppercase tracking-widest mb-1 opacity-70">Açıklama / Kondisyon</p>
                  <p className="text-sm font-medium">{asset.condition}</p>
               </div>
             )}
          </div>
        </div>
      </div>
    </div>
  );
}
