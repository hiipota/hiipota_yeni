"use client";

import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { 
  MoreHorizontal, Phone, MessageSquare, Mail, User
} from "lucide-react";
import { Lead } from "../../types";
import Link from 'next/link';

interface Props {
  lead: Lead;
}

export function SortableLeadCard({ lead }: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: lead.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div 
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-white/5 hover:shadow-xl hover:shadow-indigo-500/10 hover:border-indigo-500/20 transition-all cursor-grab active:cursor-grabbing group/card relative"
    >
      {/* Priority Badge */}
      {lead.priority === 'CRITICAL' && (
        <div className="absolute -top-1 -right-1">
          <span className="flex h-3 w-3 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
          </span>
        </div>
      )}

      <div className="flex justify-between items-start mb-3">
        <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest bg-indigo-50 dark:bg-indigo-500/10 px-2 py-0.5 rounded-md">
          {lead.source}
        </span>
        <button className="text-gray-300 hover:text-gray-600 dark:hover:text-white transition-colors">
          <MoreHorizontal className="w-4 h-4" />
        </button>
      </div>

      <Link href={`/panel/crm/customers/${lead.id}`} className="block" onPointerDown={(e) => e.stopPropagation()}>
        <h4 className="font-black text-sm mb-1 group-hover/card:text-indigo-600 transition-colors line-clamp-1">{lead.companyName}</h4>
      </Link>
      
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-3">
        <User className="w-3 h-3" /> {lead.contactPerson}
      </div>

      <div className="flex flex-wrap gap-1 mb-4">
        {(Array.isArray(lead.tags) ? lead.tags : []).map((tag: any, i: number) => (
          <span key={i} className="text-[9px] bg-gray-100 dark:bg-white/5 px-2 py-0.5 rounded-full font-medium">#{tag}</span>
        ))}
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-gray-50 dark:border-white/5">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center text-[10px] font-bold text-indigo-600 uppercase">
            {(typeof lead.assignedTo === 'string' ? lead.assignedTo : 'System Admin').split(' ').map(n => n[0]).join('')}
          </div>
          <span className="text-[10px] font-bold text-muted-foreground">Bugün</span>
        </div>
        <div className="text-sm font-black text-slate-900 dark:text-white">
          {lead.potentialValue.toLocaleString('tr-TR')} <span className="text-[10px]">TL</span>
        </div>
      </div>

      {/* Quick Action Overlay on Hover */}
      <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-white dark:from-slate-900 via-white dark:via-slate-900 to-transparent opacity-0 group-hover/card:opacity-100 transition-opacity flex justify-center gap-2 pb-4 pointer-events-none group-hover/card:pointer-events-auto">
         <button className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg hover:scale-110 transition-transform"><Phone className="w-4 h-4" /></button>
         <button className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center shadow-lg hover:scale-110 transition-transform"><MessageSquare className="w-4 h-4" /></button>
         <button className="w-8 h-8 rounded-full bg-indigo-500 text-white flex items-center justify-center shadow-lg hover:scale-110 transition-transform"><Mail className="w-4 h-4" /></button>
      </div>
    </div>
  );
}
