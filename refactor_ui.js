const fs = require('fs');
const path = require('path');

const disciplineListContent = `
"use client";
import React, { useMemo } from 'react';
import DynamicTable from '@/components/DynamicTable';
import { clsx } from 'clsx';
import { format } from 'date-fns';
import { ShieldAlert } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function DisciplineList({ isEmployee, tenantId, isSuperAdmin, initialFilter, userRole }: any) {
  const router = useRouter();

  const columns = [
    { key: 'recordNumber', label: 'Kayýt No' },
    { 
      key: 'employee.firstName', 
      label: 'Personel',
      render: (val: any, row: any) => (
        <div className="flex items-center gap-3">
          {row.employee?.photoUrl ? (
            <img src={row.employee.photoUrl} alt="" className="w-8 h-8 rounded-full object-cover" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-white">
              {row.employee?.firstName?.[0]}{row.employee?.lastName?.[0]}
            </div>
          )}
          <div>
            <p className="text-slate-800 dark:text-white font-bold text-sm">{row.employee?.firstName} {row.employee?.lastName}</p>
            <p className="text-slate-500 text-xs">{row.employee?.title || 'Personel'}</p>
          </div>
        </div>
      )
    },
    { key: 'category.name', label: 'Kategori' },
    { 
      key: 'incidentDate', 
      label: 'Tarih',
      render: (val: any) => val ? format(new Date(val), 'dd.MM.yyyy') : '-'
    },
    { 
      key: 'status', 
      label: 'Durum',
      render: (val: any) => {
        const getStatusColor = (s: string) => {
          switch(s) {
            case 'DRAFT': return 'bg-slate-500/10 text-slate-500 border-slate-500/20';
            case 'DEFENSE_REQUESTED': return 'bg-orange-500/10 text-orange-600 border-orange-500/20';
            case 'DEFENSE_RECEIVED': return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
            case 'CLOSED': return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
            default: return 'bg-slate-500/10 text-slate-500 border-slate-500/20';
          }
        };
        const getStatusText = (s: string) => {
          switch(s) {
            case 'DRAFT': return 'Taslak';
            case 'DEFENSE_REQUESTED': return 'Savunma Ýstendi';
            case 'DEFENSE_RECEIVED': return 'Savunma Alýndý';
            case 'CLOSED': return 'Kapatýldý';
            default: return s;
          }
        };
        return <span className={clsx("px-3 py-1 text-xs font-bold rounded-lg border inline-block", getStatusColor(val))}>{getStatusText(val)}</span>;
      }
    }
  ];

  if (isSuperAdmin) {
    columns.splice(2, 0, { key: 'tenant.name', label: 'Þirket' });
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-black text-slate-800 dark:text-white uppercase italic tracking-tight">Disiplin Kayýtlarý</h1>
          <p className="text-slate-500 text-sm mt-1">Personel disiplin ve savunma süreçleri</p>
        </div>
        {!isEmployee && (
          <button 
            onClick={() => router.push('/panel/discipline/new')}
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-indigo-500/20 transition-all flex items-center gap-2"
          >
            <ShieldAlert className="w-5 h-5" />
            Yeni Kayýt Oluþtur
          </button>
        )}
      </div>

      <DynamicTable
        tableName="discipline"
        apiEndpoint="/api/discipline"
        columns={columns}
        detailPageUrl="/panel/discipline"
        isSuperAdmin={isSuperAdmin}
        extraParams={{
          tenantId: tenantId || '',
          ...initialFilter
        }}
      />
    </div>
  );
}
`;

fs.writeFileSync(path.join(__dirname, 'src/app/panel/discipline/components/DisciplineList.tsx'), disciplineListContent);

// Disiplin Yeni Kayýt Sayfasý
const newPageDir = path.join(__dirname, 'src/app/panel/discipline/new');
if (!fs.existsSync(newPageDir)) fs.mkdirSync(newPageDir, { recursive: true });

const newPageContent = `
import React from 'react';
import DisciplineFormModal from '../components/DisciplineFormModal';
import { redirect } from 'next/navigation';

export default function NewDisciplinePage() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-black mb-6 uppercase italic">Yeni Disiplin Kaydý</h1>
      {/* Þimdilik mevcut modal formunu sayfa içinde tam ekran gösteriyoruz */}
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
`;
fs.writeFileSync(path.join(newPageDir, 'page.tsx'), newPageContent);

// Disiplin Detay Sayfasý
const detailPageDir = path.join(__dirname, 'src/app/panel/discipline/[id]');
if (!fs.existsSync(detailPageDir)) fs.mkdirSync(detailPageDir, { recursive: true });

const detailPageContent = `
"use client";
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import DisciplineDetailModal from '../components/DisciplineDetailModal';

export default function DisciplineDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [record, setRecord] = useState<any>(null);

  useEffect(() => {
    fetch(\`/api/discipline/\${id}\`)
      .then(res => res.json())
      .then(data => {
        if(data.record) setRecord(data.record);
      });
  }, [id]);

  if (!record) return <div className="p-12 text-center">Yükleniyor...</div>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-black mb-6 uppercase italic">Disiplin Detayý: {record.recordNumber}</h1>
      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-6 shadow-xl border border-slate-100 dark:border-white/5 relative min-h-[600px]">
        <DisciplineDetailModal 
          record={record} 
          onClose={() => router.push('/panel/discipline')} 
          isSuperAdmin={false}
          onUpdate={() => window.location.reload()}
        />
      </div>
    </div>
  );
}
`;
fs.writeFileSync(path.join(detailPageDir, 'page.tsx'), detailPageContent);

console.log("Refactoring done!");
