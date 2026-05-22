"use client";

import React, { useState, useEffect } from 'react';
import { 
  Plus, Search, Filter, LayoutGrid, List
} from "lucide-react";
import { 
  DndContext, 
  DragOverlay, 
  closestCorners, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors, 
  DragStartEvent, 
  DragOverEvent, 
  DragEndEvent 
} from '@dnd-kit/core';
import { 
  arrayMove, 
  SortableContext, 
  sortableKeyboardCoordinates, 
  verticalListSortingStrategy 
} from '@dnd-kit/sortable';
import { Lead, CRMStatus } from "../../types";
import { SortableLeadCard } from './SortableLeadCard';
import { toast } from 'react-hot-toast';
import AddLeadModal from '../shared/AddLeadModal';

const STAGES: { id: CRMStatus; label: string; color: string }[] = [
  { id: 'NEW', label: 'Yeni Lead', color: 'bg-slate-500' },
  { id: 'CONTACTED', label: 'İlk Görüşme', color: 'bg-blue-500' },
  { id: 'PROPOSAL_PREPARING', label: 'Teklif Hazırlanıyor', color: 'bg-indigo-500' },
  { id: 'PROPOSAL_SENT', label: 'Teklif Gönderildi', color: 'bg-amber-500' },
  { id: 'NEGOTIATION', label: 'Pazarlık', color: 'bg-orange-500' },
  { id: 'WON', label: 'Kazanıldı', color: 'bg-emerald-500' },
];

export default function PipelineBoard() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [stages, setStages] = useState<any[]>([]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    fetchLeads();
    fetchStages();
  }, []);

  const fetchStages = async () => {
    try {
      const res = await fetch('/api/crm/config/pipeline');
      const data = await res.json();
      if (data.length > 0) {
        setStages(data.map((s: any) => ({ 
          id: s.id || `stage-${s.name.toLowerCase().replace(/ /g, '-')}`, 
          label: s.name, 
          color: s.color || 'bg-slate-500' 
        })));
      } else {
        setStages([
          { id: 'NEW', label: 'Yeni Lead', color: 'bg-slate-500' },
          { id: 'CONTACTED', label: 'İlk Görüşme', color: 'bg-blue-500' },
          { id: 'PROPOSAL_SENT', label: 'Teklif Gönderildi', color: 'bg-amber-500' },
          { id: 'WON', label: 'Kazanıldı', color: 'bg-emerald-500' },
        ]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchLeads = async () => {
    try {
      const res = await fetch('/api/crm/leads');
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      const text = await res.text();
      const data = text ? JSON.parse(text) : [];
      
      if (data.length === 0) {
         try {
           const { MOCK_LEADS } = await import('../../mock');
           setLeads(MOCK_LEADS);
         } catch(e) {
           setLeads([]);
         }
      } else {
         setLeads(data);
      }
    } catch (error) {
      console.error("Fetch error:", error);
      toast.error("Veriler yüklenirken bir sorun oluştu.");
    }
  };

  const findContainer = (id: string) => {
    const lead = leads.find(l => l.id === id);
    return lead ? lead.status : null;
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeContainer = findContainer(activeId);
    const overContainer = stages.some(s => s.id === overId) ? overId as CRMStatus : findContainer(overId);

    if (!activeContainer || !overContainer || activeContainer === overContainer) return;

    setLeads(prev => {
      const activeIndex = prev.findIndex(l => l.id === activeId);
      const newLeads = [...prev];
      newLeads[activeIndex] = { ...newLeads[activeIndex], status: overContainer };
      return newLeads;
    });
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeContainer = findContainer(activeId);
    const overContainer = stages.some(s => s.id === overId) ? overId as CRMStatus : findContainer(overId);

    if (activeContainer && overContainer) {
       // Update database
       try {
         await fetch(`/api/crm/leads/${activeId}`, {
           method: 'PATCH',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({ status: overContainer })
         });
         toast.success("Aday durumu güncellendi");
       } catch (error) {
         toast.error("Güncelleme sırasında hata oluştu");
       }
    }

    setActiveId(null);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-280px)]">
      {/* Kanban Filter Bar */}
      <div className="flex justify-between items-center mb-6 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm">
        <div className="flex items-center gap-4 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Firma veya kişi ara..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-white/5 border-none rounded-xl text-sm focus:ring-2 ring-indigo-500 outline-none"
            />
          </div>
          <button className="flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-gray-50 dark:bg-white/5 rounded-xl hover:bg-gray-100 transition-colors">
            <Filter className="w-4 h-4" /> Filtreler
          </button>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-gray-50 dark:bg-white/5 p-1 rounded-xl">
             <button className="p-2 bg-white dark:bg-white/10 shadow-sm rounded-lg text-indigo-600"><LayoutGrid className="w-4 h-4" /></button>
             <button className="p-2 text-muted-foreground"><List className="w-4 h-4" /></button>
          </div>
          <button 
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-500/20"
          >
            <Plus className="w-4 h-4" /> Yeni Aday Ekle
          </button>
        </div>
      </div>

      <AddLeadModal 
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)} 
        onSuccess={fetchLeads} 
      />

      <DndContext 
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="flex-1 flex gap-6 overflow-x-auto pb-4 custom-scrollbar">
          {stages.map((stage) => {
            const stageLeads = leads.filter(l => 
              (l.status === stage.id || l.status === stage.label) && 
              (l.companyName.toLowerCase().includes(searchTerm.toLowerCase()) || 
               l.contactPerson.toLowerCase().includes(searchTerm.toLowerCase()))
            );
            const totalValue = stageLeads.reduce((sum, l) => sum + (l.potentialValue || 0), 0);

            return (
              <div key={stage.id} className="min-w-[320px] w-[320px] flex flex-col group">
                <div className="flex items-center justify-between mb-4 px-2">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: stage.color.startsWith('#') ? stage.color : undefined }} />
                    <h3 className="font-bold text-sm uppercase tracking-wider">{stage.label}</h3>
                    <span className="bg-gray-100 dark:bg-white/5 px-2 py-0.5 rounded-lg text-[10px] font-black">{stageLeads.length}</span>
                  </div>
                  <div className="text-[10px] font-bold text-muted-foreground italic">
                    {totalValue.toLocaleString('tr-TR')} TL
                  </div>
                </div>

                <SortableContext 
                  id={stage.id}
                  items={stageLeads.map(l => l.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="flex-1 bg-gray-50/50 dark:bg-white/2 rounded-2xl p-3 space-y-4 border border-dashed border-gray-200 dark:border-white/5 group-hover:border-indigo-500/30 transition-colors overflow-y-auto custom-scrollbar">
                    {stageLeads.map((lead) => (
                      <SortableLeadCard key={lead.id} lead={lead} />
                    ))}
                    
                    <button 
                      onClick={() => setIsAddModalOpen(true)}
                      className="w-full py-4 border-2 border-dashed border-gray-200 dark:border-white/5 rounded-2xl text-xs font-bold text-muted-foreground hover:border-indigo-500 hover:text-indigo-500 transition-all flex items-center justify-center gap-2"
                    >
                      <Plus className="w-4 h-4" /> Kart Ekle
                    </button>
                  </div>
                </SortableContext>
              </div>
            );
          })}
        </div>

        <DragOverlay>
          {activeId ? (
            <div className="opacity-80 scale-105 rotate-3 transition-transform">
               <SortableLeadCard lead={leads.find(l => l.id === activeId)!} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
