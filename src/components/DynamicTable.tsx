"use client";

import React, { useState, useEffect, ReactNode, useRef, useCallback } from "react";
import { 
  ChevronLeft, 
  ChevronRight, 
  Search, 
  MoreVertical, 
  Eye, 
  Edit2, 
  Trash2, 
  ChevronDown, 
  Settings, 
  ArrowUpDown, 
  ArrowUp, 
  ArrowDown,
  GripVertical,
  Download,
  Mail,
  X,
  FileCheck,
  CheckCircle2,
  Briefcase,
  AlertCircle
} from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";
import PremiumLoader from "./PremiumLoader";
import { toast } from "sonner";

interface Column {
  key: string;
  label: string;
  render?: (value: any, row: any) => ReactNode;
  width?: string;
  visible?: boolean;
  sortable?: boolean;
}

interface DynamicTableProps {
  apiEndpoint: string;
  columns: Column[];
  detailPageUrl?: string;
  onEdit?: (row: any) => void;
  onDelete?: (row: any) => void;
  onViewCV?: (row: any) => void;
  showAIInsight?: boolean;
  refreshKey?: number;
  tableName?: string; // For persistence
  isSuperAdmin?: boolean;
  onExportExcel?: () => void;
  onEmailData?: () => void;
  extraParams?: Record<string, string>;
  customActions?: { label: string; icon: ReactNode; onClick: (row: any) => void }[];
}

