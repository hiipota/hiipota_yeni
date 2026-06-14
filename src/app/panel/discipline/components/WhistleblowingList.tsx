"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { Search, ShieldAlert, ArrowUpDown, Eye, X, Download, Building2 } from 'lucide-react';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { clsx } from 'clsx';

interface WhistleblowingListProps {
  tenantId?: string | null;
  isSuperAdımin?: boolean;
  initialFilter?: { status?: string };
}

export default function WhistleblowingList({ tenantId, isSuperAdımin, initialFilter }: WhistleblowingListProps) {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Table States
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc'|'desc' } | null>({ key: 'createdAt', direction: 'desc' });
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({
    ticketNumber: true,
    subject: true,
    reporter: true,
    createdAt: true,
    status: true,
    tenant: true
  });
  const [showColMenu, setShowColMenu] = useState(false);
  const [detailModalRecord, setDetailModalRecord] = useState<any>(null);

  useEffect(() => {
    fetchTickets();
  }, [tenantId]);

  const fetchTickets = async () => {
    setLoading(true);
    let url = `/api/whistleblowing?tenantId=${tenantId || ''}`;
    if (initialFilter?.status) {
      url += `&status=${initialFilter.status}`;
    }
    try {
      const res = await fetch(url);
      const data = await res.json();
      if (!data.error) setTickets(data.tickets || []);
    } catch (error) {
      console.error(error);
    }
    setLoading(false);
  };

  const handleSort = (key: string) => {
    let direction: 'asc'|'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const filteredTickets = useMemo(() => {
    return tickets.filter(t => 
      t.subject?.toLowerCase().includes(search.toLowerCase()) || 
      t.ticketNumber?.toLowerCase().includes(search.toLowerCase())
    );
  }, [tickets, search]);

  const sortedTickets = useMemo(() => {
    let sortableItems = [...filteredTickets];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        let aVal = a[sortConfig.key];
        let bVal = b[sortConfig.key];
        
        if (sortConfig.key === 'reporter') {
          aVal = a.isAnonymous ? 'Anonim' : `${a.reporter?.firstName} ${a.reporter?.lastName}`;
          bVal = b.isAnonymous ? 'Anonim' : `${b.reporter?.firstName} ${b.reporter?.lastName}`;
        } else if (sortConfig.key === 'tenant') {
          aVal = a.tenant?.name;
          bVal = b.tenant?.name;
        } else if (sortConfig.key === 'createdAt') {
          aVal = new Date(a.createdAt).getTime();
          bVal = new Date(b.createdAt).getTime();
        }

        if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return sortableItems;
  }, [filteredTickets, sortConfig]);

  const toggleColumn = (key: string) => {
    setVisibleColumns(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'NEW': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'INVESTIGATING': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      case 'RESOLVED': return 'bg-green-500/20 text-green-400 border-green-500/30';
      default: return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  };

  const getStatusText = (status: string) => {
    switch(status) {
      case 'NEW': return 'Yeni İhbar';
      case 'INVESTIGATING': return 'İnceleniyor';
      case 'RESOLVED': return 'Çözümlendi';
      default: return status;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div className="relative flex-1 max-w-md w-full group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-red-400 transition-colors" />
          <input 
            type="text" 
            placeholder="İhbar No veya Konu ara..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-slate-900/50 border border-white/5 rounded-2xl text-white focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/50 transition-all placeholder-slate-500"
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
                  const labels: any = { ticketNumber: 'İhbar No', subject: 'Konu', reporter: 'Bildiren', createdAt: 'Tarih', status: 'Durum', tenant: 'ŞŞirket' };
                  return (
                    <label key={col} className="flex items-center gap-2 p-2 hover:bg-slate-700 rounded-lg cursor-pointer text-sm text-slate-300">
                      <input type="checkbox" checked={visibleColumns[col]} onChange={() => toggleColumn(col)} className="rounded bg-slate-900 border-white/10 text-red-500" />
                      {labels[col]}
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-800/40 border border-white/5 rounded-3xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900/50 border-b border-white/5 text-slate-400 text-sm font-bold">
                {visibleColumns.ticketNumber && (
                  <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('ticketNumber')}>
                    <div className="flex items-center gap-1">İhbar No <ArrowUpDown className="w-3 h-3"/></div>
                  </th>
                )}
                {visibleColumns.subject && (
                  <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('subject')}>
                    <div className="flex items-center gap-1">Konu <ArrowUpDown className="w-3 h-3"/></div>
                  </th>
                )}
                {(visibleColumns.tenant && isSuperAdımin) && (
                  <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('tenant')}>
                    <div className="flex items-center gap-1">ŞŞirket <ArrowUpDown className="w-3 h-3"/></div>
                  </th>
                )}
                {visibleColumns.reporter && (
                  <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('reporter')}>
                    <div className="flex items-center gap-1">Bildiren <ArrowUpDown className="w-3 h-3"/></div>
                  </th>
                )}
                {visibleColumns.createdAt && (
                  <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('createdAt')}>
                    <div className="flex items-center gap-1">Tarih <ArrowUpDown className="w-3 h-3"/></div>
                  </th>
                )}
                {visibleColumns.status && (
                  <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('status')}>
                    <div className="flex items-center gap-1">Durum <ArrowUpDown className="w-3 h-3"/></div>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="p-12 text-center"><div className="w-8 h-8 border-4 border-red-500 border-t-transparent rounded-full animate-spin mx-auto"></div></td></tr>
              ) : sortedTickets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center">
                    <ShieldAlert className="w-12 h-12 text-slate-600 mx-auto mb-4 opacity-50" />
                    <p className="text-slate-400">Kayıt bulunamadı.</p>
                  </td>
                </tr>
              ) : (
                sortedTickets.map((record) => (
                  <tr 
                    key={record.id} 
                    onClick={() => setDetailModalRecord(record)}
                    className="border-b border-white/5 hover:bg-slate-800/60 transition-colors cursor-pointer group"
                  >
                    {visibleColumns.ticketNumber && (
                      <td className="p-4 font-mono text-sm text-slate-300">{record.ticketNumber}</td>
                    )}
                    {visibleColumns.subject && (
                      <td className="p-4 text-sm font-bold text-white">{record.subject}</td>
                    )}
                    {(visibleColumns.tenant && isSuperAdımin) && (
                      <td className="p-4 text-sm text-red-300 font-medium">{record.tenant?.name || '-'}</td>
                    )}
                    {visibleColumns.reporter && (
                      <td className="p-4">
                        {record.isAnonymous || !record.reporter ? (
                           <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-slate-700/50 border border-slate-600/50">
                             <div className="w-2 h-2 rounded-full bg-slate-400"></div>
                             <span className="text-sm font-medium text-slate-300">Gizli Profil</span>
                           </div>
                        ) : (
                           <span className="text-sm text-slate-300">{record.reporter.firstName} {record.reporter.lastName}</span>
                        )}
                      </td>
                    )}
                    {visibleColumns.createdAt && (
                      <td className="p-4 text-sm text-slate-300">{format(new Date(record.createdAt), 'dd.MM.yyyy')}</td>
                    )}
                    {visibleColumns.status && (
                      <td className="p-4">
                        <span className={clsx("px-3 py-1 text-xs font-bold rounded-lg border", getStatusColor(record.status))}>
                          {getStatusText(record.status)}
                        </span>
                      </td>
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
                <ShieldAlert className="w-6 h-6 text-red-500" /> İhbar Detayıı
              </h2>
              {isSuperAdımin && detailModalRecord.tenant && (
                <div className="bg-red-500/10 border border-red-500/20 px-3 py-1.5 rounded-xl text-red-300 text-sm font-bold flex items-center gap-2 shadow-inner">
                  <Building2 className="w-4 h-4" />
                  {detailModalRecord.tenant.name}
                </div>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-slate-800/50 p-4 rounded-2xl border border-white/5">
                <p className="text-slate-500 text-xs font-bold uppercase mb-1">İhbar Numarası</p>
                <p className="text-white font-mono">{detailModalRecord.ticketNumber}</p>
              </div>
              <div className="bg-slate-800/50 p-4 rounded-2xl border border-white/5">
                <p className="text-slate-500 text-xs font-bold uppercase mb-1">Tarih</p>
                <p className="text-white">{format(new Date(detailModalRecord.createdAt), 'dd MMMM yyyy HH:mm', { locale: tr })}</p>
              </div>
              <div className="bg-slate-800/50 p-4 rounded-2xl border border-white/5">
                <p className="text-slate-500 text-xs font-bold uppercase mb-1">Bildiren</p>
                <p className="text-white font-bold">{detailModalRecord.isAnonymous ? 'Anonim (Gizli Tutuluyor)' : `${detailModalRecord.reporter?.firstName} ${detailModalRecord.reporter?.lastName}`}</p>
              </div>
              <div className="bg-slate-800/50 p-4 rounded-2xl border border-white/5">
                <p className="text-slate-500 text-xs font-bold uppercase mb-1">Durum</p>
                <span className={clsx("px-3 py-1 text-xs font-bold rounded-lg border", getStatusColor(detailModalRecord.status))}>
                  {getStatusText(detailModalRecord.status)}
                </span>
              </div>
            </div>

            <div className="bg-red-900/10 p-5 rounded-2xl border border-red-500/20 mb-6">
               <p className="text-red-500 text-xs font-bold uppercase mb-2">Konu</p>
               <p className="text-white font-bold text-lg mb-4">{detailModalRecord.subject}</p>
               
               <p className="text-slate-500 text-xs font-bold uppercase mb-2">Detayılı Açıklama</p>
               <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">{detailModalRecord.description}</p>
            </div>
            
            <div className="flex justify-end gap-3 mt-6">
              <button className="px-6 py-2 rounded-xl bg-slate-800 text-white font-bold hover:bg-slate-700 transition-colors">Yazdır</button>
              <button className="px-6 py-2 rounded-xl bg-red-600 text-white font-bold hover:bg-red-500 transition-colors shadow-lg shadow-red-500/20">İncelemeye Al</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
