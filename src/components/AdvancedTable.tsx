"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { clsx } from "clsx";
import {
  ArrowUpDown, ArrowUp, ArrowDown,
  Settings2, X, GripVertical,
  Download, Eye, EyeOff, RotateCcw,
  ChevronLeft, ChevronRight
} from "lucide-react";

/* ───────────────────── Types ───────────────────── */
export interface ColumnDef {
  id: string;
  header: string;
  headerNode?: React.ReactNode;
  accessor: string | ((row: any) => any);
  width?: number;
  minWidth?: number;
  sortable?: boolean;
  hideable?: boolean;
  render?: (value: any, row: any) => React.ReactNode;
}

interface TableConfig {
  columnOrder: string[];
  columnWidths: Record<string, number>;
  hiddenColumns: string[];
  sortColumn: string | null;
  sortDirection: "asc" | "desc";
}

interface AdvancedTableProps {
  tableId: string;
  columns: ColumnDef[];
  data: any[];
  onRowClick?: (row: any) => void;
  emptyMessage?: string;
  stickyHeader?: boolean;
  rowClassName?: (row: any) => string;
  selectable?: boolean;
  selectedIds?: Set<string>;
  onSelectionChange?: (ids: Set<string>) => void;
  idAccessor?: string;
  pageSize?: number;
  leftToolbarContent?: React.ReactNode;
  tableContainerClassName?: string;
  stickyFirstColumn?: boolean;
  syncColumnOrder?: boolean;
}

/* ───── Helpers ───── */
const getNestedValue = (obj: any, path: string) => {
  return path.split(".").reduce((acc, part) => acc?.[part], obj);
};

const turkishCollator = typeof Intl !== "undefined"
  ? new Intl.Collator("tr", { sensitivity: "base" })
  : undefined;

const turkishCompare = (a: any, b: any): number => {
  if (a == null && b == null) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  const strA = String(a);
  const strB = String(b);
  if (turkishCollator) return turkishCollator.compare(strA, strB);
  return strA.localeCompare(strB, "tr");
};

