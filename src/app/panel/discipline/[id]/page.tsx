"use client";
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import DisciplineDetailModal from '../components/DisciplineDetailModal';

export default function DisciplineDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [record, setRecord] = useState<any>(null);

  useEffect(() => {
    fetch(`/api/discipline/${id}`)
      .then(res => res.json())
      .then(data => {
        if(data.record) setRecord(data.record);
      });
  }, [id]);

  if (!record) return <div className="p-12 text-center">Yükleniyor...</div>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-black mb-6 uppercase italic">Disiplin Detayı: {record.recordNumber}</h1>
      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-6 shadow-xl border border-slate-100 dark:border-white/5 relative min-h-[600px]">
        <DisciplineDetailModal 
          record={record} 
          onClose={() => router.push('/panel/discipline')} 
          isSuperAdımin={false}
          onUpdate={() => window.location.reload()}
        />
      </div>
    </div>
  );
}
