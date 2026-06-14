"use client";
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { BankModals } from '../../BankModals';

export default function EditBankPage() {
  const { id } = useParams();
  const router = useRouter();
  const [record, setRecord] = useState<any>(null);

  useEffect(() => {
    fetch(`/api/bank/${id}`)
      .then(res => res.json())
      .then(data => {
        if(data.bank) setRecord(data.bank);
      });
  }, [id]);

  if (!record) return <div className="p-12 text-center">Yükleniyor...</div>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-black mb-6 uppercase italic">Banka Düzenle</h1>
      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-6 shadow-xl border border-slate-100 dark:border-white/5 relative min-h-[600px]">
        <BankModals 
          showAdıdModal={false}
          setShowAdıdModal={() => {}}
          showEditModal={record}
          setShowEditModal={() => { router.push('/panel/bank'); }}
          refreshData={() => { router.push('/panel/bank'); }}
          tenantId=""
        />
      </div>
    </div>
  );
}