/* ───────────────────── Component ───────────────────── */
export default function AdvancedTable({
  tableId,
  columns,
  data,
  onRowClick,
  emptyMessage = "Veri bulunamadı",
  stickyHeader = true,
  rowClassName,
  selectable = false,
  selectedIds,
  onSelectionChange,
  idAccessor = "id",
  pageSize = 50,
  leftToolbarContent,
  tableContainerClassName,
  stickyFirstColumn = false,
  syncColumnOrder = false,
}: AdvancedTableProps) {
  const storageKey = `tableConfig_${tableId}`;

  /* ── State ── */
  
  /* ── Sync External Columns Order ── */
  useEffect(() => {
    if (syncColumnOrder) {
      setConfig((prev) => {
        const newOrder = columns.map((c) => c.id);
        if (JSON.stringify(prev.columnOrder) !== JSON.stringify(newOrder)) {
          return { ...prev, columnOrder: newOrder };
        }
        return prev;
      });
    }
  }, [columns, syncColumnOrder]);

  const [config, setConfig] = useState<TableConfig>(() => {
    if (typeof window === "undefined") {
      return {
        columnOrder: columns.map((c) => c.id),
        columnWidths: Object.fromEntries(columns.map((c) => [c.id, c.width || 150])),
        hiddenColumns: [],
        sortColumn: null,
        sortDirection: "asc",
      };
    }
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Merge with current columns (handle new/removed columns)
        const currentIds = new Set(columns.map((c) => c.id));
        const validOrder = parsed.columnOrder.filter((id: string) => currentIds.has(id));
        const newCols = columns.filter((c) => !validOrder.includes(c.id)).map((c) => c.id);
        return {
          ...parsed,
          columnOrder: [...validOrder, ...newCols],
          columnWidths: {
            ...Object.fromEntries(columns.map((c) => [c.id, c.width || 150])),
            ...parsed.columnWidths,
          },
        };
      }
    } catch {}
    return {
      columnOrder: columns.map((c) => c.id),
      columnWidths: Object.fromEntries(columns.map((c) => [c.id, c.width || 150])),
      hiddenColumns: [],
      sortColumn: null,
      sortDirection: "asc",
    };
  });

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dragColumn, setDragColumn] = useState<string | null>(null);
  const [resizingColumn, setResizingColumn] = useState<string | null>(null);
  const [resizeStartX, setResizeStartX] = useState(0);
  const [resizeStartWidth, setResizeStartWidth] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const settingsRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  /* ── Persist ── */
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(config)); } catch {}
  }, [config, storageKey]);

  /* ── Close settings on outside click ── */
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  /* ── Visible columns in order ── */
  const visibleColumns = useMemo(() => {
    const colMap = new Map(columns.map((c) => [c.id, c]));
    return config.columnOrder
      .filter((id) => !config.hiddenColumns.includes(id) && colMap.has(id))
      .map((id) => colMap.get(id)!);
  }, [columns, config.columnOrder, config.hiddenColumns]);

  /* ── Sorted data ── */
  const sortedData = useMemo(() => {
    if (!config.sortColumn) return [...data];
    const col = columns.find((c) => c.id === config.sortColumn);
    if (!col) return [...data];
    const sorted = [...data].sort((a, b) => {
      const valA = typeof col.accessor === "function" ? col.accessor(a) : getNestedValue(a, col.accessor);
      const valB = typeof col.accessor === "function" ? col.accessor(b) : getNestedValue(b, col.accessor);
      return turkishCompare(valA, valB);
    });
    return config.sortDirection === "desc" ? sorted.reverse() : sorted;
  }, [data, config.sortColumn, config.sortDirection, columns]);

  /* ── Paginated data ── */
  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize));
  const paginatedData = useMemo(() => {
    const start = currentPage * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pageSize]);

  useEffect(() => { setCurrentPage(0); }, [data.length, config.sortColumn, config.sortDirection]);

  /* ── Sort handler ── */
  const handleSort = (colId: string) => {
    const col = columns.find((c) => c.id === colId);
    if (!col || col.sortable === false) return;
    setConfig((prev) => ({
      ...prev,
      sortColumn: colId,
      sortDirection: prev.sortColumn === colId && prev.sortDirection === "asc" ? "desc" : "asc",
    }));
  };

  /* ── Column resize ── */
  const handleResizeStart = useCallback((e: React.MouseEvent, colId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setResizingColumn(colId);
    setResizeStartX(e.clientX);
    setResizeStartWidth(config.columnWidths[colId] || 150);
  }, [config.columnWidths]);

  useEffect(() => {
    if (!resizingColumn) return;
    const handleMove = (e: MouseEvent) => {
      const diff = e.clientX - resizeStartX;
      const col = columns.find((c) => c.id === resizingColumn);
      const minW = col?.minWidth || 80;
      const newWidth = Math.max(minW, resizeStartWidth + diff);
      setConfig((prev) => ({
        ...prev,
        columnWidths: { ...prev.columnWidths, [resizingColumn]: newWidth },
      }));
    };
    const handleUp = () => setResizingColumn(null);
    document.addEventListener("mousemove", handleMove);
    document.addEventListener("mouseup", handleUp);
    return () => {
      document.removeEventListener("mousemove", handleMove);
      document.removeEventListener("mouseup", handleUp);
    };
  }, [resizingColumn, resizeStartX, resizeStartWidth, columns]);

  /* ── Column drag & drop ── */
  const handleDragStart = (colId: string) => setDragColumn(colId);
  const handleDragOver = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!dragColumn || dragColumn === targetId) return;
    setConfig((prev) => {
      const order = [...prev.columnOrder];
      const fromIdx = order.indexOf(dragColumn);
      const toIdx = order.indexOf(targetId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      order.splice(fromIdx, 1);
      order.splice(toIdx, 0, dragColumn);
      return { ...prev, columnOrder: order };
    });
  };
  const handleDragEnd = () => setDragColumn(null);

  /* ── Toggle column visibility ── */
  const toggleColumn = (colId: string) => {
    setConfig((prev) => {
      const hidden = prev.hiddenColumns.includes(colId)
        ? prev.hiddenColumns.filter((id) => id !== colId)
        : [...prev.hiddenColumns, colId];
      return { ...prev, hiddenColumns: hidden };
    });
  };

  /* ── Reset ── */
  const resetConfig = () => {
    setConfig({
      columnOrder: columns.map((c) => c.id),
      columnWidths: Object.fromEntries(columns.map((c) => [c.id, c.width || 150])),
      hiddenColumns: [],
      sortColumn: null,
      sortDirection: "asc",
    });
  };

  /* ── Selection ── */
  const allSelected = selectable && paginatedData.length > 0 && paginatedData.every((r) => selectedIds?.has(r[idAccessor]));
  const toggleAll = () => {
    if (!onSelectionChange) return;
    if (allSelected) {
      const newSet = new Set(selectedIds);
      paginatedData.forEach((r) => newSet.delete(r[idAccessor]));
      onSelectionChange(newSet);
    } else {
      const newSet = new Set(selectedIds);
      paginatedData.forEach((r) => newSet.add(r[idAccessor]));
      onSelectionChange(newSet);
    }
  };
  const toggleOne = (id: string) => {
    if (!onSelectionChange) return;
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id); else newSet.add(id);
    onSelectionChange(newSet);
  };

  /* ── Export CSV ── */
  const exportCSV = () => {
    const headers = visibleColumns.map((c) => c.header);
    const rows = sortedData.map((row) =>
      visibleColumns.map((col) => {
        const val = typeof col.accessor === "function" ? col.accessor(row) : getNestedValue(row, col.accessor);
        const str = val == null ? "" : String(val);
        return `"${str.replace(/"/g, '""')}"`;
      })
    );
    const bom = "\uFEFF";
    const csv = bom + [headers.join(";"), ...rows.map((r) => r.join(";"))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${tableId}_export.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  /* ───────────── Render ───────────── */
  return (
    <div className="relative">
      {/* Toolbar */}
      <div className="flex flex-wrap gap-3 items-center justify-between mb-3">
        <div className="flex items-center gap-4">
          {leftToolbarContent}
          <div className="text-[10px] font-bold text-slate-400 uppercase italic tracking-wider">
            {sortedData.length} kayıt
            {selectable && selectedIds && selectedIds.size > 0 && (
              <span className="ml-2 text-indigo-500">{selectedIds.size} seçili</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={exportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white/80 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-[10px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-all hover:shadow-sm"
            title="CSV Dışa Aktar"
          >
            <Download className="w-3.5 h-3.5" /> Dışa Aktar
          </button>
          <div className="relative" ref={settingsRef}>
            <button
              onClick={() => setSettingsOpen(!settingsOpen)}
              className={clsx(
                "flex items-center justify-center p-1.5 border rounded-xl transition-all hover:shadow-sm",
                settingsOpen
                  ? "bg-indigo-600 border-indigo-500 text-white"
                  : "bg-white/80 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-500 hover:text-slate-800 dark:hover:text-white"
              )}
              title="Tablo Ayarları"
            >
              <Settings2 className="w-4 h-4" />
            </button>
            {settingsOpen && (
              <div className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl z-50 p-4 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-[11px] font-black text-slate-700 dark:text-white uppercase italic">Kolon Ayarları</h4>
                  <div className="flex items-center gap-1">
                    <button onClick={resetConfig} className="p-1 text-slate-400 hover:text-indigo-600 transition-colors" title="Varsayılana Dön">
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setSettingsOpen(false)} className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="space-y-1 max-h-64 overflow-y-auto scrollbar-hide">
                  {columns.filter((c) => c.hideable !== false).map((col) => {
                    const isHidden = config.hiddenColumns.includes(col.id);
                    return (
                      <button
                        key={col.id}
                        onClick={() => toggleColumn(col.id)}
                        className={clsx(
                          "w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-[11px] font-bold transition-all",
                          isHidden
                            ? "text-slate-400 dark:text-slate-600 bg-slate-50 dark:bg-white/5"
                            : "text-slate-700 dark:text-white hover:bg-indigo-50 dark:hover:bg-indigo-500/10"
                        )}
                      >
                        {isHidden ? <EyeOff className="w-3.5 h-3.5 text-slate-300" /> : <Eye className="w-3.5 h-3.5 text-indigo-500" />}
                        {col.header}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div
        ref={tableRef}
        className={clsx(
          "bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-white/5 overflow-auto shadow-sm relative",
          tableContainerClassName
        )}
        style={{ userSelect: resizingColumn ? "none" : undefined }}
      >
        <table className="w-full border-collapse" style={{ minWidth: visibleColumns.reduce((sum, c) => sum + (config.columnWidths[c.id] || 150), 0) + (selectable ? 48 : 0) }}>
          <thead className={stickyHeader ? "sticky top-0 z-[60]" : ""}>
            <tr className="bg-slate-50/80 dark:bg-white/5 backdrop-blur-sm border-b border-slate-100 dark:border-white/5">
              {selectable && (
                <th className={clsx("w-12 px-3 py-3", stickyFirstColumn && "sticky left-0 z-[70] bg-slate-100 dark:bg-slate-900 shadow-[2px_0_5px_rgba(0,0,0,0.05)]")}>
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                </th>
              )}
              {visibleColumns.map((col, idx) => {
                const isFirstCol = idx === 0;
                const isSticky = stickyFirstColumn && isFirstCol;
                
                return (
                <th
                  key={col.id}
                  draggable
                  onDragStart={() => handleDragStart(col.id)}
                  onDragOver={(e) => handleDragOver(e, col.id)}
                  onDragEnd={handleDragEnd}
                  className={clsx(
                    "relative text-left text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase italic tracking-wider select-none",
                    col.sortable !== false && "cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400",
                    dragColumn === col.id && "opacity-50",
                    isSticky && "sticky z-[70] bg-slate-100 dark:bg-slate-900 shadow-[4px_0_12px_-4px_rgba(0,0,0,0.1)] border-r border-slate-200 dark:border-white/10"
                  )}
                  style={{ 
                    width: config.columnWidths[col.id] || 150,
                    left: isSticky ? (selectable ? 48 : 0) : undefined
                  }}
                >
                  <div
                    className="flex items-center gap-1.5 px-2 py-3"
                    onClick={() => handleSort(col.id)}
                  >
                    <GripVertical className="w-3 h-3 text-slate-300 dark:text-slate-600 shrink-0 cursor-grab" />
                    <span className="whitespace-normal leading-tight text-[9px] max-w-full break-words line-clamp-2">{col.headerNode || col.header}</span>
                    {col.sortable !== false && (
                      <span className="shrink-0">
                        {config.sortColumn === col.id ? (
                          config.sortDirection === "asc" ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-30" />
                        )}
                      </span>
                    )}
                  </div>
                  {/* Resize handle */}
                  <div
                    className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-indigo-400/30 active:bg-indigo-500/50 transition-colors z-50"
                    onMouseDown={(e) => handleResizeStart(e, col.id)}
                  />
                </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 dark:divide-white/5">
            {paginatedData.length === 0 ? (
              <tr>
                <td
                  colSpan={visibleColumns.length + (selectable ? 1 : 0)}
                  className="text-center py-16 text-[11px] font-bold text-slate-400 uppercase italic"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              paginatedData.map((row, idx) => (
                <tr
                  key={row[idAccessor] || idx}
                  onClick={() => onRowClick?.(row)}
                  className={clsx(
                    "group hover:bg-slate-50/80 dark:hover:bg-white/5 transition-all",
                    onRowClick && "cursor-pointer",
                    rowClassName?.(row)
                  )}
                >
                  {selectable && (
                    <td 
                      className={clsx("w-12 px-3 py-3 border-r border-slate-50 dark:border-white/5", stickyFirstColumn && "sticky left-0 z-[50] bg-white dark:bg-slate-900 shadow-[2px_0_5px_rgba(0,0,0,0.05)] group-hover:bg-slate-50 dark:group-hover:bg-slate-800")} 
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds?.has(row[idAccessor]) || false}
                        onChange={() => toggleOne(row[idAccessor])}
                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                    </td>
                  )}
                  {visibleColumns.map((col, colIdx) => {
                    const isFirstCol = colIdx === 0;
                    const isSticky = stickyFirstColumn && isFirstCol;
                    const val = typeof col.accessor === "function" ? col.accessor(row) : getNestedValue(row, col.accessor);
                    return (
                      <td
                        key={col.id}
                        className={clsx(
                          "px-4 py-3 text-xs font-medium text-slate-700 dark:text-slate-300",
                          isSticky && "sticky z-[50] bg-white dark:bg-slate-900 shadow-[4px_0_12px_-4px_rgba(0,0,0,0.1)] border-r border-slate-100 dark:border-white/5 group-hover:bg-slate-50 dark:group-hover:bg-slate-800"
                        )}
                        style={{ 
                          width: config.columnWidths[col.id] || 150, 
                          maxWidth: config.columnWidths[col.id] || 150,
                          left: isSticky ? (selectable ? 48 : 0) : undefined
                        }}
                      >
                        <div className="truncate">
                          {col.render ? col.render(val, row) : (val ?? "—")}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-3">
          <div className="text-[10px] font-bold text-slate-400 uppercase italic">
            Sayfa {currentPage + 1} / {totalPages}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
              disabled={currentPage === 0}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-slate-400 hover:text-slate-700 disabled:opacity-30 transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={currentPage >= totalPages - 1}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-slate-400 hover:text-slate-700 disabled:opacity-30 transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
