"use client";

import { User, Hammer, Shield, ChevronUp, ChevronDown } from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { clsx } from "clsx";
import { getStatusBadge, getPriorityBadge } from "./TicketBadges";

export function TicketTableView({ tickets, sortConfig, onSort, onRowClick }: any) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse min-w-[1000px]">
        <thead>
          <tr className="bg-slate-950/50 border-b border-slate-800/50">
            <th onClick={() => onSort("subject")} className="px-4 py-3 cursor-pointer hover:bg-white/5 transition-colors group">
              <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
                ŞABLON ADI / KONU {sortConfig.key === "subject" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
              </div>
            </th>
            <th onClick={() => onSort("category")} className="px-4 py-3 cursor-pointer hover:bg-white/5 transition-colors">
              <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
                KATEGORİ {sortConfig.key === "category" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
              </div>
            </th>
            <th onClick={() => onSort("requester")} className="px-4 py-3 cursor-pointer hover:bg-white/5 transition-colors">
              <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
                TALEP EDEN {sortConfig.key === "requester" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
              </div>
            </th>
            <th onClick={() => onSort("assignee")} className="px-4 py-3 cursor-pointer hover:bg-white/5 transition-colors">
              <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
                İŞİ YAPACAK / SORUMLU {sortConfig.key === "assignee" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
              </div>
            </th>
            <th className="px-4 py-3 text-center">
              <div className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">DURUM</div>
            </th>
            <th onClick={() => onSort("createdAt")} className="px-4 py-3 text-right">
              <div className="flex items-center justify-end gap-2 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
                TARİH {sortConfig.key === "createdAt" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
              </div>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/30">
          {tickets.map((ticket: any) => (
            <tr 
              key={ticket.id} 
              onClick={() => onRowClick(ticket.id)}
              className="hover:bg-indigo-600/5 transition-all cursor-pointer group"
            >
              <td className="px-4 py-2.5">
                <div className="flex flex-col">
                  <span className="text-[9px] font-black text-indigo-500 uppercase tracking-tighter leading-none mb-0.5">{ticket.template.name}</span>
                  <span className="text-xs font-bold text-white uppercase group-hover:text-indigo-400 transition-colors truncate max-w-[300px]">{ticket.subject}</span>
                  {ticket.description && <span className="text-[9px] font-medium text-slate-500 truncate italic max-w-[250px]">{ticket.description}</span>}
                </div>
              </td>
              <td className="px-4 py-2.5">
                <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[9px] font-black uppercase tracking-tighter border border-slate-700">
                  {ticket.template.category}
                </span>
              </td>
              <td className="px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/20">
                    <User className="w-3 h-3" />
                  </div>
                  <span className="text-[10px] font-bold text-slate-300 uppercase truncate">
                    {ticket.requester.firstName} {ticket.requester.lastName}
                  </span>
                </div>
              </td>
              <td className="px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <div className={clsx("w-6 h-6 rounded-lg flex items-center justify-center border", ticket.assignee ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-slate-800 text-slate-600 border-slate-700")}>
                    {ticket.assignee ? <Hammer className="w-3 h-3" /> : <Shield className="w-3 h-3" />}
                  </div>
                  <span className={clsx("text-[10px] font-bold uppercase truncate", ticket.assignee ? "text-slate-300" : "text-slate-600 italic")}>
                    {ticket.assignee ? `${ticket.assignee.firstName} ${ticket.assignee.lastName}` : "ATANMADI"}
                  </span>
                </div>
              </td>
              <td className="px-4 py-2.5 text-center">
                <div className="flex flex-col items-center gap-1">
                  {getStatusBadge(ticket.status)}
                  {getPriorityBadge(ticket.priority)}
                </div>
              </td>
              <td className="px-4 py-2.5 text-right">
                <div className="text-[10px] font-bold text-slate-300 uppercase">{format(new Date(ticket.createdAt), "dd.MM.yy", { locale: tr })}</div>
                <div className="text-[9px] font-black text-slate-600 uppercase tracking-widest mt-0.5">{format(new Date(ticket.createdAt), "HH:mm")}</div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
