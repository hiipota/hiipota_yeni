"use client";

import React, { useState, useEffect, useRef } from "react";
import { clsx } from "clsx";
import { 
  ChevronRight, Users, Briefcase, Megaphone, PieChart, 
  ShieldCheck, ArrowRight, Sparkles, Building2, ExternalLink, Eye,
  Download, Trash2, Calendar, FileText, Database, Clock, RefreshCw,
  Activity, Zap, X, Wrench, ChevronDown, ChevronLeft, User, Search, Loader2
} from "lucide-react";
import DynamicTable from "./DynamicTable";
import Link from "next/link";
import { toast } from "sonner";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import Tilt from "@/components/animations/Tilt";
import AnimatedCounter from "@/components/animations/AnimatedCounter";

interface StatItem {
  id: string;
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  colorClass: string;
  detailType?: 'table' | 'custom' | 'performance' | 'system';
  apiEndpoint?: string;
  columns?: any[];
  detailPageUrl?: string;
  customContent?: React.ReactNode;
  perfValue?: number;
  data?: any[];
  subList?: { label: string; value?: string | number; color?: string }[];
  hoverSummary?: { label: string; value: string | number }[];
}

export default function DashboardStats({ stats = [], isSuperAdmin, onItemClick }: { stats: StatItem[], isSuperAdmin?: boolean, onItemClick?: (id: string) => void }) {
  const pathname = usePathname();
  const isEmployeesModule = pathname?.includes("/panel/employees");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [systemStats, setSystemStats] = useState<{ dbSize: string, startDate: string, endDate: string } | null>(null);

  const expandedStat = React.useMemo(() => stats.find(s => s.id === expandedId), [stats, expandedId]);

  const detailPanelRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (expandedId) {
      setTimeout(() => {
        detailPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  }, [expandedId]);

  const getTableColumns = (statId: string) => {
    const cols = [];
    const showCompany = !!isSuperAdmin;

    switch (statId) {
      case "employees":
        if (showCompany) {
          cols.push({
            key: "tenant.name",
            label: "ŞİRKET İSMİ",
            width: "150px",
            render: (val: any) => React.createElement("span", { className: "text-indigo-600 dark:text-indigo-400 font-bold uppercase" }, val || "-")
          });
        }
        cols.push(
          { key: "firstName", label: "AD SOYAD", width: "200px", render: (val, row) => `${row.firstName || ""} ${row.lastName || ""}`.trim() || val || "-" },
          { key: "title", label: "UNVAN", width: "150px" },
          { key: "department", label: "DEPARTMAN", width: "150px" }
        );
        break;

      case "assets":
        if (showCompany) {
          cols.push({
            key: "tenant.name",
            label: "ŞİRKET İSMİ",
            width: "150px",
            render: (val: any) => React.createElement("span", { className: "text-indigo-600 dark:text-indigo-400 font-bold uppercase" }, val || "-")
          });
        }
        cols.push(
          { key: "name", label: "VARLIK ADI", width: "200px" },
          { key: "type", label: "TÜR", width: "150px" },
          { key: "employee", label: "ZİMMETLİ PERSONEL", width: "180px" }
        );
        break;

      case "performance":
        if (showCompany) {
          cols.push({
            key: "tenant.name",
            label: "ŞİRKET İSMİ",
            width: "150px",
            render: (val: any) => React.createElement("span", { className: "text-indigo-600 dark:text-indigo-400 font-bold uppercase" }, val || "-")
          });
        }
        cols.push(
          { key: "employee", label: "PERSONEL", width: "200px" },
          { 
            key: "score", 
            label: "SKOR", 
            width: "120px", 
            render: (val: any) => React.createElement("span", { className: "px-2 py-1 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg font-bold" }, val ? `%${val * 20}` : "%0")
          },
          { key: "period", label: "DÖNEM", width: "150px" }
        );
        break;

      case "announcements":
        if (showCompany) {
          cols.push({
            key: "tenant.name",
            label: "ŞİRKET İSMİ",
            width: "150px",
            render: (val: any) => React.createElement("span", { className: "text-indigo-600 dark:text-indigo-400 font-bold uppercase" }, val || "-")
          });
        }
        cols.push(
          { key: "title", label: "BAŞLIK", width: "250px" },
          { 
            key: "priority", 
            label: "ÖNCELİK", 
            width: "120px",
            render: (val: any) => {
              const colors: Record<string, string> = { HIGH: "text-rose-500 bg-rose-50 dark:bg-rose-500/10", MEDIUM: "text-amber-500 bg-amber-50 dark:bg-amber-500/10", LOW: "text-slate-500 bg-slate-50 dark:bg-slate-500/10" };
              return React.createElement("span", { className: `px-2 py-0.5 rounded text-[9px] font-bold ${colors[val] || colors.LOW}` }, val || "DÜŞÜK");
            }
          },
          { key: "status", label: "DURUM", width: "120px" }
        );
        break;

      case "onboarding":
        cols.push(
          { key: "name", label: "BELGE ADI", width: "250px" },
          { 
            key: "status", 
            label: "DURUM", 
            width: "150px",
            render: (val: any) => {
              const labels: Record<string, string> = { APPROVED: "Onaylandı", SUBMITTED: "İncelemede", PENDING: "Bekliyor" };
              const colors: Record<string, string> = { APPROVED: "text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10", SUBMITTED: "text-blue-600 bg-blue-50 dark:bg-blue-500/10", PENDING: "text-slate-400 bg-slate-50 dark:bg-slate-500/10" };
              return React.createElement("span", { className: `px-2 py-1 rounded-lg text-[9px] font-bold ${colors[val] || colors.PENDING}` }, labels[val] || "Bekliyor");
            }
          }
        );
        break;

      default:
        break;
    }
    return cols;
  };

  const fetchSystemStats = () => {
    if (isSuperAdmin) {
      fetch("/api/admin/system-stats")
        .then(res => res.json())
        .then(data => setSystemStats(data))
        .catch(e => console.error("Stats fetch error", e));
    }
  };

  useEffect(() => {
    fetchSystemStats();
  }, [isSuperAdmin]);

  return (
    <div className="relative">
      {/* 1. Main Grid: Stable, Fixed Cards - Optimized for 4-column side-by-side view */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 xl:gap-6">
        {stats.map((stat) => {
          const isAssets = stat.id === 'assets';
          const isReport = stat.id === 'quick_report';
          
          return (
            <Tilt key={stat.id} className="w-full h-full">
            <div 
              onClick={(e) => {
                if (!isAssets && !isReport) {
                  e.stopPropagation();
                  setExpandedId(stat.id);
                }
              }}
              className={clsx(
                "premium-card bg-white dark:bg-slate-900 border-2 border-transparent transition-all duration-500 relative overflow-hidden rounded-[2rem] group h-full w-full",
                !isAssets && !isReport ? "hover:border-indigo-500/20 hover:shadow-2xl cursor-pointer hover:-translate-y-1" : "cursor-default shadow-sm",
                !isEmployeesModule && Number(stat.value) > 0
                  ? (stat.id === 'announcements' ? "ring-1 ring-amber-500/20 shadow-[0_0_15px_rgba(245,158,11,0.08)]"
                    : stat.id === 'onboarding' ? "ring-1 ring-rose-500/20 shadow-[0_0_15px_rgba(239,68,68,0.08)]"
                    : "ring-1 ring-indigo-500/20 shadow-[0_0_15px_rgba(99,102,241,0.08)]")
                  : "",
                isEmployeesModule
                  ? (stat.subList || stat.hoverSummary ? "min-h-[200px] p-5 flex flex-col justify-between" : "min-h-[140px] p-5 flex flex-col justify-between")
                  : (stat.subList || stat.hoverSummary ? "min-h-[110px] p-3.5 flex items-center justify-between" : "min-h-[85px] p-3.5 flex items-center justify-between")
              )}
            >
              {/* Front Face */}
              {isEmployeesModule ? (
                <div className="flex flex-col h-full w-full transition-all duration-500 group-hover:opacity-0 group-hover:-translate-y-4">
                  <div className="flex items-start justify-between relative z-10">
                    <div className={clsx(
                      "w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg transition-transform group-hover:scale-110", 
                      stat.colorClass
                    )}>
                      {stat.icon}
                    </div>
                    <p className="text-[9px] font-black uppercase tracking-wider italic text-slate-400">{stat.title}</p>
                  </div>
                  
                  <div className="flex flex-col relative z-10 mt-auto pt-4">
                    <div className="flex items-end justify-between">
                      <div>
                        <h3 className="text-3xl font-black italic tracking-tighter text-slate-900 dark:text-white leading-none"><AnimatedCounter value={stat.value} /></h3>
                        {stat.subtitle && <p className="text-[8px] font-bold text-slate-400 uppercase mt-2 italic leading-tight truncate max-w-[120px]">{stat.subtitle}</p>}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3.5 h-full w-full transition-all duration-500 group-hover:opacity-0 group-hover:-translate-y-4 relative z-10">
                  <div className={clsx(
                    "w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-md transition-transform group-hover:scale-110 shrink-0 [&>svg]:w-5 [&>svg]:h-5", 
                    stat.colorClass
                  )}>
                    {stat.icon}
                  </div>
                  <div className="flex-1 flex flex-col justify-center min-w-0">
                    <p className="text-[9px] font-black uppercase tracking-wider italic text-slate-400 truncate leading-none">{stat.title}</p>
                    <div className="flex items-baseline gap-2 mt-1">
                      <h3 className="text-2xl font-black italic tracking-tighter text-slate-900 dark:text-white leading-none">
                        <AnimatedCounter value={stat.value} />
                      </h3>
                      {Number(stat.value) > 0 && (
                        <svg className="w-10 h-5 text-indigo-500 dark:text-indigo-400 opacity-60 ml-2 animate-pulse" viewBox="0 0 40 20" fill="none">
                          <path d="M0,15 Q10,5 20,12 T40,5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      )}
                    </div>
                    {stat.subtitle && (
                      <p className="text-[8px] font-bold text-slate-400 uppercase mt-1 italic leading-none truncate">{stat.subtitle}</p>
                    )}
                  </div>
                  {(!isAssets && !isReport) && (
                    <div className="w-6 h-6 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 flex items-center justify-center text-slate-300 opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-all duration-300 shrink-0">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>
              )}

              {/* Back Face (Hover Reveal) */}
              {(stat.subList || stat.hoverSummary) && (
                <div className={clsx(
                  "absolute inset-0 bg-slate-900/5 dark:bg-white/5 backdrop-blur-sm flex flex-col justify-center opacity-0 group-hover:opacity-100 transition-all duration-500 translate-y-4 group-hover:translate-y-0 z-20",
                  isEmployeesModule ? "p-5" : "p-2.5"
                )}>
                  <div className={clsx(
                    "flex items-center gap-2",
                    isEmployeesModule ? "mb-4" : "mb-2"
                  )}>
                    <div className={clsx(
                      "rounded-lg flex items-center justify-center text-white text-[10px] shrink-0 [&>svg]:w-3 [&>svg]:h-3", 
                      stat.colorClass,
                      isEmployeesModule ? "w-6 h-6" : "w-5 h-5"
                    )}>
                       {stat.icon}
                    </div>
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 italic">DETAYLI ÖZET</p>
                  </div>
                  <div className={clsx("space-y-2", isEmployeesModule ? "space-y-3" : "space-y-1.5")}>
                    {(stat.hoverSummary || stat.subList)?.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-1 last:border-0">
                        <span className="text-[8px] font-black text-slate-500 dark:text-slate-400 uppercase italic truncate pr-2">{item.label}</span>
                        <span className="text-[9px] font-black italic text-indigo-600 dark:text-indigo-400 shrink-0">{item.value}</span>
                      </div>
                    ))}
                  </div>
                  {!isAssets && !isReport && (
                    <div className={clsx(
                      "flex items-center justify-center gap-1 text-[8px] font-black text-indigo-500 uppercase italic",
                      isEmployeesModule ? "mt-4" : "mt-2"
                    )}>
                      DETAYLAR İÇİN TIKLAYIN <ChevronRight className="w-2.5 h-2.5" />
                    </div>
                  )}
                </div>
              )}
              
              {/* Custom Content (Always visible or integrated) */}
              {stat.customContent && <div className="mt-4 relative z-10">{stat.customContent}</div>}
            </div>
            </Tilt>
          );
        })}
      </div>

      {/* 2. Detail Analysis Panel (Rendered Inline Below Cards Grid) */}
      {expandedStat && (
        <div ref={detailPanelRef} className="relative w-full mt-6 bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-xl border border-slate-100 dark:border-white/5 flex flex-col overflow-hidden animate-in fade-in slide-in-from-top-4 duration-300 min-h-[500px]">
          
          {/* Header */}
          <div className="p-6 border-b border-slate-100 dark:border-white/5 flex items-center justify-between bg-slate-50/50 dark:bg-white/5">
            <div className="flex items-center gap-4">
              <div className={clsx("w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-md", expandedStat.colorClass)}>
                {expandedStat.icon}
              </div>
              <div>
                <p className="text-[9px] font-black text-indigo-500 uppercase tracking-[0.2em] italic mb-0.5">STRATEJİK ANALİZ RAPORU</p>
                <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase italic tracking-tight">
                  {expandedStat.value} {expandedStat.title}
                </h2>
              </div>
            </div>
            <button 
              onClick={() => setExpandedId(null)}
              className="p-2.5 bg-slate-100 dark:bg-white/10 text-slate-500 hover:text-rose-500 rounded-xl transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content: Scrollable area */}
          <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
             {expandedStat.detailType === 'table' && (
                <div className="rounded-[2rem] overflow-hidden border border-slate-100 dark:border-white/5 bg-white dark:bg-slate-950 shadow-sm min-h-[350px]">
                  <DynamicTable 
                    apiEndpoint={expandedStat.apiEndpoint || ""} 
                    columns={expandedStat.columns || getTableColumns(expandedStat.id)}
                    initialData={expandedStat.data}
                    tableName={`dash_inline_${expandedStat.id}`}
                    isSuperAdmin={isSuperAdmin}
                  />
                </div>
             )}

             {expandedStat.detailType === 'custom' && expandedStat.id === 'activeUsers' && (
               <div className="bg-slate-50 dark:bg-white/5 rounded-[2rem] p-4">
                  <ActiveUsersDetail isSuperAdmin={isSuperAdmin} onRefreshStats={fetchSystemStats} />
               </div>
             )}

             {expandedStat.detailType === 'custom' && ['total_assets', 'available_assets', 'assigned_assets', 'pert_assets'].includes(expandedStat.id) && (
               <div className="bg-slate-50 dark:bg-white/5 rounded-[2rem] p-4">
                  <AssetStatsDetail isSuperAdmin={isSuperAdmin} statId={expandedStat.id} apiEndpoint={expandedStat.apiEndpoint || ""} />
               </div>
             )}

             {expandedStat.detailType === 'system' && systemStats && (
               <SystemHealthDetail stats={systemStats} onRefresh={fetchSystemStats} />
             )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-slate-100 dark:border-white/5 flex justify-between items-center bg-slate-50/50 dark:bg-white/5">
             <p className="text-[8px] font-bold text-slate-400 uppercase tracking-[0.3em] italic">Hiipota Yönetim Sistemi</p>
             <div className="flex gap-2">
                {expandedStat.detailPageUrl && (
                  <Link 
                    href={expandedStat.detailPageUrl}
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-black uppercase italic shadow-md transition-all flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> TAM SAYFAYA GİT
                  </Link>
                )}
                <button 
                  onClick={() => setExpandedId(null)}
                  className="px-6 py-2.5 bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300 rounded-xl text-[10px] font-black uppercase italic hover:bg-slate-300 dark:hover:bg-white/20 transition-all"
                >
                  KAPAT
                </button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SystemHealthDetail({ stats, onRefresh }: { stats: any, onRefresh: () => void }) {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-8 bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-white/5">
          <div className="flex items-center gap-4 mb-4">
             <div className="w-10 h-10 bg-indigo-500/10 text-indigo-500 rounded-xl flex items-center justify-center">
                <Database className="w-5 h-5" />
             </div>
             <p className="text-[10px] font-black text-slate-400 uppercase italic">Veritabanı Boyutu</p>
          </div>
          <h4 className="text-3xl font-black text-slate-900 dark:text-white italic">{stats.dbSize}</h4>
        </div>
        <div className="p-8 bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-white/5">
          <div className="flex items-center gap-4 mb-4">
             <div className="w-10 h-10 bg-emerald-500/10 text-emerald-500 rounded-xl flex items-center justify-center">
                <Calendar className="w-5 h-5" />
             </div>
             <p className="text-[10px] font-black text-slate-400 uppercase italic">Başlangıç Tarihi</p>
          </div>
          <h4 className="text-xl font-black text-slate-900 dark:text-white italic">{stats.startDate}</h4>
        </div>
        <div className="p-8 bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-white/5">
          <div className="flex items-center gap-4 mb-4">
             <div className="w-10 h-10 bg-purple-500/10 text-purple-500 rounded-xl flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
             </div>
             <p className="text-[10px] font-black text-slate-400 uppercase italic">Sistem Durumu</p>
          </div>
          <h4 className="text-3xl font-black text-emerald-500 italic uppercase">AKTİF</h4>
        </div>
      </div>
      
      <div className="p-8 bg-indigo-600 rounded-[2.5rem] text-white relative overflow-hidden group">
         <div className="relative z-10 flex items-center justify-between">
            <div>
               <h4 className="text-2xl font-black italic tracking-tighter mb-2">Sistem Optimizasyonu</h4>
               <p className="text-white/70 text-sm max-w-lg">Hiipota yapay zekası veritabanını anlık olarak tarıyor ve performans iyileştirmeleri uyguluyor.</p>
            </div>
            <button 
              onClick={onRefresh}
              className="p-4 bg-white/20 hover:bg-white text-white hover:text-indigo-600 rounded-2xl transition-all shadow-xl"
            >
               <RefreshCw className="w-6 h-6 group-hover:rotate-180 transition-transform duration-700" />
            </button>
         </div>
         <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32 blur-3xl" />
      </div>
    </div>
  );
}

function ActiveUsersDetail({ isSuperAdmin, onRefreshStats }: { isSuperAdmin?: boolean, onRefreshStats?: () => void }) {
  const { data: session } = useSession();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [intervalVal, setIntervalVal] = useState(30);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedUserLog, setSelectedUserLog] = useState<any>(null);
  const [deleteRange, setDeleteRange] = useState({ start: "", end: "" });
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>({ key: 'status', direction: 'asc' });
  const [colWidths, setColWidths] = useState<Record<string, number>>({
    company: 110,
    user: 160,
    login: 140,
    module: 160,
    logout: 140,
    duration: 60,
    status: 80,
    location: 130,
    device: 140,
    actions: 100
  });

  const resizingCol = React.useRef<string | null>(null);
  const startX = React.useRef<number>(0);
  const startWidth = React.useRef<number>(0);

  const onMouseDown = (id: string, e: React.MouseEvent) => {
    resizingCol.current = id;
    startX.current = e.pageX;
    startWidth.current = colWidths[id];
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  };

  const onMouseMove = (e: MouseEvent) => {
    if (!resizingCol.current) return;
    const diff = e.pageX - startX.current;
    const newWidth = Math.max(40, startWidth.current + diff);
    setColWidths(prev => ({ ...prev, [resizingCol.current!]: newWidth }));
  };

  const onMouseUp = () => {
    resizingCol.current = null;
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", onMouseUp);
    document.body.style.cursor = "default";
    document.body.style.userSelect = "auto";
  };

  const getReadableModule = (path: string) => {
    if (!path) return "PANEL ANA SAYFA";
    const p = path.toLowerCase();
    const mapping: Record<string, string> = {
      "/panel": "PANEL ANA SAYFA",
      "/panel/tickets/new": "TALEPLER SİSTEMİ - TALEP GİRİŞİ",
      "/panel/tickets": "TALEPLER LİSTESİ",
      "/panel/employees": "PERSONEL YÖNETİMİ",
      "/panel/leave": "İZİN YÖNETİMİ",
      "/panel/reports": "RAPORLAR MERKEZİ",
      "/panel/settings": "SİSTEM AYARLARI",
      "/panel/admin/active-sessions": "OTURUM YÖNETİMİ",
      "/panel/profile": "PROFİLİM",
      "/panel/announcements": "DUYURULAR",
      "/panel/performance": "PERFORMANS YÖNETİMİ",
      "/panel/expense": "MASRAF YÖNETİMİ",
      "/panel/fleet": "ARAÇ YÖNETİMİ",
      "/panel/cma": "ÇMA ANKET SİSTEMİ",
    };
    if (mapping[p]) return mapping[p];
    for (const key in mapping) { if (p.startsWith(key)) return mapping[key]; }
    return path.toUpperCase();
  };

  const parseUA = (ua: string) => {
    if (!ua) return "Bilinmiyor";
    let browser = "Web", os = "Cihaz";
    if (ua.includes("Chrome")) browser = "Chrome";
    else if (ua.includes("Firefox")) browser = "Firefox";
    else if (ua.includes("Safari") && !ua.includes("Chrome")) browser = "Safari";
    else if (ua.includes("Edge")) browser = "Edge";
    if (ua.includes("Windows")) os = "Windows";
    else if (ua.includes("Mac")) os = "macOS";
    else if (ua.includes("Android")) os = "Android";
    else if (ua.includes("iPhone")) os = "iOS";
    return `${os} / ${browser}`;
  };

  const handleKill = async (id: string) => {
    if (!confirm("Bu oturumu sonlandırmak istediğinize emin misiniz?")) return;
    try {
      const res = await fetch("/api/admin/active-users", {
        method: "PATCH",
        body: JSON.stringify({ id, action: "KILL" })
      });
      if (res.ok) {
        toast.success("Oturum sonlandırıldı.");
        fetchLogs();
      }
    } catch (e) { toast.error("İşlem başarısız."); }
  };

  const fetchLogs = async () => {
    try {
      const res = await fetch("/api/admin/active-users?type=full");
      const d = await res.json();
      setLogs(d.logs || []);
    } catch (e) {
      toast.error("Loglar yüklenemedi");
    } finally {
      setLoading(false);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/admin/system-settings");
      const d = await res.json();
      setIntervalVal(d.interval);
    } catch (e) {}
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  useEffect(() => {
    fetchLogs();
    const t = setInterval(() => {
      fetchLogs();
    }, intervalVal * 1000);
    return () => clearInterval(t);
  }, [intervalVal]);

  const handleExport = async () => {
    const exportData = logs.map(l => ({
      "Şirket": l.tenant?.name,
      "Kullanıcı Adı": l.username,
      "Oturum Açma Zamanı": new Date(l.loginAt).toLocaleString('tr-TR'),
      "Son Görülen Modül": l.lastModule || "/",
      "Sistemden Ayrılma Zamanı": l.status === "ACTIVE" ? "Aktif" : (l.logoutAt ? new Date(l.logoutAt).toLocaleString('tr-TR') : "-"),
      "Dakika": l.status === "ACTIVE" ? Math.floor((new Date().getTime() - new Date(l.loginAt).getTime()) / 60000) : l.minutesActive,
      "Durum": l.status === "ACTIVE" ? "Aktif" : "Pasif"
    }));

    const XLSX = await import("xlsx");
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Loglar");
    const dateStr = new Date().toLocaleDateString('tr-TR').replace(/\./g, '');
    XLSX.writeFile(wb, `HiipotaGirisCikisLoglari${dateStr}.xlsx`);
    toast.success("Excel dosyası indiriliyor");
  };

  const handleDelete = async (all: boolean) => {
    try {
      let url = "/api/admin/active-users?";
      if (all) url += "all=true";
      else url += `start=${deleteRange.start}&end=${deleteRange.end}`;

      const res = await fetch(url, { method: "DELETE" });
      if (res.ok) {
        toast.success("Loglar silindi");
        fetchLogs();
        if (onRefreshStats) onRefreshStats();
        setShowDeleteModal(false);
      }
    } catch (e) {
      toast.error("Silme işlemi başarısız");
    }
  };

  const updateInterval = async (v: number) => {
    try {
      await fetch("/api/admin/system-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interval: v })
      });
      setIntervalVal(v);
      toast.success(`Heartbeat ${v}s olarak güncellendi`);
    } catch (e) {}
  };

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedLogs = [...logs].sort((a, b) => {
    if (!sortConfig) return 0;
    const { key, direction } = sortConfig;
    
    let valA = a[key];
    let valB = b[key];

    if (key === 'tenant') {
      valA = a.tenant?.name;
      valB = b.tenant?.name;
    }

    if (valA < valB) return direction === 'asc' ? -1 : 1;
    if (valA > valB) return direction === 'asc' ? 1 : -1;
    return 0;
  });

  if (loading) return <div className="p-12 text-center text-xs font-black uppercase italic animate-pulse text-slate-400">Loglar yükleniyor...</div>;

  return (
    <div className="flex flex-col">
      {/* Table Toolbar */}
      <div className="bg-slate-50 dark:bg-white/2 p-4 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-6">
            {isSuperAdmin && (
              <div className="flex items-center gap-2">
                 <p className="text-[10px] font-black text-slate-400 uppercase italic">Seçili:</p>
                 <div className="flex gap-1">
                   {[10, 30, 60, 120].map(v => (
                     <button 
                       key={v}
                       onClick={() => updateInterval(v)}
                       className={clsx(
                         "px-2 py-1 rounded-md text-[9px] font-black uppercase transition-all border", 
                         intervalVal === v 
                          ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20" 
                          : "bg-white dark:bg-white/5 text-slate-500 border-slate-200 dark:border-white/5 hover:border-indigo-500"
                       )}
                     >
                       {v}s
                     </button>
                   ))}
                 </div>
              </div>
            )}
        </div>
        <div className="flex items-center gap-2">
           {isSuperAdmin && (
             <>
               <button 
                 onClick={handleExport}
                 className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-xl text-[10px] font-black uppercase italic hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20"
               >
                 <Download className="w-3 h-3" /> Excel Al
               </button>
               <button 
                 onClick={() => setShowDeleteModal(true)}
                 className="flex items-center gap-2 px-4 py-2 bg-rose-500 text-white rounded-xl text-[10px] font-black uppercase italic hover:bg-rose-600 transition-all shadow-lg shadow-rose-500/20"
               >
                 <Trash2 className="w-3 h-3" /> Logları Temizle
               </button>
             </>
           )}
           <button onClick={fetchLogs} className="p-2 text-slate-400 hover:text-indigo-500"><RefreshCw className="w-4 h-4" /></button>
        </div>
      </div>

      {/* Table Content */}
        <div className="overflow-x-auto relative flex-1">
          <table className="w-full text-left border-collapse table-fixed">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-white/5 border-b border-slate-100 dark:border-white/5 sticky top-0 z-10">
                {[
                  { id: 'company', label: 'ŞİRKET', icon: Building2, show: isSuperAdmin },
                  { id: 'user', label: 'KULLANICI', icon: Users, show: true },
                  { id: 'login', label: 'GİRİŞ', icon: Clock, show: true },
                  { id: 'module', label: 'MODÜL', icon: Activity, show: true },
                  { id: 'logout', label: 'AYRILMA', icon: ShieldCheck, show: true },
                  { id: 'duration', label: 'DK', icon: Clock, show: true },
                  { id: 'location', label: 'KONUM', icon: FileText, show: isSuperAdmin },
                  { id: 'device', label: 'CİHAZ', icon: Database, show: isSuperAdmin },
                  { id: 'status', label: 'DURUM', icon: Zap, show: true },
                  { id: 'actions', label: 'İŞLEM', icon: RefreshCw, show: isSuperAdmin }
                ].filter(c => c.show).map(col => (
                  <th 
                    key={col.id} 
                    style={{ width: colWidths[col.id] }}
                    className="p-2 text-[9px] font-black text-slate-400 uppercase italic relative group border-r border-slate-100 dark:border-white/5 last:border-r-0"
                  >
                    <div className="flex items-center gap-1">
                      <col.icon className="w-3 h-3 opacity-50" />
                      <span className="truncate">{col.label}</span>
                    </div>
                    <div 
                      onMouseDown={(e) => onMouseDown(col.id, e)}
                      className="absolute right-0 top-0 bottom-0 w-2 hover:w-3 bg-transparent hover:bg-indigo-500/30 cursor-col-resize transition-all z-10 -mr-1"
                      title="Boyutlandır"
                    />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-white/5">
            {sortedLogs.map((log) => (
                <tr 
                  key={log.id} 
                  onDoubleClick={() => setSelectedUserLog(log)}
                  className={clsx(
                    "hover:bg-slate-50 dark:hover:bg-white/2 transition-colors group text-[8.5px] h-5 cursor-pointer select-none",
                    log.status === "PASSIVE" && "opacity-60"
                  )}
                >
                {isSuperAdmin && (
                  <td className="px-2 py-0 border-r border-slate-100 dark:border-white/5 truncate">
                    <span className="font-black text-indigo-600 dark:text-indigo-400 italic uppercase">
                      {log.tenant?.name || 'SİSTEM'}
                    </span>
                  </td>
                )}
                <td className="px-2 py-0 border-r border-slate-100 dark:border-white/5">
                  <div className="flex flex-col leading-none">
                    <span className="font-black text-slate-800 dark:text-white italic uppercase truncate">{log.firstName} {log.lastName}</span>
                    <span className="text-[7px] font-bold text-slate-400 opacity-60">@{log.username}</span>
                  </div>
                </td>
                <td className="px-2 py-0 border-r border-slate-100 dark:border-white/5">
                  <span className="font-bold text-slate-600 dark:text-slate-300">
                    {format(new Date(log.loginAt), "dd.MM HH:mm", { locale: tr })}
                  </span>
                </td>
                <td className="px-2 py-0 border-r border-slate-100 dark:border-white/5">
                  <span className="px-1.5 py-0.5 bg-indigo-50 dark:bg-indigo-500/10 rounded text-[7.5px] font-black text-indigo-600 dark:text-indigo-400 uppercase italic truncate block border border-indigo-100 dark:border-indigo-500/20">
                    {getReadableModule(log.lastModule)}
                  </span>
                </td>
                <td className="px-2 py-0 border-r border-slate-100 dark:border-white/5">
                  {log.status === "ACTIVE" ? (
                    <span className="font-black text-emerald-500 uppercase italic flex items-center gap-1">
                      <div className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" /> SİSTEMDE
                    </span>
                  ) : (
                    <span className="font-bold text-slate-400">
                      {log.logoutAt ? format(new Date(log.logoutAt), "dd.MM HH:mm", { locale: tr }) : '-'}
                    </span>
                  )}
                </td>
                <td className="px-2 py-0 border-r border-slate-100 dark:border-white/5 text-center font-black text-indigo-500 italic">
                  {log.status === "ACTIVE" 
                    ? Math.floor((new Date().getTime() - new Date(log.loginAt).getTime()) / 60000)
                    : log.minutesActive}
                </td>
                {isSuperAdmin && (
                  <>
                    <td className="px-2 py-0 border-r border-slate-100 dark:border-white/5">
                       <div className="flex items-center gap-1 text-[8px] font-bold text-slate-700 dark:text-slate-200 truncate">
                          <div className="w-3 h-2 bg-gradient-to-b from-red-600 via-white to-red-600 rounded-[1px] border border-slate-200 shrink-0" />
                          <span className="truncate uppercase italic font-black">{log.location || 'İstanbul, TR'}</span>
                       </div>
                    </td>
                    <td className="px-2 py-0 border-r border-slate-100 dark:border-white/5">
                       <div className="flex items-center gap-1.5">
                          <span className="text-[7.5px] font-black text-slate-700 dark:text-slate-200 truncate uppercase italic">
                            {parseUA(log.userAgent)}
                          </span>
                       </div>
                    </td>
                  </>
                )}
                <td className="px-2 py-0 border-r border-slate-100 dark:border-white/5">
                   <div className={clsx(
                     "inline-flex items-center gap-1 px-1.5 py-0 rounded-full text-[8px] font-black uppercase italic",
                     log.status === "ACTIVE" ? "bg-emerald-500/10 text-emerald-500" : "bg-slate-500/10 text-slate-500"
                   )}>
                     <div className={clsx("w-1 h-1 rounded-full", log.status === "ACTIVE" ? "bg-emerald-500" : "bg-slate-500")}></div>
                     {log.status === "ACTIVE" ? "A" : "P"}
                   </div>
                </td>
                {isSuperAdmin && (
                  <td className="px-2 py-0 text-right">
                     <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-all">
                        <button 
                          onClick={() => setSelectedUserLog(log)}
                          className="p-1 hover:bg-indigo-500/10 text-indigo-500 rounded"
                        >
                          <Eye className="w-3 h-3" />
                        </button>
                     </div>
                  </td>
                )}
              </tr>
            ))}
            </tbody>
          </table>
          {sortedLogs.length === 0 && (
            <div className="p-20 text-center space-y-4">
              <FileText className="w-12 h-12 text-slate-200 mx-auto" />
              <p className="text-[10px] font-black text-slate-400 uppercase italic">Henüz log kaydı bulunmuyor</p>
            </div>
          )}
        </div>

      {/* User Detail Summary Modal */}
      {selectedUserLog && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setSelectedUserLog(null)} />
          <div className="relative bg-white dark:bg-slate-900 rounded-[2.5rem] w-full max-w-lg overflow-hidden shadow-[0_32px_64px_-12px_rgba(0,0,0,0.5)] border border-slate-200 dark:border-white/10 animate-in zoom-in-95 duration-300">
             {/* Header Banner */}
             <div className="bg-slate-100 dark:bg-slate-900 p-8 flex items-center gap-6">
                <div className="w-16 h-16 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-2xl rotate-3">
                   <Users className="w-8 h-8 text-white" />
                </div>
                <div>
                   <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.3em] italic mb-1">OTURUM ÖZETİ</p>
                   <h3 className="text-2xl font-black text-slate-900 dark:text-white italic uppercase tracking-tighter leading-none">
                     {selectedUserLog.firstName} {selectedUserLog.lastName}
                   </h3>
                   <p className="text-slate-500 dark:text-white/40 text-[10px] font-bold mt-2 uppercase tracking-widest italic">@{selectedUserLog.username} — {selectedUserLog.tenant?.name}</p>
                </div>
             </div>

             {/* Content */}
             <div className="p-8 space-y-6">
                <div className="grid grid-cols-2 gap-6">
                   <div className="space-y-1">
                      <p className="text-[9px] font-black text-slate-400 uppercase italic">GİRİŞ ZAMANI</p>
                      <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200 font-bold text-sm">
                         <Clock className="w-4 h-4 text-indigo-500" />
                         {format(new Date(selectedUserLog.loginAt), "dd MMMM yyyy HH:mm", { locale: tr })}
                      </div>
                   </div>
                   <div className="space-y-1 text-right">
                      <p className="text-[9px] font-black text-slate-400 uppercase italic text-right">AKTİF SÜRE</p>
                      <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-50 dark:bg-indigo-500/10 rounded-full text-indigo-600 font-black italic text-sm">
                         {selectedUserLog.status === "ACTIVE" 
                           ? Math.floor((new Date().getTime() - new Date(selectedUserLog.loginAt).getTime()) / 60000)
                           : selectedUserLog.minutesActive} Dakika
                      </div>
                   </div>
                </div>

                <div className="p-6 bg-slate-50 dark:bg-white/5 rounded-3xl border border-slate-100 dark:border-white/5 space-y-4">
                   <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-white/5 pb-3">
                      <span className="text-[10px] font-black text-slate-400 uppercase italic">LOKASYON</span>
                      <span className="text-xs font-black text-slate-900 dark:text-white italic">{selectedUserLog.location || 'İstanbul, Türkiye'}</span>
                   </div>
                   <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-white/5 pb-3">
                      <span className="text-[10px] font-black text-slate-400 uppercase italic">CİHAZ / OS</span>
                      <span className="text-xs font-black text-slate-900 dark:text-white italic">{parseUA(selectedUserLog.userAgent)}</span>
                   </div>
                   <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black text-slate-400 uppercase italic">SON MODÜL</span>
                      <span className="text-xs font-black text-indigo-600 dark:text-indigo-400 italic">{getReadableModule(selectedUserLog.lastModule)}</span>
                   </div>
                </div>

                <div className="flex items-center justify-between pt-4">
                   <button 
                     onClick={() => setSelectedUserLog(null)}
                     className="px-6 py-3 text-slate-400 font-black text-[11px] uppercase italic hover:text-slate-600 transition-all"
                   >
                     Vazgeç
                   </button>
                   
                   {selectedUserLog.status === "ACTIVE" && selectedUserLog.userId !== session?.user?.id && (
                     <button 
                       onClick={() => {
                         handleKill(selectedUserLog.id);
                         setSelectedUserLog(null);
                       }}
                       className="px-10 py-3 bg-rose-600 text-white rounded-2xl font-black text-[11px] uppercase italic hover:bg-rose-700 transition-all shadow-xl shadow-rose-600/20 flex items-center gap-2"
                     >
                        <Zap className="w-4 h-4" /> OTURUMU SONLANDIR (KICK)
                     </button>
                   )}
                </div>
             </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" onClick={() => setShowDeleteModal(false)} />
          <div className="relative bg-white dark:bg-slate-900 rounded-[2.5rem] w-full max-w-md p-8 shadow-2xl animate-in zoom-in-95 duration-300">
            <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase italic tracking-tighter mb-2">Logları Temizle</h3>
            <p className="text-xs font-medium text-slate-500 mb-8 italic leading-relaxed">
              Sistemdeki şişkinliği azaltmak için eski logları silebilirsiniz. Bu işlem geri alınamaz.
            </p>
            
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase italic mb-2 block">Başlangıç</label>
                  <input 
                    type="date" 
                    value={deleteRange.start}
                    onChange={e => setDeleteRange({...deleteRange, start: e.target.value})}
                    className="w-full bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 p-3 rounded-2xl text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase italic mb-2 block">Bitiş</label>
                  <input 
                    type="date" 
                    value={deleteRange.end}
                    onChange={e => setDeleteRange({...deleteRange, end: e.target.value})}
                    className="w-full bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 p-3 rounded-2xl text-xs font-bold"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button 
                  onClick={() => handleDelete(false)}
                  disabled={!deleteRange.start || !deleteRange.end}
                  className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-[11px] uppercase italic hover:bg-indigo-700 transition-all disabled:opacity-50"
                >
                  Belirli Aralığı Sil
                </button>
                <button 
                  onClick={() => {
                    if (confirm("Tüm logları tamamen silmek istediğinizden emin misiniz?")) {
                      handleDelete(true);
                    }
                  }}
                  className="w-full py-4 bg-rose-500/10 text-rose-500 border border-rose-500/20 rounded-2xl font-black text-[11px] uppercase italic hover:bg-rose-500 hover:text-white transition-all"
                >
                  Tüm Logları Temizle
                </button>
                <button 
                  onClick={() => setShowDeleteModal(false)}
                  className="w-full py-4 text-slate-400 font-black text-[11px] uppercase italic hover:text-slate-600 transition-all"
                >
                  Vazgeç
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AssetStatsDetail({ isSuperAdmin, statId, apiEndpoint }: { isSuperAdmin?: boolean, statId: string, apiEndpoint: string }) {
  const [statsData, setStatsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState<{ type: string; value: string; label: string } | null>(null);

  const initialColumns = React.useMemo(() => {
    const cols = [
      { key: "category", label: "KATEGORİ", width: "100px", visible: true },
      { key: "name", label: "VARLIK ADI", width: "220px", visible: true },
      { key: "serialNumber", label: "SERİ NO", width: "120px", visible: true, render: (val: string) => <span className="font-mono text-[9px] opacity-70">{val || "—"}</span> },
      { key: "status", label: "DURUM", width: "120px", visible: true },
      { key: "condition", label: "KONDİSYON", width: "120px", visible: true }
    ];
    if (isSuperAdmin) {
      cols.unshift({
        key: "tenant",
        label: "ŞİRKET ADI",
        width: "150px",
        visible: true,
        render: (val: any) => <span className="font-black text-indigo-600 dark:text-indigo-400 text-[10px] uppercase italic">{val?.name || "—"}</span>
      } as any);
    }
    return cols;
  }, [isSuperAdmin]);

  const tableExtraParams = React.useMemo(() => {
    let tenantId = "all";
    if (apiEndpoint) {
      try {
        const urlObj = new URL(apiEndpoint, window.location.origin);
        tenantId = urlObj.searchParams.get("tenantId") || "all";
      } catch (e) {}
    }
    return {
      tenantId,
      [selectedFilter?.type || ""]: selectedFilter?.value || ""
    };
  }, [apiEndpoint, selectedFilter]);

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      try {
        let tenantParam = "";
        if (apiEndpoint) {
          try {
            const urlObj = new URL(apiEndpoint, window.location.origin);
            const tenantId = urlObj.searchParams.get("tenantId");
            if (tenantId) {
              tenantParam = `?tenantId=${tenantId}`;
            }
          } catch (e) {
            console.error("Error parsing endpoint:", e);
          }
        }
        const res = await fetch(`/api/assets/stats${tenantParam}`);
        const data = await res.json();
        setStatsData(data);
      } catch (e) {
        toast.error("İstatistikler yüklenirken bir hata oluştu.");
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [apiEndpoint]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-4">
        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
        <span className="text-xs font-black uppercase tracking-widest text-slate-400 animate-pulse">Rapor Analiz Ediliyor...</span>
      </div>
    );
  }

  if (!statsData) return <div className="text-center py-12 text-slate-400">Veri bulunamadı.</div>;

  const { summary, categories, conditions, departments, topEmployees } = statsData;

  if (selectedFilter) {
    return (
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="flex items-center justify-between bg-slate-50 dark:bg-white/5 p-4 rounded-3xl border border-slate-100 dark:border-white/5">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setSelectedFilter(null)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] uppercase italic rounded-xl transition-all shadow-md flex items-center gap-2"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Geri Dön
            </button>
            <div>
              <h4 className="text-xs font-black uppercase italic text-slate-800 dark:text-white">{selectedFilter.label}</h4>
              <p className="text-[8px] font-bold text-slate-400 uppercase italic">Filtrelenmiş Cihaz Listesi</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-white/5 p-2 shadow-sm">
          <DynamicTable
            tableName="modal_assets_detail"
            apiEndpoint="/api/assets"
            columns={initialColumns}
            extraParams={tableExtraParams}
            isSuperAdmin={isSuperAdmin}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 p-2">
      {/* Üst Kartlar: Maliyet ve Durum Özeti */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl text-white shadow-xl relative overflow-hidden border border-white/5">
          <div className="flex items-center gap-3 mb-3">
             <div className="w-10 h-10 bg-white/10 rounded-2xl flex items-center justify-center">
                <PieChart className="w-5 h-5 text-indigo-400" />
             </div>
             <p className="text-[10px] font-black text-slate-300 uppercase tracking-wider">TOPLAM ENVANTER DEĞERİ</p>
          </div>
          <h4 className="text-3xl font-black italic tracking-tight text-white leading-none">
            {new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(summary.totalValue || 0)}
          </h4>
          <p className="text-[9px] text-slate-400 mt-2 font-bold uppercase italic">
            Kayıtlı {summary.totalCount} adet varlığın alış fiyatı toplamı
          </p>
          <div className="absolute -right-10 -bottom-10 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl" />
        </div>

        <div className="p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-white/5 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
             <div className="w-10 h-10 bg-indigo-500/10 text-indigo-500 rounded-2xl flex items-center justify-center">
                <Activity className="w-5 h-5" />
             </div>
             <p className="text-[10px] font-black text-slate-400 dark:text-slate-400 uppercase tracking-wider">DURUM DAĞILIMI</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
             <div 
               onClick={() => summary.statusCounts.AVAILABLE > 0 && setSelectedFilter({ type: "status", value: "AVAILABLE", label: "IT Envanteri (Boşta)" })}
               className={clsx(
                 "transition-all duration-200 p-2 rounded-2xl border border-transparent",
                 summary.statusCounts.AVAILABLE > 0 
                   ? "cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5 hover:border-slate-100 dark:hover:border-white/5 active:scale-95" 
                   : "cursor-not-allowed opacity-40"
               )}
             >
               <p className="text-[8px] font-black text-slate-400 uppercase">IT Envanteri (Boşta)</p>
               <h5 className="text-lg font-black text-emerald-500 italic">{summary.statusCounts.AVAILABLE || 0} Adet</h5>
             </div>
             <div 
               onClick={() => summary.statusCounts.ASSIGNED > 0 && setSelectedFilter({ type: "status", value: "ASSIGNED", label: "Zimmetli (Kullanımda)" })}
               className={clsx(
                 "transition-all duration-200 p-2 rounded-2xl border border-transparent",
                 summary.statusCounts.ASSIGNED > 0 
                   ? "cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5 hover:border-slate-100 dark:hover:border-white/5 active:scale-95" 
                   : "cursor-not-allowed opacity-40"
               )}
             >
               <p className="text-[8px] font-black text-slate-400 uppercase">Zimmetli (Kullanımda)</p>
               <h5 className="text-lg font-black text-indigo-500 italic">{summary.statusCounts.ASSIGNED || 0} Adet</h5>
             </div>
             <div 
               onClick={() => summary.statusCounts.UNDER_REPAIR > 0 && setSelectedFilter({ type: "status", value: "UNDER_REPAIR", label: "Tamirdeki Cihazlar" })}
               className={clsx(
                 "transition-all duration-200 p-2 rounded-2xl border border-transparent",
                 summary.statusCounts.UNDER_REPAIR > 0 
                   ? "cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5 hover:border-slate-100 dark:hover:border-white/5 active:scale-95" 
                   : "cursor-not-allowed opacity-40"
               )}
             >
               <p className="text-[8px] font-black text-slate-400 uppercase">Tamirde</p>
               <h5 className="text-lg font-black text-amber-500 italic">{summary.statusCounts.UNDER_REPAIR || 0} Adet</h5>
             </div>
             <div 
               onClick={() => summary.statusCounts.PERT > 0 && setSelectedFilter({ type: "status", value: "PERT", label: "Pert / Hurda Cihazlar" })}
               className={clsx(
                 "transition-all duration-200 p-2 rounded-2xl border border-transparent",
                 summary.statusCounts.PERT > 0 
                   ? "cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5 hover:border-slate-100 dark:hover:border-white/5 active:scale-95" 
                   : "cursor-not-allowed opacity-40"
               )}
             >
               <p className="text-[8px] font-black text-slate-400 uppercase">Pert / Hurda</p>
               <h5 className="text-lg font-black text-rose-500 italic">{summary.statusCounts.PERT || 0} Adet</h5>
             </div>
          </div>
        </div>

        <div className="p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-white/5 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
             <div className="w-10 h-10 bg-purple-500/10 text-purple-500 rounded-2xl flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
             </div>
             <p className="text-[10px] font-black text-slate-400 dark:text-slate-400 uppercase tracking-wider">GARANTİ / BAKIM ANALİZİ</p>
          </div>
          <div className="space-y-2">
             <div 
               onClick={() => summary.warranty.expired > 0 && setSelectedFilter({ type: "warrantyStatus", value: "EXPIRED", label: "Garantisi Biten Cihazlar" })}
               className={clsx(
                 "flex justify-between items-center text-[10px] p-1.5 rounded-xl transition-all",
                 summary.warranty.expired > 0 
                   ? "cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5 active:scale-95" 
                   : "cursor-not-allowed opacity-50"
               )}
             >
               <span className="font-bold text-rose-500 uppercase italic">Garantisi Bitenler</span>
               <span className="font-black italic text-rose-600 dark:text-rose-400">{summary.warranty.expired} Varlık</span>
             </div>
             <div className="w-full h-1.5 bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden">
               <div 
                 className="h-full bg-rose-500 rounded-full" 
                 style={{ width: `${summary.totalCount ? (summary.warranty.expired / summary.totalCount) * 100 : 0}%` }}
               />
             </div>

             <div 
               onClick={() => summary.warranty.expiringSoon > 0 && setSelectedFilter({ type: "warrantyStatus", value: "EXPIRING_SOON", label: "Garantisi Yakında Bitecek Cihazlar (Son 90 Gün)" })}
               className={clsx(
                 "flex justify-between items-center text-[10px] p-1.5 rounded-xl transition-all",
                 summary.warranty.expiringSoon > 0 
                   ? "cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5 active:scale-95" 
                   : "cursor-not-allowed opacity-50"
               )}
             >
               <span className="font-bold text-amber-500 uppercase italic">Son 90 Gün (Kritik)</span>
               <span className="font-black italic text-amber-600 dark:text-amber-400">{summary.warranty.expiringSoon} Varlık</span>
             </div>
             <div className="w-full h-1.5 bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden">
               <div 
                 className="h-full bg-amber-500 rounded-full" 
                 style={{ width: `${summary.totalCount ? (summary.warranty.expiringSoon / summary.totalCount) * 100 : 0}%` }}
               />
             </div>
          </div>
        </div>
      </div>

      {/* Detay Analizler */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Sol Kolon: Kategorilere Göre Dağılım */}
        <div className="p-8 bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-white/5 shadow-sm space-y-6">
           <div className="flex justify-between items-center border-b border-slate-100 dark:border-white/5 pb-4">
              <div>
                 <h4 className="text-xs font-black uppercase italic text-slate-800 dark:text-white">KATEGORİ BAZLI ANALİZ</h4>
                 <p className="text-[8px] font-bold text-slate-400 uppercase italic">Varlıkların Kategorilere Göre Yoğunluğu</p>
              </div>
              <span className="px-3 py-1 bg-indigo-50 dark:bg-indigo-500/10 rounded-full text-indigo-600 dark:text-indigo-400 text-[9px] font-black italic">
                {categories.length} Kategori
              </span>
           </div>
           
           <div className="space-y-4 max-h-[350px] overflow-y-auto pr-2 custom-scrollbar">
             {categories.map((cat: any, idx: number) => {
               const percentage = summary.totalCount ? (cat.count / summary.totalCount) * 100 : 0;
               return (
                 <div 
                   key={idx} 
                   onClick={() => cat.count > 0 && setSelectedFilter({ type: "category", value: cat.name, label: `${cat.name} Kategorisindeki Cihazlar` })}
                   className={clsx(
                     "space-y-1.5 p-1.5 rounded-xl border border-transparent transition-all",
                     cat.count > 0 
                       ? "cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5 active:scale-[0.99]" 
                       : "cursor-not-allowed opacity-50"
                   )}
                 >
                   <div className="flex justify-between items-end text-[10px] font-black">
                     <span className="text-slate-700 dark:text-slate-300 uppercase italic truncate max-w-[180px]">{cat.name}</span>
                     <div className="flex items-center gap-3 shrink-0">
                       <span className="text-slate-400 font-bold">{cat.count} Adet</span>
                       <span className="text-indigo-600 dark:text-indigo-400 italic font-bold">
                         {new Intl.NumberFormat("tr-TR").format(cat.value || 0)} ₺
                       </span>
                     </div>
                   </div>
                   <div className="w-full h-2 bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden">
                     <div 
                       className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-full"
                       style={{ width: `${percentage}%` }}
                     />
                   </div>
                 </div>
               );
             })}
           </div>
        </div>

        {/* Sağ Kolon: En Çok Zimmete Sahip Personeller & Kondisyon */}
        <div className="space-y-8">
           {/* En Çok Zimmete Sahip Personel */}
           <div className="p-8 bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-white/5 shadow-sm space-y-6">
              <div className="flex justify-between items-center border-b border-slate-100 dark:border-white/5 pb-4">
                 <div>
                    <h4 className="text-xs font-black uppercase italic text-slate-800 dark:text-white">EN ÇOK ZİMMET ALAN PERSONELLER</h4>
                    <p className="text-[8px] font-bold text-slate-400 uppercase italic">Kullanıcı Başına Aktif Cihaz Oranları</p>
                 </div>
                 <Users className="w-4 h-4 text-slate-400" />
              </div>

              <div className="space-y-3">
                 {topEmployees.map((emp: any, idx: number) => (
                   <div 
                     key={idx} 
                     onClick={() => emp.count > 0 && setSelectedFilter({ type: "employeeId", value: emp.id, label: `${emp.name} Zimmetindeki Cihazlar` })}
                     className={clsx(
                       "flex items-center justify-between p-3 bg-slate-50 dark:bg-white/2 rounded-2xl border border-slate-100/50 dark:border-white/5 transition-all w-full",
                       emp.count > 0 
                         ? "cursor-pointer hover:bg-slate-100 dark:hover:bg-white/5 active:scale-[0.99]" 
                         : "cursor-not-allowed opacity-50"
                     )}
                   >
                      <div className="flex items-center gap-3">
                         <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-black italic text-xs rotate-3">
                            {idx + 1}
                         </div>
                         <div>
                            <p className="text-[10px] font-black text-slate-800 dark:text-white uppercase italic">{emp.name}</p>
                         </div>
                      </div>
                      <span className="px-3 py-1 bg-indigo-50 dark:bg-indigo-500/10 rounded-xl text-indigo-600 dark:text-indigo-400 text-[10px] font-black italic">
                        {emp.count} Cihaz
                      </span>
                   </div>
                 ))}
                 {topEmployees.length === 0 && (
                   <div className="text-center py-6 text-slate-400 text-xs italic">
                     Aktif zimmet kaydı bulunmuyor.
                   </div>
                 )}
              </div>
           </div>

           {/* Kondisyon Dağılımı */}
           <div className="p-8 bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-white/5 shadow-sm space-y-6">
              <div className="flex justify-between items-center border-b border-slate-100 dark:border-white/5 pb-4">
                 <div>
                    <h4 className="text-xs font-black uppercase italic text-slate-800 dark:text-white">KONDİSYON DEĞERLENDİRMESİ</h4>
                    <p className="text-[8px] font-bold text-slate-400 uppercase italic">Envanterin Fiziksel Durum Analizi</p>
                 </div>
                 <ShieldCheck className="w-4 h-4 text-slate-400" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                 {conditions.map((cond: any, idx: number) => (
                   <div 
                     key={idx} 
                     onClick={() => cond.count > 0 && setSelectedFilter({ type: "condition", value: cond.name, label: `${cond.name} Durumundaki Cihazlar` })}
                     className={clsx(
                       "p-3 bg-slate-50/50 dark:bg-white/2 rounded-2xl border border-slate-100/50 dark:border-white/5 flex flex-col justify-between transition-all",
                       cond.count > 0 
                         ? "cursor-pointer hover:bg-slate-100 dark:hover:bg-white/5 active:scale-[0.99]" 
                         : "cursor-not-allowed opacity-50"
                     )}
                   >
                      <span className="text-[9px] font-black text-slate-400 uppercase italic">{cond.name}</span>
                      <h5 className="text-lg font-black text-slate-800 dark:text-white italic mt-1">{cond.count} Cihaz</h5>
                   </div>
                 ))}
                 {conditions.length === 0 && (
                   <div className="col-span-2 text-center py-6 text-slate-400 text-xs italic">
                     Kondisyon kaydı bulunmuyor.
                   </div>
                 )}
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