export default function DynamicTable({ 
  apiEndpoint, 
  columns: initialColumns, 
  detailPageUrl,
  onEdit,
  onDelete,
  onViewCV,
  showAIInsight = false,
  refreshKey,
  tableName = "general",
  isSuperAdmin = false,
  onExportExcel,
  onEmailData,
  extraParams = {},
  initialData,
  customActions
}: DynamicTableProps & { initialData?: any[] }) {
  const [data, setData] = useState<any[]>(initialData || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [columns, setColumns] = useState<Column[]>((initialColumns || []).map(c => ({ 
    ...c, 
    visible: c.visible ?? true, 
    sortable: c.sortable ?? true 
  })) as Column[]);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" } | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [resizing, setResizing] = useState<{ key: string; startX: number; startWidth: number } | null>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const isDraggingRef = useRef(false);

  const columnsRef = useRef<Column[]>(columns);
  useEffect(() => {
    columnsRef.current = columns;
  }, [columns]);

  const sortConfigRef = useRef<{ key: string; direction: "asc" | "desc" } | null>(sortConfig);
  useEffect(() => {
    sortConfigRef.current = sortConfig;
  }, [sortConfig]);

  const extraParamsStr = JSON.stringify(extraParams);

  // Preference Persistence logic
  const savePrefs = useCallback(async (updatedCols: Column[], currentSort: { key: string; direction: "asc" | "desc" } | null) => {
    // 1. LocalStorage update for instant visual persistence
    try {
      const prefs = {
        columnOrder: updatedCols.map(c => c.key),
        columns: updatedCols.reduce((acc, c) => ({
          ...acc,
          [c.key]: { visible: c.visible, width: c.width }
        }), {}),
        sortConfig: currentSort
      };
      localStorage.setItem(`table_prefs_${tableName}`, JSON.stringify(prefs));
    } catch (err) {
      console.error("LocalStorage save error:", err);
    }

    // 2. Server request for server-side backup persistence
    try {
      const serverPrefs = {
        [`table_${tableName}`]: {
          columnOrder: updatedCols.map(c => c.key),
          columns: updatedCols.reduce((acc, c) => ({
            ...acc,
            [c.key]: { visible: c.visible, width: c.width }
          }), {}),
          sortConfig: currentSort
        }
      };
      await fetch("/api/user/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferences: serverPrefs })
      });
    } catch (e) {
      console.error("Error saving table prefs to server:", e);
    }
  }, [tableName]);

  useEffect(() => {
    const loadPrefs = async () => {
      // 1. Try Loading from LocalStorage first (Zero network delay)
      let localPrefsObj: any = null;
      try {
        const localData = localStorage.getItem(`table_prefs_${tableName}`);
        if (localData) {
          localPrefsObj = JSON.parse(localData);
        }
      } catch (err) {
        console.error("LocalStorage load error:", err);
      }

      let finalCols: Column[] = (initialColumns || []).map(c => ({ 
        ...c, 
        visible: c.visible ?? true, 
        sortable: c.sortable ?? true 
      })) as Column[];

      const applyPrefs = (prefs: any) => {
        const orderedCols: Column[] = [];
        prefs.columnOrder?.forEach((key: string) => {
          const col = finalCols.find(c => c.key === key);
          if (col) {
            const prefCol = prefs.columns?.[key];
            orderedCols.push({
              ...col,
              visible: prefCol?.visible ?? col.visible,
              width: prefCol?.width ?? col.width
            });
          }
        });
        
        finalCols.forEach(col => {
          if (!orderedCols.find(c => c.key === col.key)) orderedCols.push(col);
        });

        if (prefs.sortConfig) {
          setSortConfig(prefs.sortConfig);
        }
        return orderedCols;
      };

      if (localPrefsObj) {
        setColumns(applyPrefs(localPrefsObj));
      }

      // 2. Fetch from server to sync (and fallback if local is empty)
      try {
        const res = await fetch("/api/user/preferences");
        if (res.ok) {
          const json = await res.json();
          const serverPrefs = json.preferences?.[`table_${tableName}`];
          if (serverPrefs) {
            const updatedCols = applyPrefs(serverPrefs);
            setColumns(updatedCols);
            
            // Sync it back to local storage
            try {
              localStorage.setItem(`table_prefs_${tableName}`, JSON.stringify(serverPrefs));
            } catch (e) {}
          } else if (!localPrefsObj) {
            setColumns(finalCols);
          }
        } else if (!localPrefsObj) {
          setColumns(finalCols);
        }
      } catch (e) {
        console.error("Error loading table prefs from server:", e);
        if (!localPrefsObj) {
          setColumns(finalCols);
        }
      }
    };
    loadPrefs();
  }, [tableName, initialColumns]);

  const exportToExcel = useCallback(async () => {
    const visibleCols = columns.filter(c => c.visible);
    const exportData = data.map(row => {
      const obj: any = {};
      visibleCols.forEach(col => {
        if (!col.label || col.key === "actions") return;
        let val = col.key.includes('.') ? col.key.split('.').reduce((o: any, k: string) => o?.[k], row) : row[col.key];
        if (typeof val === 'object' && val !== null) {
          if (val.firstName) val = `${val.firstName} ${val.lastName}`;
          else if (val.name) val = val.name;
        }
        obj[col.label] = val ?? "-";
      });
      return obj;
    });

    try {
      // Dinamik Import (Lazy Loading): Excel kütüphanesi sadece butona basılınca indirilir!
      const XLSX = await import("xlsx");
      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Rapor");
      XLSX.writeFile(wb, `${tableName}_${new Date().toISOString().split('T')[0]}.xlsx`);
      toast.success("Rapor başarıyla hazırlandı.");
    } catch (err) {
      toast.error("Excel modülü yüklenemedi.");
    }
  }, [data, columns, tableName]);

  useEffect(() => {
    const handleExport = () => exportToExcel();
    window.addEventListener(`export_${tableName}`, handleExport);
    return () => window.removeEventListener(`export_${tableName}`, handleExport);
  }, [exportToExcel, tableName]);

  useEffect(() => {
    const controller = new AbortController();
    const fetchData = async () => {
      // If we have initialData, we don't fetch from API unless explicitly requested (like search or page change)
      if (initialData && initialData.length > 0 && page === 1 && !search && !apiEndpoint.includes("?")) {
        // We still need to process columns and preferences
        return; 
      }
      
      if (!apiEndpoint) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "50",
          search: search,
          ...(sortConfig && { sortBy: sortConfig.key, sortOrder: sortConfig.direction }),
          ...extraParams
        });
        const res = await fetch(`${apiEndpoint}?${params.toString()}`, { signal: controller.signal });
        if (!res.ok) throw new Error(`Sunucu hatası: ${res.status}`);
        const json = await res.json();
        if (controller.signal.aborted) return;
        const list = json.data || json.employees || json.assets || json.announcements || (Array.isArray(json) ? json : []);
        setData(Array.isArray(list) ? list : []);
        setTotalPages(json.totalPages || 1);
      } catch (err: any) {
        if (err.name === 'AbortError') return;
        setError("Veriler yüklenirken bir sorun oluştu.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    const timer = setTimeout(fetchData, 300);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [apiEndpoint, page, search, refreshKey, sortConfig, extraParamsStr]);

  const handleSort = (key: string) => {
    let direction: "asc" | "desc" = "asc";
    if (sortConfig && sortConfig.key === key && sortConfig.direction === "asc") direction = "desc";
    const nextSort = { key, direction };
    setSortConfig(nextSort);
    savePrefs(columns, nextSort);
    
    // Local sort if using initialData
    if (initialData && initialData.length > 0 && page === 1 && !search) {
      const sortedData = [...data].sort((a, b) => {
        const valA = key.includes('.') ? key.split('.').reduce((o, k) => o?.[k], a) : a[key];
        const valB = key.includes('.') ? key.split('.').reduce((o, k) => o?.[k], b) : b[key];
        
        if (valA < valB) return direction === "asc" ? -1 : 1;
        if (valA > valB) return direction === "asc" ? 1 : -1;
        return 0;
      });
      setData(sortedData);
    } else {
      setPage(1);
    }
  };

  const toggleColumn = (idx: number) => {
    const newCols = [...columns];
    const key = newCols[idx].key;
    if (key === "firstName" || key === "lastName" || key === "fullName") return;
    newCols[idx].visible = !newCols[idx].visible;
    setColumns(newCols);
    savePrefs(newCols, sortConfig);
  };

  const onResizeStart = (e: React.MouseEvent, key: string, currentWidth: string) => {
    e.preventDefault();
    e.stopPropagation();
    const startWidth = parseInt(currentWidth) || 150;
    setResizing({ key, startX: e.clientX, startWidth });
  };

  useEffect(() => {
    if (!resizing) return;
    const handleMouseMove = (e: MouseEvent) => {
      const delta = e.clientX - resizing.startX;
      const newWidth = Math.max(80, resizing.startWidth + delta);
      setColumns(cols => {
        const next = cols.map(c => c.key === resizing.key ? { ...c, width: `${newWidth}px` } : c);
        return next;
      });
    };
    const handleMouseUp = () => {
      if (resizing) savePrefs(columnsRef.current, sortConfigRef.current);
      setResizing(null);
    };
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [resizing, savePrefs]);

  const visibleColumns = columns.filter(c => c.visible);

  return (
    <div className="space-y-4 animate-in fade-in duration-700 relative">
      <div className="flex justify-end gap-2 mb-2 px-4">
        <button 
          onClick={exportToExcel}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl text-[10px] font-black uppercase italic border border-emerald-100 dark:border-emerald-500/20 hover:bg-emerald-600 hover:text-white transition-all shadow-sm"
        >
          <FileCheck className="w-3.5 h-3.5" /> EXCEL RAPOR
        </button>
        <button 
          onClick={() => setShowSettings(!showSettings)}
          className={clsx(
            "p-2 rounded-xl border transition-all shadow-sm",
            showSettings ? "bg-indigo-600 text-white border-indigo-600 shadow-indigo-600/20" : "bg-white dark:bg-slate-900/50 text-slate-400 border-slate-100 dark:border-white/5 hover:border-indigo-500"
          )}
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      {showSettings && (
        <div className="absolute top-12 right-4 w-72 bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl z-[100] p-6 border border-slate-100 dark:border-white/10 animate-in zoom-in-95 duration-200">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h4 className="text-[10px] font-black uppercase italic text-slate-800 dark:text-white">GÖRÜNÜM AYARLARI</h4>
              <p className="text-[8px] font-bold text-slate-400 uppercase italic">Sürükle ve Bırak ile Sırala</p>
            </div>
            <button onClick={() => setShowSettings(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-full transition-colors">
              <X className="w-4 h-4 text-slate-400" />
            </button>
          </div>
          <div className="space-y-1 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
            {columns.map((col, idx) => (
              <div 
                key={col.key} 
                draggable
                onDragStart={(e) => e.dataTransfer.setData("text/plain", idx.toString())}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const fromIdx = parseInt(e.dataTransfer.getData("text/plain"));
                  if (fromIdx === idx) return;
                  const newCols = [...columns];
                  const [moved] = newCols.splice(fromIdx, 1);
                  newCols.splice(idx, 0, moved);
                  setColumns(newCols);
                  savePrefs(newCols, sortConfig);
                }}
                className="flex items-center justify-between p-2 hover:bg-slate-50 dark:hover:bg-white/5 rounded-xl group cursor-move"
              >
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 flex flex-col gap-0.5 opacity-40 group-hover:opacity-100 transition-opacity">
                    <div className="w-full h-0.5 bg-slate-400 rounded-full" />
                    <div className="w-full h-0.5 bg-slate-400 rounded-full" />
                    <div className="w-full h-0.5 bg-slate-400 rounded-full" />
                  </div>
                  <span className="text-[10px] font-black uppercase italic text-slate-600 dark:text-slate-400">{col.label}</span>
                </div>
                <button 
                  onClick={() => toggleColumn(idx)}
                  className={clsx(
                    "w-8 h-4 rounded-full relative transition-all",
                    col.visible ? "bg-indigo-600" : "bg-slate-200 dark:bg-white/10"
                  )}
                >
                  <div className={clsx("absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all shadow-sm", col.visible ? "right-0.5" : "left-0.5")} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900/50 rounded-[2.5rem] border border-slate-100 dark:border-white/5 shadow-sm overflow-hidden flex flex-col">
        <div className="overflow-x-auto custom-scrollbar">
          <table ref={tableRef} className="w-full text-left border-collapse table-fixed">
            <thead className="bg-slate-50 dark:bg-white/5 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] italic border-b border-slate-100 dark:border-white/5">
              <tr>
                {visibleColumns.map((c) => (
                  <th 
                    key={c.key} 
                    draggable
                    onDragStart={(e) => {
                      isDraggingRef.current = true;
                      e.dataTransfer.setData("text/plain", c.key);
                    }}
                    onDragEnd={() => {
                      setTimeout(() => {
                        isDraggingRef.current = false;
                      }, 100);
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const sourceKey = e.dataTransfer.getData("text/plain");
                      if (!sourceKey || sourceKey === c.key) return;
                      
                      const sourceIdx = columns.findIndex(col => col.key === sourceKey);
                      const targetIdx = columns.findIndex(col => col.key === c.key);
                      if (sourceIdx === -1 || targetIdx === -1) return;
                      
                      const newCols = [...columns];
                      const [moved] = newCols.splice(sourceIdx, 1);
                      newCols.splice(targetIdx, 0, moved);
                      setColumns(newCols);
                      savePrefs(newCols, sortConfig);
                    }}
                    className={clsx(
                      "px-4 py-2 relative group select-none transition-colors cursor-move hover:bg-slate-100 dark:hover:bg-white/5", 
                      sortConfig?.key === c.key && "bg-indigo-50/50 dark:bg-indigo-500/10 text-indigo-600"
                    )} 
                    style={{ width: c.width }} 
                    onClick={() => {
                      if (!isDraggingRef.current && c.sortable !== false) {
                        handleSort(c.key);
                      }
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <GripVertical className="w-2.5 h-2.5 opacity-30 group-hover:opacity-100 transition-opacity cursor-move" />
                      {c.label}
                      {c.sortable !== false && (sortConfig?.key === c.key ? (sortConfig.direction === "asc" ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : (<ArrowUpDown className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />))}
                    </div>
                    <div onMouseDown={(e) => { e.stopPropagation(); setResizing({ key: c.key, startX: e.clientX, startWidth: parseInt(c.width || "150") }); }} className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-indigo-500/30 transition-colors" />
                  </th>
                ))}
                {(onEdit || onDelete || detailPageUrl || onViewCV || (customActions && customActions.length > 0)) && <th className="px-4 py-2 text-right w-[180px]">İŞLEMLER</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/50 dark:divide-white/5">
              {loading ? (
                Array.from({ length: 10 }).map((_, idx) => (
                  <tr key={idx} className={clsx(
                    "transition-all duration-300",
                    idx % 2 === 0 ? "bg-white dark:bg-transparent" : "bg-slate-50/40 dark:bg-white/[0.01]"
                  )}>
                    {visibleColumns.map((_, cidx) => (
                      <td key={cidx} className="px-4 py-2">
                        <div className={clsx(
                          "h-2.5 rounded-full animate-pulse",
                          "bg-slate-200/60 dark:bg-slate-700/50",
                          // Make columns different widths for a more realistic skeleton
                          cidx === 0 ? "w-[60%]" : cidx === 1 ? "w-[85%]" : cidx === 2 ? "w-[40%]" : "w-[70%]"
                        )} />
                      </td>
                    ))}
                    {(onEdit || onDelete || detailPageUrl || onViewCV || (customActions && customActions.length > 0)) && (
                      <td className="px-4 py-2">
                        <div className="flex justify-end gap-1.5">
                           <div className="w-7 h-7 rounded-lg bg-slate-200/60 dark:bg-slate-700/50 animate-pulse" />
                           <div className="w-7 h-7 rounded-lg bg-slate-200/60 dark:bg-slate-700/50 animate-pulse" />
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              ) : error ? (
                <tr><td colSpan={visibleColumns.length + 1} className="text-center py-12 text-xs text-rose-500 font-black uppercase italic tracking-widest">{error}</td></tr>
              ) : data.length === 0 ? (
                <tr><td colSpan={visibleColumns.length + 1} className="text-center py-12 text-xs text-slate-400 font-black uppercase italic tracking-widest opacity-50">Kayıt bulunamadı</td></tr>
              ) : (
                data.map((row, i) => (
                  <tr key={`${row.id || ''}-${i}`} onDoubleClick={() => onEdit?.(row)} className={clsx("group transition-all duration-200 cursor-pointer border-b border-slate-100/30 dark:border-white/5", i % 2 === 1 ? "bg-[#f8fafc] dark:bg-white/[0.02]" : "bg-white dark:bg-transparent", "hover:bg-indigo-50/40 dark:hover:bg-indigo-500/10")}>
                    {visibleColumns.map(c => (
                      <td key={c.key} className={clsx("px-4 py-1 font-black text-[10px] text-slate-700 dark:text-slate-300 italic uppercase tracking-tight truncate")}>
                        {c.render ? c.render(c.key.includes('.') ? c.key.split('.').reduce((obj: any, k: string) => obj?.[k], row) : row[c.key], row) : (c.key.includes('.') ? (c.key.split('.').reduce((obj: any, k: string) => obj?.[k], row)?.toString() || "—") : (row[c.key]?.toString() || "—"))}
                      </td>
                    ))}
                    {(onEdit || onDelete || detailPageUrl || onViewCV || (customActions && customActions.length > 0)) && (
                      <td className="px-4 py-1 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {customActions?.map((action, aIdx) => (
                            <button
                              key={aIdx}
                              onClick={(e) => { e.stopPropagation(); action.onClick(row); }}
                              title={action.label}
                              className="p-1.5 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-lg hover:bg-indigo-600 hover:text-white transition-all shadow-sm flex items-center justify-center shrink-0"
                            >
                              {action.icon}
                            </button>
                          ))}
                          {onViewCV && (<button onClick={(e) => { e.stopPropagation(); onViewCV(row); }} title="CV Görüntüle" className="p-1.5 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-600 hover:text-white transition-all shadow-sm"><Eye className="w-3.5 h-3.5" /></button>)}
                          {detailPageUrl && !onViewCV && (<Link href={`${detailPageUrl}/${row.id}`} onClick={(e) => e.stopPropagation()} className="p-1.5 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-600 hover:text-white transition-all shadow-sm"><Eye className="w-3.5 h-3.5" /></Link>)}
                          {onEdit && (<button onClick={(e) => { e.stopPropagation(); onEdit(row); }} title="Düzenle" className="p-1.5 bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-lg hover:bg-amber-600 hover:text-white transition-all shadow-sm"><Edit2 className="w-3.5 h-3.5" /></button>)}
                          {onDelete && (<button onClick={(e) => { e.stopPropagation(); onDelete(row); }} className="p-1.5 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-lg hover:bg-rose-600 hover:text-white transition-all shadow-sm"><Trash2 className="w-3.5 h-3.5" /></button>)}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-between items-center bg-white dark:bg-slate-900/50 p-4 rounded-[2rem] border border-slate-100 dark:border-white/5 shadow-sm">
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic">SAYFA <span className="text-indigo-600">{page}</span> / {totalPages}</span>
        <div className="flex gap-2">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-5 py-2 rounded-xl bg-slate-50 dark:bg-white/5 text-[10px] font-black text-slate-600 dark:text-slate-400 uppercase italic hover:bg-indigo-600 hover:text-white disabled:opacity-50 transition-all shadow-sm flex items-center gap-2"><ChevronLeft className="w-3.5 h-3.5" /> Geri</button>
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-5 py-2 rounded-xl bg-slate-50 dark:bg-white/5 text-[10px] font-black text-slate-600 dark:text-slate-400 uppercase italic hover:bg-indigo-600 hover:text-white disabled:opacity-50 transition-all shadow-sm flex items-center gap-2">İleri <ChevronRight className="w-3.5 h-3.5" /></button>
        </div>
      </div>
    </div>
  );
}
