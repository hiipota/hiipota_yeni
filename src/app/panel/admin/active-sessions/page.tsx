"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { 
  Users, Search, Filter, Download, Trash2, Clock, Globe, Laptop, Smartphone, 
  XCircle, RefreshCw, ChevronLeft, ChevronRight, Building, ShieldAlert, Zap,
  Info, HelpCircle, Activity, ShieldCheck, Mail, Save, Eraser, MapPin, Monitor,
  Settings, Eye, ShieldOff
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { tr } from "date-fns/locale";
import { toast } from "react-hot-toast";
import { clsx } from "clsx";
import ModuleBanner from "@/components/ModuleBanner";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function ActiveSessionsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalActive, setTotalActive] = useState(0);
  const [pagination, setPagination] = useState({ page: 1, limit: 50, pages: 1, total: 0 });
  const [showHelp, setShowHelp] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // Heartbeat state
  const [heartbeatInterval, setHeartbeatInterval] = useState<number>(30);
  const [updatingHeartbeat, setUpdatingHeartbeat] = useState(false);
  const [systemStats, setSystemStats] = useState({ dbSize: "0 MB", logSize: "0 MB", startDate: "-", endDate: "-" });

  // Filters
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>(""); 
  const [limit, setLimit] = useState("50");
  const [page, setPage] = useState(1);
  const [dateRange, setDateRange] = useState({ start: "", end: "" });

  // Column Resizing
  const [colWidths, setColWidths] = useState<Record<string, number>>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("active_sessions_col_widths_v2");
      return saved ? JSON.parse(saved) : {
        company: 110,
        user: 160,
        login: 150,
        module: 110,
        logout: 150,
        duration: 60,
        status: 70,
        location: 120,
        device: 100,
        actions: 110
      };
    }
    return {};
  });

  const resizingCol = useRef<string | null>(null);
  const startX = useRef<number>(0);
  const startWidth = useRef<number>(0);

  // Modül isimlerini insan dostu isimlere çeviren map
  const getReadableModule = (path: string) => {
    if (!path) return "DASHBOARD";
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
      "/panel/inventory": "ENVANTER YÖNETİMİ",
      "/panel/cma": "ÇMA ANKET SİSTEMİ",
      "/panel/logs": "DENETİM KAYITLARI",
    };

    // Tam eşleşme ara
    if (mapping[p]) return mapping[p];

    // Parçalı eşleşme ara
    for (const key in mapping) {
      if (p.startsWith(key)) return mapping[key];
    }

    return path.toUpperCase();
  };

  useEffect(() => {
    localStorage.setItem("active_sessions_col_widths_v2", JSON.stringify(colWidths));
  }, [colWidths]);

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

  // Actions
  const [spectateData, setSpectateData] = useState<any[] | null>(null);
  const [spectateTarget, setSpectateTarget] = useState<any | null>(null);

  const fetchSettings = useCallback(async () => {
    try {
      const [settingsRes, statsRes] = await Promise.all([
        fetch("/api/admin/system-settings"),
        fetch("/api/admin/system-stats")
      ]);
      const settings = await settingsRes.json();
      const stats = await statsRes.json();
      
      if (settings.interval) setHeartbeatInterval(settings.interval);
      if (stats) {
        setSystemStats({
          dbSize: stats.dbSize,
          logSize: stats.logSize,
          startDate: format(new Date(stats.startDate), "dd.MM.yyyy"),
          endDate: format(new Date(stats.endDate), "dd.MM.yyyy")
        });
      }
    } catch (e) {}
  }, []);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit,
        search,
        status: status || ""
      });
      const res = await fetch(`/api/admin/active-users?${params.toString()}`);
      const data = await res.json();
      
      if (data.error) {
        setErrorMsg(data.error);
        setLogs([]);
      } else {
        setLogs(data.logs || []);
        setTotalActive(data.totalActive || 0);
        setPagination(data.pagination || { page: 1, limit: parseInt(limit), pages: 1, total: 0 });
      }
    } catch (error: any) {
      toast.error("Veriler yüklenemedi: " + error.message);
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, status]);

  useEffect(() => {
    if (session?.user?.role === "SUPER_ADMIN" || session?.user?.role === "COMPANY_ADMIN" || session?.user?.role === "ADMIN") {
      fetchLogs();
      if (session.user.role === "SUPER_ADMIN") fetchSettings();
    }
  }, [fetchLogs, fetchSettings, session]);

  if (!session || (session.user.role !== "SUPER_ADMIN" && session.user.role !== "COMPANY_ADMIN" && session.user.role !== "ADMIN")) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto mb-4" />
          <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase italic">Yetkisiz Erişim</h2>
          <p className="text-sm text-slate-500 mt-2">Bu sayfayı görüntülemek için Admin yetkisi gereklidir.</p>
        </div>
      </div>
    );
  }

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";

  const handleUpdateHeartbeatExplicit = async (val: number) => {
    setUpdatingHeartbeat(true);
    try {
      const res = await fetch("/api/admin/system-settings", {
        method: "PATCH",
        body: JSON.stringify({ interval: val })
      });
      if (res.ok) {
        toast.success(`Heartbeat ${val}s olarak güncellendi.`);
      }
    } catch (e) {
      toast.error("Güncelleme başarısız.");
    } finally {
      setUpdatingHeartbeat(false);
    }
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
    } catch (error) {
      toast.error("İşlem başarısız.");
    }
  };

  const handleBan = async (userId: string, duration: number = 60) => {
    if (!confirm(`Bu kullanıcıyı ${duration} dakika boyunca sistemden uzaklaştırmak (ban) istediğinize emin misiniz?`)) return;
    try {
      const res = await fetch("/api/admin/active-users", {
        method: "PATCH",
        body: JSON.stringify({ action: "BAN", userId, duration })
      });
      if (res.ok) {
        toast.success("Kullanıcı yasaklandı ve tüm oturumları sonlandırıldı.");
        fetchLogs();
      }
    } catch (error) {
      toast.error("İşlem başarısız.");
    }
  };

  const handleSpectate = async (log: any) => {
    setSpectateTarget(log);
    try {
      const res = await fetch(`/api/admin/active-users?spectate=${log.id}`);
      const data = await res.json();
      setSpectateData(data.logs || []);
    } catch (e) {
      toast.error("İzleme verisi alınamadı.");
    }
  };

  const handleDeleteRange = async () => {
    if (!dateRange.start || !dateRange.end) {
      toast.error("Lütfen tarih aralığı seçin.");
      return;
    }
    if (!confirm(`${dateRange.start} - ${dateRange.end} arasındaki TÜM geçmiş loglar silinecek. Emin misiniz?`)) return;
    
    setLoading(true);
    try {
      const params = new URLSearchParams({ start: dateRange.start, end: dateRange.end });
      const res = await fetch(`/api/admin/active-users?${params.toString()}`, { method: "DELETE" });
      if (res.ok) {
        toast.success(`Aralık Temizlendi! Sayfa yenileniyor...`);
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      }
    } catch (error) {
      toast.error("Silme işlemi başarısız.");
    } finally {
      setLoading(false);
    }
  };

  const handleClearAll = async () => {
    if (!confirm("DİKKAT: Sistemdeki TÜM geçmiş oturum logları silinecek (Aktif oturumlar korunur). Emin misiniz?")) return;
    
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/active-users?all=true`, { method: "DELETE" });
      if (res.ok) {
        toast.success(`Tüm geçmiş loglar silindi! Ekran tazeleniyor...`);
        // Force a hard reload to clear any client cache and show updated list
        setTimeout(() => {
          window.location.href = window.location.pathname + "?t=" + Date.now();
        }, 1000);
      }
    } catch (error) {
      toast.error("İşlem başarısız.");
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    const dataToExport = logs.map(l => ({
      "Şirket": l.tenant?.name || "Bilinmiyor",
      "Kullanıcı": `${l.firstName || ''} ${l.lastName || ''} (@${l.username})`,
      "Oturum Açma": format(new Date(l.loginAt), "dd.MM.yyyy HH:mm:ss"),
      "Son Görülme": format(new Date(l.lastSeenAt), "dd.MM.yyyy HH:mm:ss"),
      "Ayrılma Zamanı": l.logoutAt ? format(new Date(l.logoutAt), "dd.MM.yyyy HH:mm:ss") : "AKTİF",
      "Durum": l.status === "ACTIVE" ? "Aktif" : "Pasif",
      "Son Modül": l.lastModule || "-",
      "Süre (Dakika)": l.minutesActive,
      "IP Adresi": l.ipAddress || "-",
      "Konum": l.location || "-",
      "Cihaz": l.userAgent || "-"
    }));

    const XLSX = await import("xlsx");
    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Oturumlar");
    XLSX.writeFile(wb, `Hiipota_Oturum_Loglari_${format(new Date(), "yyyy-MM-dd")}.xlsx`);
  };

  const getDeviceIcon = (ua: string) => {
    if (!ua) return <Globe className="w-3 h-3 text-slate-400" />;
    const lowUA = ua.toLowerCase();
    if (lowUA.includes("mobile") || lowUA.includes("android") || lowUA.includes("iphone")) 
      return <Smartphone className="w-3 h-3 text-emerald-500" />;
    return <Laptop className="w-3 h-3 text-indigo-500" />;
  };

  const firstTime = systemStats.startDate;
  const lastTime = systemStats.endDate;
  const totalSizeMB = systemStats.dbSize;

  const parseUA = (ua: string) => {
    if (!ua) return "Bilinmiyor";
    let browser = "Web";
    let os = "Cihaz";
    
    if (ua.includes("Chrome")) browser = "Chrome";
    else if (ua.includes("Firefox")) browser = "Firefox";
    else if (ua.includes("Safari") && !ua.includes("Chrome")) browser = "Safari";
    else if (ua.includes("Edge")) browser = "Edge";

    if (ua.includes("Windows")) os = "Windows";
    else if (ua.includes("Mac")) os = "macOS";
    else if (ua.includes("Android")) os = "Android";
    else if (ua.includes("iPhone")) os = "iOS";
    else if (ua.includes("Linux")) os = "Linux";

    return `${os} / ${browser}`;
  };

  return (
    <div className="space-y-3">
      <ModuleBanner 
        title={isSuperAdmin ? "SİSTEM OTURUM YÖNETİMİ" : "ŞİRKET AKTİF OTURUMLAR"}
        subtitle={isSuperAdmin 
          ? `Şu an sistemde ${totalActive} aktif kullanıcı bulunuyor. Tüm oturumları buradan izleyebilir ve yönetebilirsiniz.`
          : `Şu an şirketinizde ${totalActive} aktif kullanıcı bulunuyor.`
        }
        icon={<Users className="w-6 h-6 text-indigo-500" />}
        rightContent={
          <div className="flex items-center gap-2">
             {isSuperAdmin && (
               <>
                 <div className="flex items-center gap-2 bg-white/10 p-1 rounded-xl border border-white/20">
                    <span className="text-[9px] font-black uppercase text-white/70 ml-2">Heartbeat:</span>
                    <div className="flex gap-1">
                      {[10, 30, 60, 120].map(v => (
                        <button 
                          key={v}
                          onClick={() => {
                            setHeartbeatInterval(v);
                            handleUpdateHeartbeatExplicit(v);
                          }}
                          className={clsx(
                            "px-2 py-1 rounded-lg text-[9px] font-black uppercase transition-all", 
                            heartbeatInterval === v 
                              ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/50" 
                              : "bg-white/10 text-white/50 hover:bg-white/20"
                          )}
                        >
                          {v}s
                        </button>
                      ))}
                    </div>
                 </div>
                 <button 
                   onClick={handleExport}
                   className="flex items-center gap-2 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[9px] font-black uppercase transition-all shadow-lg shadow-emerald-600/20"
                 >
                   <Download className="w-3.5 h-3.5" /> Excel
                 </button>
               </>
             )}
             <button 
               onClick={fetchLogs}
               className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all"
             >
               <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
             </button>
          </div>
        }
      />

      {/* Toolbar - Ultra Compact */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 bg-white dark:bg-slate-900/50 p-2.5 rounded-[1rem] border border-slate-100 dark:border-white/5 shadow-sm">
        <div className="lg:col-span-3 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input 
            type="text"
            placeholder="Ara (Kullanıcı, IP...)"
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-white/5 border-transparent focus:border-indigo-500 rounded-lg text-[10px] font-bold outline-none transition-all"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <div className="lg:col-span-2">
          <select 
            className="w-full px-3 py-1.5 bg-slate-50 dark:bg-white/5 border-transparent rounded-lg text-[10px] font-bold outline-none cursor-pointer"
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          >
            <option value="">Tüm Durumlar</option>
            <option value="ACTIVE">Aktifler</option>
            <option value="PASSIVE">Pasifler</option>
          </select>
        </div>
        <div className="lg:col-span-1">
           <select 
            className="w-full px-2 py-1.5 bg-slate-50 dark:bg-white/5 border-transparent rounded-lg text-[10px] font-bold outline-none cursor-pointer"
            value={limit}
            onChange={(e) => { setLimit(e.target.value); setPage(1); }}
          >
            <option value="20">20</option>
            <option value="50">50</option>
            <option value="100">100</option>
            <option value="all">Hepsi</option>
          </select>
        </div>
        <div className={clsx(isSuperAdmin ? "lg:col-span-6" : "lg:col-span-9", "flex items-center gap-2")}>
          <div className="flex items-center gap-1 flex-1">
            <input 
              type="date" 
              className="w-full px-2 py-1.5 bg-slate-50 dark:bg-white/5 border-transparent rounded-lg text-[9px] font-bold outline-none"
              value={dateRange.start}
              onChange={(e) => setDateRange({...dateRange, start: e.target.value})}
            />
            <span className="text-slate-400">-</span>
            <input 
              type="date" 
              className="w-full px-2 py-1.5 bg-slate-50 dark:bg-white/5 border-transparent rounded-lg text-[9px] font-bold outline-none"
              value={dateRange.end}
              onChange={(e) => setDateRange({...dateRange, end: e.target.value})}
            />
          </div>
          {isSuperAdmin && (
            <>
              <button 
                onClick={handleDeleteRange}
                className="p-2 bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white rounded-lg transition-all group"
                title="Aralığı Sil"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <div className="w-px h-5 bg-slate-100 dark:bg-white/10 mx-1" />
              <button 
                onClick={handleClearAll}
                className="flex items-center gap-2 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[9px] font-black uppercase transition-all shadow-lg shadow-rose-600/20"
              >
                <Eraser className="w-3.5 h-3.5" /> Temizle & Yenile
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Content - Table Container (Excel Style) */}
      <div className="bg-white dark:bg-slate-900/50 rounded-[1.5rem] border border-slate-200 dark:border-white/10 shadow-sm overflow-hidden flex flex-col h-[calc(100vh-250px)]">
        {errorMsg ? (
           <div className="flex-1 flex flex-col items-center justify-center bg-rose-500/5 p-10 text-center">
              <ShieldAlert className="w-10 h-10 text-rose-500 mb-3 animate-bounce" />
              <h3 className="text-xs font-black uppercase text-rose-600 mb-1 tracking-widest italic">HATA OLUŞTU</h3>
              <p className="text-[10px] text-slate-500 max-w-sm font-medium leading-relaxed uppercase">{errorMsg}</p>
              <button 
                onClick={fetchLogs}
                className="mt-4 flex items-center gap-2 px-5 py-2 bg-rose-500 text-white rounded-xl text-[9px] font-black uppercase transition-all shadow-lg shadow-rose-500/30 hover:scale-105"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Yeniden Yükle
              </button>
           </div>
        ) : (
          <div className="overflow-auto relative flex-1 custom-scrollbar">
            <table className="w-full text-left border-collapse table-fixed">
              <thead className="sticky top-0 z-20">
                <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-300 dark:border-white/20">
                    {[
                      { id: 'company', label: 'ŞİRKET', icon: Building, show: isSuperAdmin },
                      { id: 'user', label: 'KULLANICI', icon: Users, show: true },
                      { id: 'login', label: 'GİRİŞ ZAMANI', icon: Clock, show: true },
                      { id: 'module', label: 'SON MODÜL', icon: Activity, show: true },
                      { id: 'logout', label: 'ÇIKIŞ ZAMANI', icon: XCircle, show: true },
                      { id: 'duration', label: 'SÜRE', icon: Clock, show: true },
                      { id: 'status', label: 'DURUM', icon: Zap, show: true },
                      { id: 'location', label: 'KONUM', icon: MapPin, show: isSuperAdmin },
                      { id: 'device', label: 'CİHAZ', icon: Monitor, show: isSuperAdmin },
                      { id: 'actions', label: 'İŞLEMLER', icon: Settings, align: 'right', show: isSuperAdmin }
                    ].filter(c => c.show).map(col => (
                    <th 
                      key={col.id}
                      style={{ width: colWidths[col.id] }}
                      className={clsx(
                        "px-2 py-1.5 text-[8.5px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-tighter italic relative group border-r border-slate-200 dark:border-white/10 last:border-r-0",
                        col.align === 'right' && "text-right"
                      )}
                    >
                      <div className="flex items-center gap-1">
                        <col.icon className="w-3 h-3 opacity-60" />
                        <span className="truncate">{col.label}</span>
                      </div>
                      <div 
                        onMouseDown={(e) => onMouseDown(col.id, e)}
                        className="absolute right-0 top-0 bottom-0 w-2 hover:w-3 bg-transparent hover:bg-indigo-500/30 cursor-col-resize transition-all z-10 -mr-1"
                        title="Yeniden Boyutlandır"
                      />
                      <div className="absolute right-0 top-1/4 bottom-1/4 w-[1px] bg-slate-300 dark:bg-white/10" />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                {loading ? (
                  <tr>
                    <td colSpan={10} className="px-6 py-20 text-center">
                      <RefreshCw className="w-6 h-6 text-indigo-500 animate-spin mx-auto mb-3" />
                      <p className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest">Yükleniyor...</p>
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-6 py-20 text-center">
                      <ShieldAlert className="w-6 h-6 text-slate-300 mx-auto mb-3" />
                      <p className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest">Kayıt Bulunamadı</p>
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr 
                      key={log.id} 
                      className={clsx(
                        "transition-colors group text-[9px] h-6",
                        log.isDuplicate ? "bg-amber-400/10 hover:bg-amber-400/20" : "hover:bg-slate-50 dark:hover:bg-white/5",
                        "even:bg-slate-50/30 dark:even:bg-white/[0.01]"
                      )}
                    >
                      {isSuperAdmin && (
                        <td className="px-2 py-0 truncate border-r border-slate-100 dark:border-white/5">
                          <span className="font-black text-indigo-600 dark:text-indigo-400 italic uppercase">
                            {log.tenant?.name || 'SİSTEM'}
                          </span>
                        </td>
                      )}
                      <td className="px-2 py-0 border-r border-slate-100 dark:border-white/5">
                        <div className="flex flex-col leading-[1.1]">
                          <span className="font-black text-slate-800 dark:text-white italic uppercase truncate">
                            {log.firstName} {log.lastName}
                          </span>
                          <span className="text-[7px] font-bold text-slate-400 opacity-60">@{log.username}</span>
                        </div>
                      </td>
                      <td className="px-2 py-0 border-r border-slate-100 dark:border-white/5">
                        <span className="font-bold text-slate-600 dark:text-slate-300">
                          {format(new Date(log.loginAt), "dd.MM.yyyy HH:mm", { locale: tr })}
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
                             <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                             SİSTEMDE
                           </span>
                         ) : (
                           <span className="font-bold text-slate-400">
                             {log.logoutAt ? format(new Date(log.logoutAt), "dd.MM.yyyy HH:mm", { locale: tr }) : '-'}
                           </span>
                         )}
                      </td>
                      <td className="px-2 py-0.5 border-r border-slate-100 dark:border-white/5">
                         <span className="font-black text-indigo-500 italic">
                           {log.minutesActive} dk
                         </span>
                      </td>
                      <td className="px-2 py-0.5 border-r border-slate-100 dark:border-white/5 text-center">
                         <div className={clsx(
                           "inline-flex items-center gap-1 px-1.5 py-0 rounded-full text-[8px] font-black uppercase italic",
                           log.status === "ACTIVE" ? "bg-emerald-500/10 text-emerald-500" : "bg-slate-500/10 text-slate-500"
                         )}>
                           <div className={clsx("w-1 h-1 rounded-full", log.status === "ACTIVE" ? "bg-emerald-500" : "bg-slate-500")}></div>
                           {log.status === "ACTIVE" ? "A" : "P"}
                         </div>
                      </td>
                      {isSuperAdmin && (
                        <>
                          <td className="px-2 py-0 border-r border-slate-100 dark:border-white/5">
                             <div className="flex flex-col leading-none">
                                <div className="flex items-center gap-1 text-[8.5px] font-bold text-slate-700 dark:text-slate-200 truncate" title={log.ipAddress}>
                                   <MapPin className="w-2.5 h-2.5 text-rose-400 shrink-0" /> 
                                   <span className="truncate uppercase italic font-black text-[8px]">{log.location || 'İstanbul, TR'}</span>
                                </div>
                                <div className="flex items-center gap-1 ml-4 mt-0.5">
                                   <div className="w-3 h-2 bg-gradient-to-b from-red-600 via-white to-red-600 rounded-[1px] border border-slate-200" />
                                   <span className="text-[7px] text-slate-400 font-bold">Türkiye</span>
                                </div>
                             </div>
                          </td>
                          <td className="px-2 py-0 border-r border-slate-100 dark:border-white/5">
                             <div className="flex flex-col leading-none">
                                <div className="flex items-center gap-1.5">
                                   {getDeviceIcon(log.userAgent)}
                                   <span className="text-[7.5px] font-black text-slate-700 dark:text-slate-200 truncate uppercase italic">
                                     {parseUA(log.userAgent)}
                                   </span>
                                </div>
                                <span className="text-[6.5px] opacity-40 font-bold ml-4">{log.ipAddress?.split(',')[0]}</span>
                             </div>
                          </td>
                          <td className="px-2 py-0 text-right">
                             <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-all">
                                {log.status === "ACTIVE" && (
                                  <button 
                                    onClick={() => handleSpectate(log)}
                                    className="p-1 bg-indigo-500/10 hover:bg-indigo-500 text-indigo-500 hover:text-white rounded transition-all"
                                    title="İzle"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {log.status === "ACTIVE" && log.userId !== session?.user?.id && (
                                  <button 
                                    onClick={() => handleKill(log.id)}
                                    className="flex items-center gap-1 px-2 py-0.5 bg-rose-500/10 hover:bg-rose-600 text-rose-600 hover:text-white rounded-lg transition-all border border-rose-500/20"
                                  >
                                    <XCircle className="w-3 h-3" />
                                    <span className="text-[7.5px] font-black uppercase italic">KICK</span>
                                  </button>
                                )}
                                {log.userId !== session?.user?.id && (
                                  <button 
                                    onClick={() => handleBan(log.userId)}
                                    className="p-1 bg-slate-500/10 hover:bg-slate-900 text-slate-500 hover:text-white rounded transition-all"
                                    title="BAN"
                                  >
                                    <ShieldOff className="w-3.5 h-3.5" />
                                  </button>
                                )}
                             </div>
                          </td>
                        </>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer Info */}
        <div className="px-4 py-1.5 bg-slate-100 dark:bg-slate-800 border-t border-slate-300 dark:border-white/20 flex items-center justify-between shrink-0">
           <div className="flex items-center gap-4">
              {isSuperAdmin && (
                <>
                  <div className="flex flex-col">
                    <span className="text-[8.5px] font-black text-slate-500 uppercase italic">Log Boyutu: <span className="text-indigo-500">{systemStats.logSize || "0 MB"}</span></span>
                    <span className="text-[7px] font-bold text-slate-400 uppercase">Toplam Veritabanı: {totalSizeMB}</span>
                  </div>
                  <div className="w-px h-6 bg-slate-300 dark:bg-white/10 mx-1" />
                </>
              )}
              <span className="text-[8.5px] font-black text-slate-500 uppercase italic">Kapsam: {firstTime} - {lastTime}</span>
           </div>
           {limit !== "all" && pagination.pages > 1 && (
             <div className="flex items-center gap-3">
                <button 
                  disabled={page === 1} 
                  onClick={() => setPage(page-1)} 
                  className="p-1 hover:text-indigo-500 disabled:opacity-20 transition-all"
                >
                  <ChevronLeft className="w-3.5 h-3.5"/>
                </button>
                <span className="text-[9px] font-black text-slate-600 dark:text-slate-300">{page} / {pagination.pages}</span>
                <button 
                  disabled={page === pagination.pages} 
                  onClick={() => setPage(page+1)} 
                  className="p-1 hover:text-indigo-500 disabled:opacity-20 transition-all"
                >
                  <ChevronRight className="w-3.5 h-3.5"/>
                </button>
             </div>
           )}
        </div>
      </div>

      {/* Spectate Modal */}
      {spectateTarget && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md animate-in fade-in duration-200">
           <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[2rem] shadow-2xl border border-white/10 overflow-hidden flex flex-col max-h-[70vh]">
              <div className="px-6 py-4 bg-indigo-600 text-white flex items-center justify-between">
                 <div className="flex items-center gap-3">
                    <Activity className="w-5 h-5 text-indigo-200" />
                    <div className="flex flex-col">
                       <h3 className="text-xs font-black uppercase italic leading-none">{spectateTarget.firstName} {spectateTarget.lastName}</h3>
                       <p className="text-[9px] font-bold text-indigo-200 mt-0.5 uppercase tracking-tighter italic">Spectator Mode</p>
                    </div>
                 </div>
                 <button onClick={() => setSpectateTarget(null)} className="p-1.5 hover:bg-white/10 rounded-lg transition-all">
                    <XCircle className="w-5 h-5" />
                 </button>
              </div>
              <div className="p-6 overflow-y-auto custom-scrollbar flex-1 bg-slate-50 dark:bg-black/20">
                 <div className="space-y-3">
                    {spectateData && spectateData.length > 0 ? (
                      spectateData.map((log: any, idx: number) => (
                        <div key={log.id} className="flex gap-3 items-start">
                           <div className="flex flex-col items-center shrink-0">
                              <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1" />
                              {idx !== spectateData.length - 1 && <div className="w-px h-6 bg-slate-300 dark:bg-white/10 my-1" />}
                           </div>
                           <div className="flex flex-col">
                              <span className="text-[9px] font-black text-slate-800 dark:text-white uppercase italic">{log.data}</span>
                              <span className="text-[7.5px] font-bold text-slate-400">{format(new Date(log.createdAt), "HH:mm:ss", { locale: tr })}</span>
                           </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8">
                         <Info className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                         <p className="text-[9px] font-black text-slate-400 uppercase italic">Aktivite Yok</p>
                      </div>
                    )}
                 </div>
              </div>
              <div className="px-6 py-3 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-white/10">
                 <p className="text-[8px] font-bold text-slate-400 italic uppercase">KVKK Koruma Modu Aktif</p>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
