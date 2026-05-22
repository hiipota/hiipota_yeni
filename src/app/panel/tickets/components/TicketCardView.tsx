"use client";

import Link from "next/link";
import { User } from "lucide-react";
import { format } from "date-fns";
import { getStatusBadge, getPriorityBadge } from "./TicketBadges";

export function TicketCardView({ tickets }: { tickets: any[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 p-3">
      {tickets.map((ticket) => (
        <Link 
          key={ticket.id}
          href={`/panel/tickets/${ticket.id}`}
          className="bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800/50 p-3 rounded-xl transition-all group"
        >
          <div className="flex justify-between items-start mb-2">
            <div className="flex gap-2">
              {getStatusBadge(ticket.status)}
              {getPriorityBadge(ticket.priority)}
            </div>
            <span className="text-[9px] font-black text-slate-600 uppercase tracking-tighter">#{ticket.id.slice(-6).toUpperCase()}</span>
          </div>
          <div className="text-[10px] font-black text-indigo-400 uppercase tracking-tighter mb-0.5">{ticket.template.category} &rsaquo; {ticket.template.name}</div>
          <h3 className="text-white font-bold text-sm truncate uppercase group-hover:text-indigo-400 transition-colors">{ticket.subject}</h3>
          <div className="mt-2 flex items-center justify-between text-[9px] font-bold text-slate-500 uppercase italic">
            <div className="flex items-center gap-1">
              <User className="w-3 h-3" />
              {ticket.requester.firstName} {ticket.requester.lastName}
            </div>
            <div>{format(new Date(ticket.createdAt), "dd.MM.yy HH:mm")}</div>
          </div>
        </Link>
      ))}
    </div>
  );
}
