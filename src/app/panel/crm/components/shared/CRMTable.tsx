"use client";

import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowUpDown, Search, Download, 
  X, Maximize2, MoreHorizontal, MapPin, 
  Target, Shield, User, Globe, AlertCircle, CheckSquare, Square, Mail, Layers, ChevronDown,
  DollarSign, Calendar
} from "lucide-react";
import Link from 'next/link';
import { toast } from 'react-hot-toast';

interface CRMTableProps {
  title: string;
  data: any[];
  onClose: () => void;
  onMapFocus?: (lat: number, lng: number, id: string) => void;
}

export default function CRMTable({ title, data, onClose, onMapFocus }: CRMTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({
    companyName: 200,
    contactPerson: 140,
    industry: 100,
    status: 100,
    priority: 90,
    potentialValue: 120,
    phone: 120,
    email: 160,
    source: 100,
    assignedTo: 140,
    lastVisitAt: 130,
    amount: 120,
    validUntil: 130
  });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkStatusOpen, setIsBulkStatusOpen] = useState(false);
  const [isBulkEmailOpen, setIsBulkEmailOpen] = useState(false);
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);

  const resizingRef = useRef<{ key: string, startX: number, startWidth: number } | null>(null);

  // Load persistence
  useEffect(() => {
    const savedWidths = localStorage.getItem('crm_table_widths_v2');
    if (savedWidths) setColumnWidths(JSON.parse(savedWidths));
    
    const savedSort = localStorage.getItem('crm_table_sort_v2');
    if (savedSort) setSortConfig(JSON.parse(savedSort));

    fetch('/api/crm/config/mail').then(res => res.json()).then(data => setTemplates(data));
  }, []);

  // Save persistence
  useEffect(() => {
    localStorage.setItem('crm_table_widths_v2', JSON.stringify(columnWidths));
  }, [columnWidths]);

  useEffect(() => {
    localStorage.setItem('crm_table_sort_v2', JSON.stringify(sortConfig));
  }, [sortConfig]);

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig?.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const onMouseDown = (key: string, e: React.MouseEvent) => {
    resizingRef.current = { key, startX: e.pageX, startWidth: columnWidths[key] || 150 };
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    document.body.style.cursor = 'col-resize';
  };

  const onMouseMove = (e: MouseEvent) => {
    if (!resizingRef.current) return;
    const diff = e.pageX - resizingRef.current.startX;
    const newWidth = Math.max(60, resizingRef.current.startWidth + diff);
    setColumnWidths(prev => ({ ...prev, [resizingRef.current!.key]: newWidth }));
  };

  const onMouseUp = () => {
    resizingRef.current = null;
    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('mouseup', onMouseUp);
    document.body.style.cursor = 'default';
  };

  const handleExport = async () => {
    const exportData = sortedData.map(item => ({
      "Firma Adı": item.companyName,
      "Yetkili": item.contactPerson,
      "Sektör": item.industry || "-",
      "Durum": item.status,
      "Öncelik": item.priority || "NORMAL",
      "Potansiyel (TL)": item.potentialValue,
      "Telefon": item.phone,
      "E-Posta": item.email,
      "Kaynak": item.source || "-",
      "Atanan": typeof item.assignedTo === 'string' ? item.assignedTo : 'SİSTEM',
      "Son Ziyaret": item.lastVisitAt ? new Date(item.lastVisitAt).toLocaleDateString('tr-TR') : "-"
    }));

    const XLSX = await import("xlsx");
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "CRM Verileri");
    XLSX.writeFile(wb, `${title}_CRM_Export.xlsx`);
  };

  const filteredData = data.filter(item => 
    item.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.contactPerson.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const sortedData = [...filteredData].sort((a, b) => {
    if (!sortConfig) return 0;
    const { key, direction } = sortConfig;
    
    let aVal = a[key];
    let bVal = b[key];

    if (aVal < bVal) return direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return direction === 'asc' ? 1 : -1;
    return 0;
  });

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredData.length) setSelectedIds([]);
    else setSelectedIds(filteredData.map(item => item.id));
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleBulkStatusChange = async (newStatus: string) => {
    try {
      const res = await fetch('/api/crm/leads/bulk', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, status: newStatus })
      });
      if (res.ok) {
        toast.success(`${selectedIds.length} aday güncellendi`);
        setSelectedIds([]);
        setIsBulkStatusOpen(false);
        onClose(); // Reload data
      }
    } catch (e) {
      toast.error("Hata oluştu");
    }
  };

  const handleBulkEmailSend = async () => {
    if (!selectedTemplate) {
      toast.error("Lütfen bir şablon seçin");
      return;
    }
    try {
      const res = await fetch('/api/crm/leads/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          ids: selectedIds, 
          subject: selectedTemplate.subject, 
          body: selectedTemplate.body 
        })
      });
      if (res.ok) {
        toast.success(`${selectedIds.length} kişiye e-posta gönderildi`);
        setSelectedIds([]);
        setIsBulkEmailOpen(false);
      }
    } catch (e) {
      toast.error("Gönderim sırasında hata");
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4 lg:p-12 overflow-hidden">
      <div className="bg-white dark:bg-slate-900 w-full h-full rounded-[40px] shadow-2xl flex flex-col border border-white/5 overflow-hidden animate-in zoom-in-95 duration-300">
        
        {/* Header Section */}
        <div className="p-8 border-b border-gray-100 dark:border-white/5 flex flex-col lg:flex-row justify-between items-center gap-6 bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <Target className="w-6 h-6 text-white" />
             </div>
             <div>
                <h2 className="text-xl font-black italic tracking-tighter uppercase">{title}</h2>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">CRM Detay Raporu • {sortedData.length} Kayıt</p>
             </div>
          </div>

          <div className="flex items-center gap-4">
             <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="text"
                  placeholder="Firmalarda veya yetkililerde ara..."
                  className="pl-12 pr-6 py-4 bg-white dark:bg-slate-800 rounded-2xl text-[13px] font-black italic border border-gray-100 dark:border-white/10 focus:ring-4 ring-indigo-500/20 outline-none transition-all w-full lg:w-[400px] shadow-sm"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
             </div>
             <button 
                onClick={handleExport}
                className="flex items-center gap-2 px-6 py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl text-xs font-black uppercase italic transition-all shadow-lg shadow-emerald-500/20 active:scale-95"
             >
                <Download className="w-4 h-4" /> EXCEL AL
             </button>
             <button 
               onClick={onClose}
               className="p-4 bg-slate-100 dark:bg-white/5 text-slate-400 hover:text-rose-500 rounded-2xl transition-all"
             >
                <X className="w-6 h-6" />
             </button>
          </div>
        </div>

        {/* Table Section */}
        <div className="flex-1 overflow-auto custom-scrollbar bg-white dark:bg-slate-950">
          <table className="w-full border-collapse text-[10.5px]">
            <thead className="sticky top-0 z-20 bg-slate-50 dark:bg-slate-900 border-b border-gray-100 dark:border-white/5">
              <tr>
                <th className="px-4 py-4 w-10 text-center">
                   <button onClick={toggleSelectAll} className="text-indigo-600">
                      {selectedIds.length === filteredData.length ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5 text-slate-300" />}
                   </button>
                </th>
                {[
                  { key: 'companyName', label: 'FİRMA ADI', icon: Globe },
                  { key: 'contactPerson', label: 'YETKİLİ', icon: User },
                  { key: 'industry', label: 'SEKTÖR', icon: Target },
                  { key: 'status', label: 'DURUM', icon: Shield },
                  { key: 'priority', label: 'ÖNCELİK', icon: AlertCircle },
                  { key: 'potentialValue', label: 'POTANSİYEL', icon: Target },
                  { key: 'amount', label: 'TUTAR', icon: DollarSign },
                  { key: 'validUntil', label: 'GEÇERLİLİK', icon: Calendar },
                  { key: 'phone', label: 'TELEFON', icon: User },
                  { key: 'email', label: 'E-POSTA', icon: User },
                  { key: 'source', label: 'KAYNAK', icon: Globe },
                  { key: 'assignedTo', label: 'ATANAN', icon: User },
                  { key: 'lastVisitAt', label: 'SON ZİYARET', icon: Calendar }
                ].filter(col => {
                  if (col.key === 'amount' || col.key === 'validUntil') return data.some(d => d[col.key]);
                  return true;
                }).map((col) => (
                  <th 
                    key={col.key}
                    style={{ width: columnWidths[col.key] || 150 }}
                    className="relative px-4 py-4 text-left font-black tracking-widest text-slate-400 group select-none border-r border-gray-100 dark:border-white/5 last:border-r-0"
                  >
                    <div 
                      className="flex items-center gap-2 cursor-pointer hover:text-indigo-600 transition-colors"
                      onClick={() => handleSort(col.key)}
                    >
                      <col.icon className="w-3 h-3 opacity-40" />
                      <span className="truncate">{col.label}</span>
                      <ArrowUpDown className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    
                    <div 
                      onMouseDown={(e) => onMouseDown(col.key, e)}
                      className="absolute right-0 top-0 bottom-0 w-1.5 bg-transparent hover:bg-indigo-500 cursor-col-resize z-10 transition-colors"
                    />
                  </th>
                ))}
                <th className="px-4 py-4 text-center font-black tracking-widest text-slate-400">AKSİYON</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-white/2">
              {sortedData.map((row, i) => (
                <tr key={i} className={`hover:bg-indigo-50/10 dark:hover:bg-indigo-500/5 transition-colors group h-12 ${selectedIds.includes(row.id) ? 'bg-indigo-50/30 dark:bg-indigo-500/10' : ''}`}>
                  <td className="px-4 py-0 text-center border-r border-gray-50 dark:border-white/2">
                     <button onClick={() => toggleSelect(row.id)} className="text-indigo-600">
                        {selectedIds.includes(row.id) ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-slate-300 group-hover:text-slate-400" />}
                     </button>
                  </td>
                  <td className="px-4 py-0 font-black italic text-indigo-600 uppercase tracking-tight truncate border-r border-gray-50 dark:border-white/2">
                    <div className="flex items-center gap-2">
                       {row.isNeglected && (
                         <div className="w-2 h-2 bg-rose-500 rounded-full animate-pulse shadow-[0_0_8px_#f43f5e]" title="Takip Gerekli!" />
                       )}
                       <Link href={row.leadId ? `/panel/crm/customers/${row.leadId}` : `/panel/crm/customers/${row.id}`} className="hover:underline truncate">{row.companyName}</Link>
                    </div>
                  </td>
                  <td className="px-4 py-0 font-bold text-slate-700 dark:text-gray-300 uppercase truncate border-r border-gray-50 dark:border-white/2">
                     {row.contactPerson || row.title}
                  </td>
                  <td className="px-4 py-0 border-r border-gray-50 dark:border-white/2">
                     <span className="px-2 py-0.5 bg-slate-100 dark:bg-white/5 rounded-md font-black uppercase text-[8.5px] tracking-widest text-slate-500 truncate block text-center">
                       {row.industry || 'CRM'}
                     </span>
                  </td>
                  <td className="px-4 py-0 border-r border-gray-50 dark:border-white/2">
                     <span className={`px-2 py-0.5 rounded-md font-black uppercase text-[8.5px] tracking-widest text-white shadow-sm block text-center ${
                       row.status === 'WON' || row.status === 'APPROVED' ? 'bg-emerald-500' : 
                       row.status === 'LOST' || row.status === 'REJECTED' ? 'bg-rose-500' :
                       row.status === 'NEW' || row.status === 'DRAFT' ? 'bg-indigo-500' : 'bg-amber-500'
                     }`}>
                       {row.status}
                     </span>
                  </td>
                  <td className="px-4 py-0 border-r border-gray-50 dark:border-white/2">
                     <span className={`px-2 py-0.5 rounded-md font-black uppercase text-[8.5px] tracking-widest block text-center ${
                        row.priority === 'CRITICAL' ? 'bg-rose-500/10 text-rose-500' :
                        row.priority === 'IMPORTANT' ? 'bg-amber-500/10 text-amber-500' :
                        'bg-slate-100 dark:bg-white/5 text-slate-400'
                     }`}>
                        {row.priority || 'NORMAL'}
                     </span>
                  </td>
                  <td className="px-4 py-0 font-black italic border-r border-gray-50 dark:border-white/2">
                     {(row.potentialValue || row.amount)?.toLocaleString('tr-TR')} ₺
                  </td>
                  {row.amount !== undefined && row.potentialValue === undefined && (
                    <td className="px-4 py-0 font-black italic border-r border-gray-50 dark:border-white/2 text-emerald-600">
                       {row.amount?.toLocaleString('tr-TR')} ₺
                    </td>
                  )}
                  {row.validUntil !== undefined && (
                    <td className="px-4 py-0 font-medium text-slate-400 border-r border-gray-50 dark:border-white/2">
                       {row.validUntil ? new Date(row.validUntil).toLocaleDateString('tr-TR') : '-'}
                    </td>
                  )}
                  <td className="px-4 py-0 font-medium text-slate-500 border-r border-gray-50 dark:border-white/2">
                     {row.phone || '-'}
                  </td>
                  <td className="px-4 py-0 font-medium text-slate-500 border-r border-gray-50 dark:border-white/2">
                     {row.email || '-'}
                  </td>
                  <td className="px-4 py-0 border-r border-gray-50 dark:border-white/2">
                     <span className="px-2 py-0.5 bg-gray-50 dark:bg-white/5 rounded font-bold uppercase text-[8px] text-slate-400 block text-center">
                        {row.source || '-'}
                     </span>
                  </td>
                  <td className="px-4 py-0 font-bold text-slate-600 dark:text-slate-400 border-r border-gray-50 dark:border-white/2">
                     {typeof row.assignedTo === 'string' ? row.assignedTo : row.assignedTo?.firstName || 'Sistem'}
                  </td>
                  <td className="px-4 py-0 font-medium text-slate-400">
                     {row.lastVisitAt ? new Date(row.lastVisitAt).toLocaleDateString('tr-TR') : '-'}
                  </td>
                  <td className="px-4 py-0 text-center">
                     <div className="flex items-center justify-center gap-2">
                        <button 
                           onClick={() => onMapFocus && onMapFocus(row.latitude, row.longitude, row.id)}
                           className="p-2 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-rose-500 rounded-xl transition-all"
                           title="Haritada Göster"
                        >
                           <MapPin className="w-4 h-4" />
                        </button>
                        <Link href={`/panel/crm/customers/${row.id}`} className="p-2 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 text-indigo-600 rounded-xl transition-all">
                           <Maximize2 className="w-4 h-4" />
                        </Link>
                     </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Floating Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-8 py-4 rounded-[2rem] shadow-2xl flex items-center gap-8 animate-in slide-in-from-bottom-10 duration-300 z-50 border border-white/10">
             <div className="flex items-center gap-3 pr-8 border-r border-white/10">
                <div className="w-8 h-8 bg-indigo-600 rounded-xl flex items-center justify-center font-black text-sm">
                   {selectedIds.length}
                </div>
                <span className="text-xs font-black uppercase tracking-widest italic">Aday Seçildi</span>
             </div>

             <div className="flex items-center gap-4">
                <div className="relative">
                   <button 
                     onClick={() => setIsBulkStatusOpen(!isBulkStatusOpen)}
                     className="flex items-center gap-2 px-4 py-2 hover:bg-white/5 rounded-xl transition-all text-[11px] font-black uppercase tracking-widest"
                   >
                      <Layers className="w-4 h-4 text-indigo-400" /> Durum Değiştir <ChevronDown className="w-3 h-3" />
                   </button>
                   {isBulkStatusOpen && (
                     <div className="absolute bottom-full mb-2 left-0 bg-white text-slate-900 p-2 rounded-2xl shadow-2xl border border-gray-100 min-w-[180px] animate-in zoom-in-95 origin-bottom">
                        {['NEW', 'CONTACTED', 'PROPOSAL_SENT', 'NEGOTIATION', 'WON', 'LOST'].map(status => (
                          <button 
                            key={status}
                            onClick={() => handleBulkStatusChange(status)}
                            className="w-full text-left px-4 py-2 hover:bg-indigo-50 rounded-lg text-[10px] font-black uppercase tracking-widest transition-colors"
                          >
                             {status}
                          </button>
                        ))}
                     </div>
                   )}
                </div>

                <button 
                   onClick={() => setIsBulkEmailOpen(true)}
                   className="flex items-center gap-2 px-4 py-2 hover:bg-white/5 rounded-xl transition-all text-[11px] font-black uppercase tracking-widest"
                >
                   <Mail className="w-4 h-4 text-emerald-400" /> Toplu E-Posta
                </button>

                <button 
                   onClick={() => setSelectedIds([])}
                   className="flex items-center gap-2 px-4 py-2 text-rose-500 hover:bg-rose-500/10 rounded-xl transition-all text-[11px] font-black uppercase tracking-widest"
                >
                   <X className="w-4 h-4" /> Temizle
                </button>
             </div>
          </div>
        )}

        {/* Bulk Email Modal */}
        {isBulkEmailOpen && (
          <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md">
             <div className="bg-white dark:bg-slate-900 w-full max-w-xl rounded-[3rem] shadow-2xl overflow-hidden animate-in zoom-in-95">
                <div className="p-8 bg-slate-900 text-white flex justify-between items-center">
                   <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-emerald-500 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
                         <Mail className="w-5 h-5" />
                      </div>
                      <h3 className="text-lg font-black uppercase italic tracking-tighter">Toplu E-Posta Gönderimi</h3>
                   </div>
                   <button onClick={() => setIsBulkEmailOpen(false)} className="p-2 hover:bg-white/10 rounded-full"><X className="w-5 h-5" /></button>
                </div>
                <div className="p-10 space-y-6">
                   <div className="p-4 bg-indigo-50 dark:bg-indigo-500/5 border border-indigo-100 dark:border-indigo-500/10 rounded-2xl">
                      <p className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">
                         Seçili {selectedIds.length} aday için gönderilecek şablonu belirleyin.
                      </p>
                   </div>
                   
                   <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">E-POSTA ŞABLONU</label>
                      <div className="grid grid-cols-1 gap-2">
                         {templates.map(t => (
                           <button 
                             key={t.id}
                             onClick={() => setSelectedTemplate(t)}
                             className={`text-left p-4 rounded-2xl border-2 transition-all ${
                               selectedTemplate?.id === t.id 
                               ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-500/10' 
                               : 'border-gray-50 dark:border-white/5 bg-gray-50/50 hover:border-gray-200'
                             }`}
                           >
                              <p className="text-xs font-black uppercase italic">{t.type}</p>
                              <p className="text-[10px] text-slate-500 truncate mt-1">{t.subject}</p>
                           </button>
                         ))}
                      </div>
                   </div>

                   {selectedTemplate && (
                     <div className="p-6 bg-slate-50 dark:bg-white/2 rounded-2xl border border-gray-100 dark:border-white/5 animate-in slide-in-from-top-4">
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 underline">Önizleme:</p>
                        <p className="text-[10px] font-medium leading-relaxed text-slate-500 italic line-clamp-3">
                           {selectedTemplate.body}
                        </p>
                     </div>
                   )}
                </div>
                <div className="p-8 border-t border-gray-50 dark:border-white/5 flex gap-4">
                   <button onClick={() => setIsBulkEmailOpen(false)} className="flex-1 py-4 text-xs font-black uppercase tracking-widest text-slate-400">VAZGEÇ</button>
                   <button 
                     onClick={handleBulkEmailSend}
                     className="flex-[2] py-4 bg-emerald-500 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-lg shadow-emerald-500/20 hover:scale-[1.02] active:scale-100 transition-all"
                   >
                      ŞİMDİ GÖNDER ({selectedIds.length} KİŞİ)
                   </button>
                </div>
             </div>
          </div>
        )}
      </div>
    </div>
  );
}
