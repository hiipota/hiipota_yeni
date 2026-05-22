"use client";

import { 
  BarChart3, Square, Play, Trash2, Bot, ChevronUp, ChevronDown 
} from "lucide-react";

export function SurveyAdminTable({ surveys, sortConfig, onSort, onResults, onToggleStatus, onDelete }: any) {
  const statusConfig: Record<string, { color: string, bg: string, label: string }> = { 
    DRAFT: { color: "text-slate-600", bg: "bg-slate-100", label: "Taslak" }, 
    ACTIVE: { color: "text-emerald-700", bg: "bg-emerald-100", label: "Aktif" }, 
    CLOSED: { color: "text-rose-600", bg: "bg-rose-100", label: "Kapalı" } 
  };

  return (
    <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden animate-in fade-in slide-in-from-top-4 duration-300">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
            <tr>
              {[
                { key: 'tenant.name', label: 'Şirket' },
                { key: 'title', label: 'Anket Adı' },
                { key: 'health', label: 'Sağlık' },
                { key: 'sentEmails', label: 'Mail Atılan' },
                { key: 'responses', label: 'Cevaplayan' },
                { key: 'startDate', label: 'Başlangıç' },
                { key: 'status', label: 'Süreç' },
                { key: 'endDate', label: 'Bitiş' },
                { key: 'aiAnalysis', label: 'AI Analizi' },
                { key: 'actions', label: '' }
              ].map(col => (
                <th key={col.key} className="p-4 border-r border-slate-200 last:border-r-0">
                  <div 
                    onClick={() => col.key !== 'actions' && col.key !== 'aiAnalysis' && onSort(col.key)} 
                    className="flex items-center gap-1 cursor-pointer"
                  >
                    {col.label}
                    {sortConfig?.key === col.key && (sortConfig.direction === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {surveys.map((s: any) => {
              const conf = statusConfig[s.status];
              const healthRate = s._count.responses / (s._count.sentEmails || 1);
              return (
                <tr key={s.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="p-4 font-bold text-slate-800">{s.tenant?.name}</td>
                  <td className="p-4 font-bold text-indigo-600">{s.title}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-2 bg-slate-100 rounded-full">
                        <div className={`h-full rounded-full ${healthRate > 0.5 ? 'bg-emerald-500' : 'bg-rose-500'}`} style={{width: `${Math.min(100, healthRate * 100)}%`}}></div>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 font-medium text-slate-600">{s._count.sentEmails}</td>
                  <td className="p-4 font-medium text-slate-600">{s._count.responses}</td>
                  <td className="p-4 text-xs text-slate-500">{s.startDate || '-'}</td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase ${conf.bg} ${conf.color}`}>
                      {conf.label}
                    </span>
                  </td>
                  <td className="p-4 text-xs text-slate-500">{s.endDate || '-'}</td>
                  <td className="p-4">
                    {s.aiAnalysisDone ? (
                      <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600" title="AI Analizi Yapıldı">
                        <Bot className="w-4 h-4" />
                      </span>
                    ) : (
                      <span className="text-slate-300">-</span>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => onResults(s.id)} className="p-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors">
                        <BarChart3 className="w-4 h-4" />
                      </button>
                      {s.status === "ACTIVE" && (
                        <button onClick={() => onToggleStatus(s.id, "ACTIVE")} className="p-2 bg-rose-50 text-rose-600 rounded-lg hover:bg-rose-100 transition-colors">
                          <Square className="w-4 h-4" />
                        </button>
                      )}
                      <button onClick={() => onDelete(s)} className="p-2 bg-rose-50 text-rose-600 rounded-lg hover:bg-rose-100 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
