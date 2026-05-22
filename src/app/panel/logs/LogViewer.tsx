"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { 
  Download, Archive, ShieldCheck, Search, Calendar, Activity, 
  Users, AlertTriangle, ChevronRight, FileText, Trash2, 
  Mail, ArrowUpDown, ArrowUp, ArrowDown, GripVertical, CheckSquare, Square, RefreshCcw,
  Globe, Tag, Settings, Clock, Check, Save
} from "lucide-react";
import { clsx } from "clsx";
import ModuleBanner from "@/components/ModuleBanner";

export default function LogViewer({ initialLogs, isSuperAdmin, tenants }: { initialLogs: any[], isSuperAdmin: boolean, tenants?: any[] }) {
  const [logs, setLogs] = useState(initialLogs);
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' }>({ key: 'createdAt', direction: 'desc' });
  const [pageSize, setPageSize] = useState(30);
  const [currentPage, setCurrentPage] = useState(1);
  const [widths, setWidths] = useState<Record<string, number>>({
    select: 40,
    date: 140,
    user: 160,
    type: 100,
    category: 100,
    tenant: 130,
    ip: 100,
    detail: 400
  });

  const [retentionValues, setRetentionValues] = useState<Record<string, number>>(
    Object.fromEntries(tenants?.map(t => [t.id, t.logRetentionDays || 365]) || [])
  );
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const isFiltered = !!(search || dateFilter);

  const handleSort = (key: string) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
    }));
  };

  const filteredLogs = useMemo(() => logs.filter(l => {
    const matchSearch = (l.content || "").toLowerCase().includes(search.toLowerCase()) || 
                        (l.user?.username || "").toLowerCase().includes(search.toLowerCase()) ||
                        (l.type || "").toLowerCase().includes(search.toLowerCase()) ||
                        (l.category || "").toLowerCase().includes(search.toLowerCase());
    const matchDate = dateFilter ? new Date(l.createdAt).toISOString().startsWith(dateFilter) : true;
    return matchSearch && matchDate;
  }), [logs, search, dateFilter]);

  const sortedLogs = useMemo(() => [...filteredLogs].sort((a, b) => {
    let aVal: any = a[sortConfig.key];
    let bVal: any = b[sortConfig.key];
    if (sortConfig.key === 'user') { aVal = a.user?.username || ''; bVal = b.user?.username || ''; }
    if (sortConfig.key === 'tenant') { aVal = a.tenant?.name || ''; bVal = b.tenant?.name || ''; }
    if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  }), [filteredLogs, sortConfig]);

  const paginatedLogs = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedLogs.slice(start, start + pageSize);
  }, [sortedLogs, currentPage, pageSize]);

  const totalPages = Math.ceil(sortedLogs.length / pageSize);

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === paginatedLogs.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(paginatedLogs.map(l => l.id)));
  };

  const startResize = (key: string, e: React.MouseEvent) => {
    const resizing = { key, startX: e.pageX, startWidth: widths[key] };
    const handleMove = (ev: MouseEvent) => {
      const diff = ev.pageX - resizing.startX;
      setWidths(prev => ({ ...prev, [key]: Math.max(40, resizing.startWidth + diff) }));
    };
    const handleUp = () => {
      document.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseup', handleUp);
    };
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleUp);
  };

  const exportExcel = async () => {
    const targetLogs = selectedIds.size > 0 ? sortedLogs.filter(l => selectedIds.has(l.id)) : sortedLogs;
    const wsData = targetLogs.map(l => ({
      Tarih: new Date(l.createdAt).toLocaleString("tr-TR"),
      Kullanıcı: l.user?.username || "Sistem",
      Şirket: l.tenant?.name || "-",
      Aksiyon_Tipi: l.type,
      Kategori: l.category || "GENERAL",
      IP: l.ipAddress || "0.0.0.0",
      Detay: l.content,
    }));
    const XLSX = await import("xlsx");
    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "AuditLogs");
    XLSX.writeFile(wb, "AuditLogs.xlsx");
  };

  const clearLogs = async (mode: 'all' | 'filtered' | 'selected' | 'mail-and-clear') => {
    let count = mode === 'all' ? logs.length : mode === 'selected' ? selectedIds.size : sortedLogs.length;
    let message = `Seçili olan ${count} kaydı işleme alıyorsunuz. Onaylıyor musunuz?`;
    if (!confirm(message)) return;

    try {
      const endpoint = mode === 'mail-and-clear' ? "/api/admin/logs/mail-and-clear" : "/api/admin/logs/clear";
      const body: any = mode === 'all' ? { all: true } : mode === 'selected' ? { ids: Array.from(selectedIds) } : { beforeDate: dateFilter, search };
      const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (res.ok) { window.location.reload(); }
    } catch (e) { alert("Hata oluştu."); }
  };

  const updateRetention = async (tenantId: string, days: number) => {
    setUpdatingId(tenantId);
    try {
      await fetch("/api/admin/tenants/retention", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId, days })
      });
      // Alert yerine buton üzerinde başarı göstermeyi tercih edebiliriz ama kullanıcı alert'e alışık olabilir.
      // Ancak döngüyü kırmak için alert'i kaldırıp buton durumunu değiştirmek daha sağlıklı.
    } catch (e) { 
      alert("Hata."); 
    } finally {
      setTimeout(() => setUpdatingId(null), 1500);
    }
  };

  const SortIcon = ({ colKey }: { colKey: string }) => {
    if (sortConfig.key !== colKey) return <ArrowUpDown className="w-3 h-3 opacity-30" />;
    return sortConfig.direction === 'asc' ? <ArrowUp className="w-3 h-3 text-indigo-600" /> : <ArrowDown className="w-3 h-3 text-indigo-600" />;
  };

  return (
    <div className="space-y-4">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="SİSTEM DENETİM KAYITLARI"
          subtitle="Yüksek güvenlikli log izleme ve saklama politikası yönetimi."
          icon={<ShieldCheck className="w-6 h-6 text-indigo-500" />}
          rightContent={
            <div className="flex items-center gap-2">
              <button onClick={() => window.location.reload()} className="p-2 bg-slate-100 dark:bg-white/5 rounded-lg"><RefreshCcw className="w-4 h-4" /></button>
              <button onClick={exportExcel} className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-bold text-[10px] uppercase flex items-center gap-2"><Download className="w-3 h-3" />Excel</button>
              {isSuperAdmin && !isFiltered && <button onClick={() => clearLogs('all')} className="px-4 py-2 bg-rose-600 text-white rounded-lg font-bold text-[10px] uppercase flex items-center gap-2"><Trash2 className="w-3 h-3" />Temizle</button>}
            </div>
          }
        />
      </div>

      {isSuperAdmin && tenants && (
        <div className="bg-white dark:bg-white/5 p-4 rounded-3xl border border-slate-100 dark:border-white/5 shadow-sm">
            <h3 className="text-xs font-black uppercase italic text-slate-400 mb-4 flex items-center gap-2">
                <Clock className="w-4 h-4" /> Otomatik Arşivleme Politikası (Şirket Bazlı)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {tenants.map(t => (
                    <div key={t.id} className="flex items-center justify-between bg-slate-50 dark:bg-white/5 p-3 rounded-xl border border-transparent hover:border-indigo-500/20 transition-all">
                        <span className="text-[10px] font-bold uppercase truncate max-w-[100px]">{t.name}</span>
                        <div className="flex items-center gap-2">
                            <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-lg overflow-hidden">
                                <input 
                                    type="number" 
                                    value={retentionValues[t.id] ?? ""} 
                                    onChange={(e) => {
                                        const val = parseInt(e.target.value);
                                        setRetentionValues(prev => ({ ...prev, [t.id]: isNaN(val) ? 0 : val }));
                                    }}
                                    className="w-14 px-2 py-1 bg-transparent border-none text-[10px] font-bold focus:ring-0 outline-none"
                                />
                                <span className="pr-2 text-[8px] font-black text-slate-400 uppercase italic">Gün</span>
                            </div>
                            <button 
                                onClick={() => updateRetention(t.id, retentionValues[t.id])}
                                disabled={updatingId === t.id}
                                className={clsx(
                                    "p-1.5 rounded-lg transition-all",
                                    updatingId === t.id ? "bg-emerald-500 text-white" : "bg-indigo-600 hover:bg-indigo-700 text-white"
                                )}
                            >
                                {updatingId === t.id ? <Check className="w-3 h-3" /> : <Save className="w-3 h-3" />}
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-white/5 p-3 rounded-2xl border border-slate-100 dark:border-white/5 shadow-sm">
        <div className="relative flex-1 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Ara (İşlem, Kategori, IP...)" value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-11 pr-4 py-2 bg-slate-50 dark:bg-white/5 border-none rounded-xl text-xs font-bold italic outline-none focus:ring-2 focus:ring-indigo-600" />
        </div>
        <div className="relative">
          <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)} className="pl-11 pr-4 py-2 bg-slate-50 dark:bg-white/5 border-none rounded-xl text-xs font-bold italic outline-none focus:ring-2 focus:ring-indigo-600" />
        </div>
      </div>

      {(isFiltered || selectedIds.size > 0) && (
        <div className="sticky top-4 z-50 flex items-center justify-between bg-indigo-900 text-white p-3 rounded-2xl shadow-2xl animate-in fade-in slide-in-from-top-4">
            <div className="flex items-center gap-4 px-2">
                <Activity className="w-4 h-4 text-indigo-200" />
                <p className="text-xs font-bold">{selectedIds.size > 0 ? `${selectedIds.size} Seçildi` : `${sortedLogs.length} Filtrelendi`}</p>
            </div>
            <div className="flex items-center gap-2">
                <button onClick={() => clearLogs('mail-and-clear')} className="px-4 py-2 bg-emerald-500 text-white rounded-lg font-black text-[10px] uppercase flex items-center gap-2"><Mail className="w-3.5 h-3.5" />Mail & Sil</button>
                <button onClick={() => clearLogs(selectedIds.size > 0 ? 'selected' : 'filtered')} className="px-4 py-2 bg-rose-500 text-white rounded-lg font-black text-[10px] uppercase flex items-center gap-2"><Trash2 className="w-3.5 h-3.5" />Sil</button>
                <button onClick={() => { setSearch(""); setDateFilter(""); setSelectedIds(new Set()); }} className="px-3 py-2 bg-white/10 text-white rounded-lg font-black text-[10px] uppercase">İptal</button>
            </div>
        </div>
      )}

      <div className="bg-white dark:bg-white/5 rounded-3xl border border-slate-100 dark:border-white/5 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[11px] border-collapse table-fixed">
            <thead>
              <tr className="border-b border-slate-100 dark:border-white/5 bg-slate-50 dark:bg-white/10 select-none">
                <th style={{ width: widths.select }} className="px-4 py-3"><button onClick={toggleSelectAll}>{selectedIds.size === paginatedLogs.length && paginatedLogs.length > 0 ? <CheckSquare className="w-4 h-4 text-indigo-600" /> : <Square className="w-4 h-4 text-slate-400" />}</button></th>
                <th style={{ width: widths.date }} className="relative px-2 py-3 font-black text-slate-400 uppercase italic cursor-pointer group" onClick={() => handleSort('createdAt')}>Tarih <SortIcon colKey="createdAt" /><div onMouseDown={(e) => startResize('date', e)} className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize opacity-0 group-hover:opacity-100 bg-indigo-400" /></th>
                <th style={{ width: widths.user }} className="relative px-4 py-3 font-black text-slate-400 uppercase italic cursor-pointer group" onClick={() => handleSort('user')}>Kullanıcı <SortIcon colKey="user" /><div onMouseDown={(e) => startResize('user', e)} className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize opacity-0 group-hover:opacity-100 bg-indigo-400" /></th>
                <th style={{ width: widths.category }} className="relative px-4 py-3 font-black text-slate-400 uppercase italic cursor-pointer group" onClick={() => handleSort('category')}>Kategori <SortIcon colKey="category" /><div onMouseDown={(e) => startResize('category', e)} className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize opacity-0 group-hover:opacity-100 bg-indigo-400" /></th>
                <th style={{ width: widths.type }} className="relative px-4 py-3 font-black text-slate-400 uppercase italic cursor-pointer group" onClick={() => handleSort('type')}>Tip <SortIcon colKey="type" /><div onMouseDown={(e) => startResize('type', e)} className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize opacity-0 group-hover:opacity-100 bg-indigo-400" /></th>
                {isSuperAdmin && <th style={{ width: widths.tenant }} className="relative px-4 py-3 font-black text-slate-400 uppercase italic cursor-pointer group" onClick={() => handleSort('tenant')}>Şirket <SortIcon colKey="tenant" /><div onMouseDown={(e) => startResize('tenant', e)} className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize opacity-0 group-hover:opacity-100 bg-indigo-400" /></th>}
                <th style={{ width: widths.ip }} className="relative px-4 py-3 font-black text-slate-400 uppercase italic cursor-pointer group" onClick={() => handleSort('ipAddress')}>IP <SortIcon colKey="ipAddress" /><div onMouseDown={(e) => startResize('ip', e)} className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize opacity-0 group-hover:opacity-100 bg-indigo-400" /></th>
                <th style={{ width: widths.detail }} className="relative px-4 py-3 font-black text-slate-400 uppercase italic group">Detay<div onMouseDown={(e) => startResize('detail', e)} className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize opacity-0 group-hover:opacity-100 bg-indigo-400" /></th>
                <th className="w-10 px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-white/5">
              {paginatedLogs.map(l => (
                <tr key={l.id} className={clsx("hover:bg-slate-50 transition-all group", selectedIds.has(l.id) && "bg-indigo-50 dark:bg-indigo-900/10")}>
                  <td className="px-4 py-1.5"><button onClick={() => toggleSelect(l.id)}>{selectedIds.has(l.id) ? <CheckSquare className="w-3.5 h-3.5 text-indigo-600" /> : <Square className="w-3.5 h-3.5 text-slate-300" />}</button></td>
                  <td className="px-2 py-1.5 font-bold italic text-slate-500 whitespace-nowrap overflow-hidden text-ellipsis">{new Date(l.createdAt).toLocaleString("tr-TR")}</td>
                  <td className="px-4 py-1.5">
                    <div className="flex items-center gap-2 truncate">
                        <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[8px] font-black">{l.user?.username?.charAt(0) || "S"}</div>
                        <span className="font-black uppercase text-[10px]">{l.user?.username || "Sistem"}</span>
                    </div>
                  </td>
                  <td className="px-4 py-1.5"><span className="flex items-center gap-1 text-[9px] font-bold text-indigo-600 uppercase italic"><Tag className="w-2.5 h-2.5" /> {l.category || "GENERAL"}</span></td>
                  <td className="px-4 py-1.5"><span className={clsx("px-2 py-0.5 rounded text-[8px] font-black uppercase italic", l.type?.includes("DELETE") ? "bg-rose-50 text-rose-600" : "bg-blue-50 text-blue-600")}>{l.type}</span></td>
                  {isSuperAdmin && <td className="px-4 py-1.5 text-[9px] font-bold text-slate-400 uppercase truncate">{l.tenant?.name || "-"}</td>}
                  <td className="px-4 py-1.5 text-[9px] font-bold text-slate-400 font-mono">{l.ipAddress || "0.0.0.0"}</td>
                  <td className="px-4 py-1.5 text-[10px] font-medium text-slate-600 truncate" title={l.content}>{l.content}</td>
                  <td className="px-4 py-1.5 text-right"><button className="opacity-0 group-hover:opacity-100 transition-opacity"><ChevronRight className="w-3 h-3 text-slate-300" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-between p-4 bg-white dark:bg-white/5 rounded-3xl border border-slate-100 dark:border-white/5">
        <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase italic text-slate-400">Sayfa Başına:</span>
            <select value={pageSize} onChange={e => { setPageSize(parseInt(e.target.value)); setCurrentPage(1); }} className="bg-slate-50 dark:bg-white/5 border-none rounded-lg text-[10px] font-bold outline-none px-2 py-1">
                <option value={10}>10</option><option value={30}>30</option><option value={50}>50</option><option value={100}>100</option>
            </select>
        </div>
        <div className="flex items-center gap-2">
            <button disabled={currentPage === 1} onClick={() => setCurrentPage(prev => prev - 1)} className="p-2 disabled:opacity-30"><ChevronRight className="w-4 h-4 rotate-180" /></button>
            <span className="text-[10px] font-black italic">{currentPage} / {totalPages || 1}</span>
            <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(prev => prev + 1)} className="p-2 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
        </div>
      </div>
    </div>
  );
}
