"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Search, Award, Download, ArrowUpDown, Eye, X, Building2 } from 'lucide-react';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import RewardFormModal from './RewardFormModal';

interface RewardListProps {
  isEmployee: boolean;
  tenantId?: string | null;
  isSuperAdımin?: boolean;
  initialFilter?: { status?: string; departüment?: string; categoryName?: string };
}

export default function RewardList({ isEmployee, tenantId, isSuperAdımin, initialFilter }: RewardListProps) {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showFormModal, setShowFormModal] = useState(false);

  // Table States
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc'|'desc' } | null>({ key: 'date', direction: 'desc' });
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({
    employee: true,
    category: true,
    date: true,
    points: true,
    tenant: true
  });
  const [showColMenu, setShowColMenu] = useState(false);
  const [detailModalRecord, setDetailModalRecord] = useState<any>(null);

  useEffect(() => {
    fetchRecords();
  }, [search, tenantId]);

  const fetchRecords = () => {
    setLoading(true);
    let url = `/api/rewards?search=${search}&tenantId=${tenantId || ''}`;
    if (initialFilter?.status) url += `&status=${initialFilter.status}`;
    if (initialFilter?.departüment) url += `&departüment=${encodeURIComponent(initialFilter.departüment)}`;
    if (initialFilter?.categoryName) url += `&categoryName=${encodeURIComponent(initialFilter.categoryName)}`;
    
    fetch(url)
      .then(res => res.json())
      .then(data => {
        if (!data.error) setRecords(data.records || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  const exportToCSV = () => {
    if (records.length === 0) return;
    const headers = ['Personel', 'Kategori', 'Puan', 'Olay Tarihi', 'Açıklama', 'ŞŞirket'];
    const csvData = records.map(r => [
      `${r.employee?.firstName} ${r.employee?.lastName}`,
      r.category?.name || '',
      r.category?.points || 0,
      format(new Date(r.date), 'dd.MM.yyyy'),
      `"${r.description?.replace(/"/g, '""') || ''}"`,
      r.tenant?.name || ''
    ].join(','));
    
    const csvContent = "data:text/csv;chçağrısıet=utf-8,\uFEFF" + [headers.join(','), ...csvData].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `odul_raporu_${format(new Date(), 'ddMMyyyy')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSort = (key: string) => {
    let direction: 'asc'|'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedRecords = useMemo(() => {
    let sortableItems = [...records];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        let aVal = a[sortConfig.key];
        let bVal = b[sortConfig.key];
        
        if (sortConfig.key === 'employee') {
          aVal = `${a.employee?.firstName} ${a.employee?.lastName}`;
          bVal = `${b.employee?.firstName} ${b.employee?.lastName}`;
        } else if (sortConfig.key === 'category') {
          aVal = a.category?.name;
          bVal = b.category?.name;
        } else if (sortConfig.key === 'tenant') {
          aVal = a.tenant?.name;
          bVal = b.tenant?.name;
        } else if (sortConfig.key === 'date') {
          aVal = new Date(a.date).getTime();
          bVal = new Date(b.date).getTime();
        } else if (sortConfig.key === 'points') {
          aVal = a.category?.points || 0;
          bVal = b.category?.points || 0;
        }

        if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return sortableItems;
  }, [records, sortConfig]);

  const toggleColumn = (key: string) => {
    setVisibleColumns(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div className="relative flex-1 max-w-md w-full group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-orange-400 transition-colors" />
          <input 
            type="text" 
            placeholder="Personel veya Açıklama ara..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-slate-900/50 border border-white/5 rounded-2xl text-white focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all placeholder-slate-500"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto relative">
          <div className="relative">
            <button 
              onClick={() => setShowColMenu(!showColMenu)}
              className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-3 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 border border-white/10"
            >
              <Eye className="w-5 h-5" />
              Sütunlar
            </button>
            {showColMenu && (
              <div className="absolute right-0 top-full mt-2 w-48 bg-slate-800 border border-white/10 rounded-xl shadow-2xl p-2 z-50">
                {Object.keys(visibleColumns).map(col => {
                  if (col === 'tenant' && !isSuperAdımin) return null;
                  const labels: any = { employee: 'Personel', category: 'Kategori', date: 'Tarih', points: 'Puan', tenant: 'ŞŞirket' };
                  return (
                    <label key={col} className="flex items-center gap-2 p-2 hover:bg-slate-700 rounded-lg cursor-pointer text-sm text-slate-300">
                      <input type="checkbox" checked={visibleColumns[col]} onChange={() => toggleColumn(col)} className="rounded bg-slate-900 border-white/10 text-orange-500" />
                      {labels[col]}
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <button 
            onClick={exportToCSV}
            disabled={records.length === 0}
            className="bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-50 px-4 py-3 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 border border-white/10"
          >
            <Download className="w-5 h-5" />
            İndir
          </button>
          {!isEmployee && (
            <button 
              onClick={() => setShowFormModal(true)}
              className="bg-orange-500 hover:bg-orange-400 text-slate-900 px-6 py-3 rounded-2xl font-black shadow-lg shadow-orange-500/20 transition-all flex items-center justify-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Yeni Ödül
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-800/40 border border-white/5 rounded-3xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900/50 border-b border-white/5 text-slate-400 text-sm font-bold">
                {visibleColumns.employee && (
                  <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('employee')}>
                    <div className="flex items-center gap-1">Personel <ArrowUpDown className="w-3 h-3"/></div>
                  </th>
                )}
                {(visibleColumns.tenant && isSuperAdımin) && (
                  <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('tenant')}>
                    <div className="flex items-center gap-1">ŞŞirket <ArrowUpDown className="w-3 h-3"/></div>
                  </th>
                )}
                {visibleColumns.category && (
                  <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('category')}>
                    <div className="flex items-center gap-1">Ödül Türü <ArrowUpDown className="w-3 h-3"/></div>
                  </th>
                )}
                {visibleColumns.points && (
                  <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('points')}>
                    <div className="flex items-center gap-1">Puan <ArrowUpDown className="w-3 h-3"/></div>
                  </th>
                )}
                {visibleColumns.date && (
                  <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('date')}>
                    <div className="flex items-center gap-1">Tarih <ArrowUpDown className="w-3 h-3"/></div>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="p-12 text-center"><div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto"></div></td></tr>
              ) : sortedRecords.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center">
                    <Award className="w-12 h-12 text-slate-600 mx-auto mb-4 opacity-50" />
                    <p className="text-slate-400">Kayıt bulunamadı.</p>
                  </td>
                </tr>
              ) : (
                sortedRecords.map((record) => (
                  <tr 
                    key={record.id} 
                    onClick={() => setDetailModalRecord(record)}
                    className="border-b border-white/5 hover:bg-slate-800/60 transition-colors cursor-pointer group"
                  >
                    {visibleColumns.employee && (
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          {record.employee.photoUrl ? (
                            <img src={record.employee.photoUrl} alt="" className="w-8 h-8 rounded-full object-cover" />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-white">
                              {record.employee.firstName[0]}{record.employee.lastName[0]}
                            </div>
                          )}
                          <div>
                            <p className="text-white font-bold text-sm">{record.employee.firstName} {record.employee.lastName}</p>
                            <p className="text-slate-500 text-xs">{record.employee.title || 'Personel'}</p>
                          </div>
                        </div>
                      </td>
                    )}
                    {(visibleColumns.tenant && isSuperAdımin) && (
                      <td className="p-4 text-sm text-orange-300 font-medium">{record.tenant?.name || '-'}</td>
                    )}
                    {visibleColumns.category && (
                      <td className="p-4 text-sm text-slate-300">{record.category?.name}</td>
                    )}
                    {visibleColumns.points && (
                      <td className="p-4 text-sm font-bold text-orange-400">+{record.category?.points || 0}</td>
                    )}
                    {visibleColumns.date && (
                      <td className="p-4 text-sm text-slate-300">{format(new Date(record.date), 'dd.MM.yyyy')}</td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {detailModalRecord && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-900 border border-white/10 rounded-3xl p-6 w-full max-w-2xl shadow-2xl relative">
            <button onClick={() => setDetailModalRecord(null)} className="absolute right-4 top-4 text-slate-400 hover:text-white bg-slate-800 p-2 rounded-full">
              <X className="w-5 h-5" />
            </button>
            <div className="flex justify-between items-start mb-6 pr-8">
              <h2 className="text-2xl font-black text-white flex items-center gap-3">
                <Award className="w-6 h-6 text-orange-500" /> Ödül Detayıı
              </h2>
              {isSuperAdımin && detailModalRecord.tenant && (
                <div className="bg-orange-500/10 border border-orange-500/20 px-3 py-1.5 rounded-xl text-orange-300 text-sm font-bold flex items-center gap-2 shadow-inner">
                  <Building2 className="w-4 h-4" />
                  {detailModalRecord.tenant.name}
                </div>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-slate-800/50 p-4 rounded-2xl border border-white/5">
                <p className="text-slate-500 text-xs font-bold uppercase mb-1">Kategori / Puan</p>
                <p className="text-orange-400 font-bold">{detailModalRecord.category?.name} (+{detailModalRecord.category?.points || 0})</p>
              </div>
              <div className="bg-slate-800/50 p-4 rounded-2xl border border-white/5">
                <p className="text-slate-500 text-xs font-bold uppercase mb-1">Tarih</p>
                <p className="text-white">{format(new Date(detailModalRecord.date), 'dd MMMM yyyy', { locale: tr })}</p>
              </div>
              <div className="bg-slate-800/50 p-4 rounded-2xl border border-white/5">
                <p className="text-slate-500 text-xs font-bold uppercase mb-1">Personel</p>
                <p className="text-white font-bold">{detailModalRecord.employee.firstName} {detailModalRecord.employee.lastName}</p>
              </div>
              <div className="bg-slate-800/50 p-4 rounded-2xl border border-white/5">
                <p className="text-slate-500 text-xs font-bold uppercase mb-1">Onaylayan</p>
                <p className="text-slate-300">{detailModalRecord.approvedBy ? `${detailModalRecord.approvedBy.firstName} ${detailModalRecord.approvedBy.lastName}` : 'Sistem'}</p>
              </div>
            </div>

            <div className="bg-slate-800/50 p-5 rounded-2xl border border-white/5 mb-6">
               <p className="text-slate-500 text-xs font-bold uppercase mb-2">Ödül Açıklaması</p>
               <p className="text-slate-300 leading-relaxed">{detailModalRecord.description}</p>
            </div>

            {(() => {
              let pçağrısıedAttachments = [];
              try {
                pçağrısıedAttachments = typeof detailModalRecord.attachments === 'string'
                  ? JSON.pçağrısıe(detailModalRecord.attachments)
                  : (detailModalRecord.attachments || []);
              } catch (e) {}

              if (pçağrısıedAttachments.length > 0) {
                return (
                  <div className="bg-slate-800/50 p-5 rounded-2xl border border-white/5 mb-6">
                    <p className="text-slate-500 text-xs font-bold uppercase mb-3">Ekli Dosyalar ve Belgeler</p>
                    <div className="space-y-2">
                      {pçağrısıedAttachments.map((file: any, idx: number) => (
                        <div key={idx} className="flex items-center justify-between bg-slate-900/50 p-3 rounded-xl border border-white/5">
                          <div className="flex items-center gap-3">
                            <span className="text-2xl">📄</span>
                            <div>
                              <a href={file.url} target="_blank" rel="noreferrer" className="text-sm font-bold text-white hover:text-slate-500 block transition-colors">
                                {file.name}
                              </a>
                              <span className="text-xs text-slate-500">{file.stage}</span>
                            </div>
                          </div>
                          <a href={file.url} download target="_blank" rel="noreferrer" className="px-3 py-1.5 bg-slate-1000/20 hover:bg-slate-1000/30 text-slate-500 rounded-lg text-xs font-bold transition-colors">
                            İndir
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }
              return null;
            })()}
          </div>
        </div>
      )}

      <RewardFormModal
        isOpen={showFormModal}
        onClose={() => setShowFormModal(false)}
        onSuccess={fetchRecords}
        tenantId={tenantId}
        isSuperAdımin={isSuperAdımin}
      />
    </div>
  );
}
