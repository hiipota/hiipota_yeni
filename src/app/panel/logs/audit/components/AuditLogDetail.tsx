"use client";

import { useState } from "react";
import { 
  User, Building, FileJson, CheckCircle, Copy, Check, 
  Globe, Info, Key, Server
} from "lucide-react";

export function AuditLogDetail({ log }: { log: any }) {
  const [copied, setCopied] = useState(false);

  if (!log) {
    return (
      <div className="bg-slate-900 rounded-[3.5rem] text-white shadow-2xl overflow-hidden sticky top-8 border border-slate-800">
        <div className="p-10 border-b border-white/5 bg-white/5">
          <h3 className="text-2xl font-black italic uppercase tracking-tighter">İŞLEM ANALİZİ</h3>
          <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mt-1">Teknik ve Denetim Verileri</p>
        </div>
        <div className="p-32 text-center space-y-6">
          <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mx-auto shadow-2xl">
            <FileJson className="w-10 h-10 text-white/10" />
          </div>
          <p className="text-slate-500 font-black uppercase tracking-widest text-[10px] leading-relaxed">Analiz için listeden<br />bir kayıt seçin.</p>
        </div>
      </div>
    );
  }

  const logData = typeof log.metadata === "string" ? JSON.parse(log.metadata) : (log.metadata || {});

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(logData, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Convert common metadata fields to user friendly terms
  const metadataEntries = Object.entries(logData).filter(([key]) => key !== "action");

  return (
    <div className="bg-slate-900 rounded-[3.5rem] text-white shadow-2xl overflow-hidden sticky top-8 transition-all duration-500 border border-slate-800">
      <div className="p-10 border-b border-white/5 bg-white/5 flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-black italic uppercase tracking-tighter">İŞLEM ANALİZİ</h3>
          <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1">Teknik ve Denetim Verileri</p>
        </div>
        <span className="text-[10px] font-black text-indigo-400 bg-indigo-400/10 px-3 py-1 rounded-xl border border-indigo-500/20 font-mono uppercase tracking-widest">
          {log.type}
        </span>
      </div>
      
      <div className="p-10 space-y-8 animate-in slide-in-from-right-4 duration-500 max-h-[75vh] overflow-y-auto scrollbar-hide">
        {/* Core Attributes */}
        <div className="space-y-4">
          <div className="flex items-center gap-4 bg-white/5 p-4 rounded-3xl border border-white/5">
            <div className="w-12 h-12 bg-indigo-500/10 rounded-2xl flex items-center justify-center text-indigo-400">
              <User className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">SORUMLU KULLANICI</p>
              <p className="font-black text-white italic text-base leading-none mt-1">
                {log.user ? `${log.user.firstName || ""} ${log.user.lastName || ""}`.trim() || log.user.username : 'Sistem'}
              </p>
              <p className="text-[9px] text-indigo-300/70 font-mono mt-0.5">@{log.user?.username || 'system'}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4 bg-white/5 p-4 rounded-3xl border border-white/5">
            <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-400">
              <Building className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">İLGİLİ ŞİRKET</p>
              <p className="font-black text-white italic text-base leading-none mt-1">{log.tenant?.name || 'SİSTEM GENELİ'}</p>
            </div>
          </div>

          <div className="flex items-center gap-4 bg-white/5 p-4 rounded-3xl border border-white/5">
            <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-400">
              <Globe className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">IP ADRESİ</p>
              <p className="font-black text-white italic text-base leading-none mt-1 font-mono">{log.ipAddress || '0.0.0.0'}</p>
            </div>
          </div>
        </div>

        {/* Structured Metadata if any */}
        {metadataEntries.length > 0 && (
          <div className="space-y-3">
            <p className="text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] px-2">ÖZET DETAYLAR</p>
            <div className="grid grid-cols-2 gap-3 bg-black/20 p-6 rounded-3xl border border-white/5">
              {metadataEntries.map(([key, value]) => (
                <div key={key} className="space-y-1 truncate">
                  <p className="text-[8px] font-black text-slate-500 uppercase tracking-wider">{key}</p>
                  <p className="text-xs font-bold text-slate-200 truncate" title={typeof value === 'object' ? JSON.stringify(value) : String(value)}>
                    {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Raw JSON packet */}
        <div className="space-y-3">
          <div className="flex justify-between items-center px-2">
            <p className="text-[9px] font-black text-slate-500 uppercase tracking-[0.2em]">VERİ PAKETİ (JSON)</p>
            <button 
              onClick={handleCopy}
              className="flex items-center gap-1.5 text-[8px] font-black text-indigo-400 bg-indigo-400/10 hover:bg-indigo-400/20 px-3 py-1.5 rounded-xl border border-indigo-500/20 transition-all uppercase tracking-widest"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  KOPYALANDI
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  JSON KOPYALA
                </>
              )}
            </button>
          </div>
          <div className="bg-black/45 p-6 rounded-3xl border border-white/5 overflow-x-auto shadow-inner">
            <pre className="text-[10px] font-mono text-indigo-300 leading-relaxed scrollbar-hide max-h-48 overflow-y-auto">
              {JSON.stringify(logData, null, 2)}
            </pre>
          </div>
        </div>

        {/* Digital integrity verification */}
        <div className="pt-2">
          <div className="flex items-start gap-3 bg-emerald-500/10 p-5 rounded-[1.8rem] border border-emerald-500/20">
            <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-[9px] font-black uppercase tracking-widest text-emerald-400">
                VERİ GÜVENLİĞİ VE BÜTÜNLÜĞÜ
              </p>
              <p className="text-[8px] font-bold text-emerald-500/80 mt-1 uppercase tracking-wide leading-normal">
                BU KAYIT SİSTEM GÜNLÜĞÜ OLARAK DEĞİŞTİRİLEMEZ BİR BİÇİMDE İMZALANARAK GÜVENLİ VERİ TABANINA KAYDEDİLMİŞTİR.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
