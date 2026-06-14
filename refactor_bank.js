const fs = require('fs');
let content = fs.readFileSync('src/app/panel/bank/page.tsx', 'utf8');

content = content.replace('onClick={() => setShowAddModal(true)}', 'onClick={() => window.location.href="/panel/bank/new"}');
content = content.replace('onEdit={(row) => setShowEditModal(row)}', 'onEdit={(row) => window.location.href=`/panel/bank/${row.id}/edit`}');

fs.writeFileSync('src/app/panel/bank/page.tsx', content);

const path = require('path');
const newDir = path.join(__dirname, 'src/app/panel/bank/new');
if (!fs.existsSync(newDir)) fs.mkdirSync(newDir, { recursive: true });
fs.writeFileSync(path.join(newDir, 'page.tsx'), `
import React from 'react';
import BankModals from '../BankModals';
export default function NewBankPage() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-black mb-6 uppercase italic">Yeni Banka Ekle</h1>
      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-6 shadow-xl border border-slate-100 dark:border-white/5 relative min-h-[600px]">
        <BankModals 
          showAddModal={true}
          setShowAddModal={() => { window.location.href = '/panel/bank'; }}
          showEditModal={null}
          setShowEditModal={() => {}}
          refreshData={() => { window.location.href = '/panel/bank'; }}
          tenantId=""
        />
      </div>
    </div>
  );
}
`);

const editDir = path.join(__dirname, 'src/app/panel/bank/[id]/edit');
if (!fs.existsSync(editDir)) fs.mkdirSync(editDir, { recursive: true });
fs.writeFileSync(path.join(editDir, 'page.tsx'), `
"use client";
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import BankModals from '../../BankModals';

export default function EditBankPage() {
  const { id } = useParams();
  const router = useRouter();
  const [record, setRecord] = useState<any>(null);

  useEffect(() => {
    fetch(\`/api/bank/\${id}\`)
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
          showAddModal={false}
          setShowAddModal={() => {}}
          showEditModal={record}
          setShowEditModal={() => { router.push('/panel/bank'); }}
          refreshData={() => { router.push('/panel/bank'); }}
          tenantId=""
        />
      </div>
    </div>
  );
}
`);

console.log("Bank routing done");
