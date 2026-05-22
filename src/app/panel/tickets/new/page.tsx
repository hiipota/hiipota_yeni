"use client";

import { useEffect, useState } from "react";
import { Search, ChevronRight, LayoutGrid, Info, Tag, ArrowLeft, Layers, User, Shield } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { clsx } from "clsx";

export default function TemplateSelection() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const router = useRouter();

  useEffect(() => {
    fetch("/api/tickets/templates")
      .then(res => res.json())
      .then(data => {
        setTemplates(data);
        setLoading(false);
      })
      .catch(() => {
        toast.error("Şablonlar yüklenemedi");
        setLoading(false);
      });
  }, []);
  
  const filteredTemplates = templates.filter(t => 
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-4 space-y-4 max-w-[1400px] mx-auto animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => router.back()}
            className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-white tracking-tighter uppercase italic">YENİ TALEP OLUŞTUR</h1>
            <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest italic">Lütfen uygun bir şablon seçerek işleme başlayın.</p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative group">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-indigo-500 transition-colors" />
        <input 
          type="text" 
          placeholder="Şablon adı, kategori veya anahtar kelime ara..."
          className="w-full bg-slate-900/50 border border-slate-800 rounded-2xl py-3 pl-12 pr-4 text-white focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all font-bold text-sm placeholder:text-slate-700"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Compact Table */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        {loading ? (
          <div className="p-10 text-center text-slate-600 font-black uppercase text-[10px] tracking-[0.3em] animate-pulse italic">Şablonlar Hazırlanıyor...</div>
        ) : filteredTemplates.length === 0 ? (
          <div className="p-10 text-center text-slate-600 font-black uppercase text-[10px] tracking-[0.2em] italic">Eşleşen şablon bulunamadı</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-slate-950/50 border-b border-slate-800">
                  <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">ŞABLON ADI / AÇIKLAMA</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">KATEGORİ</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">VARSAYILAN SORUMLU</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] text-center">SLA</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] text-right">İŞLEM</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/30">
                {filteredTemplates.map((template) => (
                  <tr 
                    key={template.id}
                    onClick={() => router.push(`/panel/tickets/new/${template.id}`)}
                    className="group hover:bg-indigo-600/5 transition-all cursor-pointer"
                  >
                    <td className="px-6 py-3">
                      <div className="text-sm font-black text-white group-hover:text-indigo-400 transition-colors uppercase leading-tight tracking-tight">
                        {template.name}
                      </div>
                      <div className="text-[10px] font-medium text-slate-500 line-clamp-1 italic max-w-xl group-hover:text-slate-400 transition-colors mt-0.5">
                        {template.description}
                      </div>
                    </td>
                    <td className="px-6 py-3">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-500 text-[9px] font-black uppercase tracking-tighter border border-slate-700">
                        {template.category}
                      </span>
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded bg-slate-800 flex items-center justify-center text-slate-600">
                          <Shield className="w-3 h-3" />
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter italic">
                          OTOMATİK ATAMA
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-3 text-center">
                      <div className="inline-flex flex-col items-center">
                        <div className="text-xs font-black text-white">{template.slaHours}</div>
                        <div className="text-[8px] font-bold text-slate-600 uppercase tracking-tighter italic leading-none">SAAT</div>
                      </div>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <button className="bg-slate-800 group-hover:bg-indigo-600 text-slate-400 group-hover:text-white px-4 py-2 rounded-lg font-black text-[9px] uppercase tracking-widest transition-all inline-flex items-center gap-1">
                        SEÇ
                        <ChevronRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
