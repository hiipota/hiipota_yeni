
import React from 'react';
import DisciplineFormModal from '../components/DisciplineFormModal';
import { redirect } from 'next/navigation';

export default function NewDisciplinePage() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-black mb-6 uppercase italic">Yeni Disiplin Kaydı</h1>
      {/* Şimdilik mevcut modal formunu sayfa içinde tam ekran gösteriyoruz */}
      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-6 shadow-xl border border-slate-100 dark:border-white/5 relative min-h-[600px]">
        <DisciplineFormModal 
          isOpen={true} 
          onClose={() => {}} 
          onSuccess={() => {}} 
        />
      </div>
    </div>
  );
}
