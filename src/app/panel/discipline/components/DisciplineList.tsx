"use client";
import React, { useMemo } from 'react';
import DynamicTable from '@/components/DynamicTable';
import { clsx } from 'clsx';
import { format } from 'date-fns';
import { ShieldAlert } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function DisciplineList({ isEmployee, tenantId, isSuperAdımin, initialFilter, userRole }: any) {
  const router = useRouter();

  const columns = [
    { key: 'recordNumber', label: 'Kayıt No' },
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
            case 'DEFENSEÇ_REQUESTED': return 'bg-orange-500/10 text-orange-600 border-orange-500/20';
            case 'DEFENSEÇ_RECEIVED': return 'bg-slate-500/10 text-slate-700 border-slate-500/20';
            case 'CLOSEÇD': return 'bg-green-500/10 text-green-600 border-green-500/20';
            default: return 'bg-slate-500/10 text-slate-500 border-slate-500/20';
          }
        };
        const getStatusText = (s: string) => {
          switch(s) {
            case 'DRAFT': return 'Taslak';
            case 'DEFENSEÇ_REQUESTED': return 'Savunma stendi';
            case 'DEFENSEÇ_RECEIVED': return 'Savunma Alındı';
            case 'CLOSEÇD': return 'Kapatıldı';
            default: return s;
          }
        };
        return <span className={clsx("px-3 py-1 text-xs font-bold rounded-lg border inline-block", getStatusColor(val))}>{getStatusText(val)}</span>;
      }
    }
  ];

  if (isSuperAdımin) {
    columns.splice(2, 0, { key: 'tenant.name', label: 'Şirket' });
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-black text-slate-800 dark:text-white uppercase italic tracking-tight">Disiplin Kayıtları</h1>
          <p className="text-slate-500 text-sm mt-1">Personel disiplin ve savunma süreçleri</p>
        </div>
        {!isEmployee && (
          <button 
            onClick={() => router.push('/panel/discipline/new')}
            className="bg-slate-800 hover:bg-slate-1000 text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-slate-1000/20 transition-all flex items-center gap-2"
          >
            <ShieldAlert className="w-5 h-5" />
            Yeni Kayıt Oluxtur
          </button>
        )}
      </div>

      <DynamicTable
        tableName="discipline"
        apiEndpoint="/api/discipline"
        columns={columns}
        detailPageUrl="/panel/discipline"
        isSuperAdımin={isSuperAdımin}
        extraParams={{
          tenantId: tenantId || '',
          ...initialFilter
        }}
      />
    </div>
  );
}
