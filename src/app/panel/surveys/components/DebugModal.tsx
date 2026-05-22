"use client";

import { ShieldCheck } from "lucide-react";

export function DebugModal({ session, activeTenantId, isAdmin, effectiveIsAdmin, surveys, debugData, onClose }: any) {
  return (
    <div className="fixed inset-0 z-[5000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
       <div className="bg-slate-900 text-white w-full max-w-4xl rounded-[2rem] shadow-2xl p-8 flex flex-col max-h-[90vh]">
          <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4">
             <h2 className="text-xl font-black italic uppercase tracking-tighter flex items-center gap-3">
               <ShieldCheck className="w-6 h-6 text-emerald-400" /> Diagnostic Debug Panel
             </h2>
             <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-colors">✕ Close</button>
          </div>
          
          <div className="flex-1 overflow-y-auto space-y-6 custom-scrollbar pr-2">
             <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                   <p className="text-[10px] font-black text-slate-400 uppercase mb-2">User Session</p>
                   <pre className="text-xs font-mono text-emerald-400">{JSON.stringify(session?.user, null, 2)}</pre>
                </div>
                <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                   <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Component State</p>
                   <pre className="text-xs font-mono text-indigo-400">
                     {JSON.stringify({ 
                       activeTenantId, 
                       isAdmin, 
                       effectiveIsAdmin,
                       surveyCount: surveys.length,
                       activeSurveys: surveys.filter((s:any) => s.status === 'ACTIVE').length
                     }, null, 2)}
                   </pre>
                </div>
             </div>

             <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Raw API Response (Last Fetch)</p>
                <div className="max-h-64 overflow-y-auto bg-black/40 p-4 rounded-xl">
                   <pre className="text-[10px] font-mono text-amber-400">{JSON.stringify(debugData, null, 2)}</pre>
                </div>
             </div>

             <div className="bg-rose-500/10 p-4 rounded-2xl border border-rose-500/20 text-rose-400">
                <p className="text-xs font-bold mb-1">Checklist for Melis:</p>
                <ul className="text-[10px] list-disc list-inside space-y-1">
                   <li>Is session.user.tenantId non-null?</li>
                   <li>Does 'Raw API Response' contain surveys?</li>
                   <li>Is survey status EXACTLY 'ACTIVE'? (Case matters)</li>
                </ul>
             </div>
          </div>
       </div>
    </div>
  );
}
