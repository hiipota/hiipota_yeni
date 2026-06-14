
import React from 'react';
import { BankModals } from '../BankModals';
export default function NewBankPage() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-black mb-6 uppercase italic">Yeni Banka Ekle</h1>
      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-6 shadow-xl border border-slate-100 dark:border-white/5 relative min-h-[600px]">
        <BankModals 
          showAdıdModal={true}
          setShowAdıdModal={() => { window.location.href = '/panel/bank'; }}
          showEditModal={null}
          setShowEditModal={() => {}}
          refreshData={() => { window.location.href = '/panel/bank'; }}
          tenantId=""
        />
      </div>
    </div>
  );
}
