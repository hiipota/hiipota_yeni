"use client";

import { useEffect, useState, useMemo } from "react";
import { 
  ShieldCheck, Search, Loader2, Activity, Zap, User,
  Download, RefreshCw, Calendar, ShieldAlert, FileText,
  SlidersHorizontal, CheckCircle2, ChevronRight, ChevronLeft,
  Settings, Key, AlertCircle
} from "lucide-react";
import { clsx } from "clsx";
import ModuleBanner from "@/components/ModuleBanner";

// Components
import { AuditLogListItem, getActivityLevel } from "./components/AuditLogListItem";
import { AuditLogDetail } from "./components/AuditLogDetail";

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filterText, setFilterText] = useState("");
  const [serverSearch, setServerSearch] = useState("");
  const [selectedLog, setSelectedLog] = useState<any>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedRiskFilter, setSelectedRiskFilter] = useState<string>("ALL");
  const [dateFilter, setDateFilter] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(false);
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    fetchLogs(true);
  }, [serverSearch]);

  useEffect(() => {
    let interval: any;
    if (autoRefresh) {
      interval = setInterval(() => {
        fetchLogs(false);
      }, 7000);
    }
    return () => clearInterval(interval);
  }, [autoRefresh, serverSearch]);

  const fetchLogs = async (showFullLoader = true) => {
    if (showFullLoader) setIsLoading(true);
    else setIsRefreshing(true);
    
    try {
      let url = "/api/activities?limit=200";
      if (serverSearch) {
        url += `&search=${encodeURIComponent(serverSearch)}`;
      }
      const res = await fetch(url);
      const data = await res.json();
      setLogs(data.activities || []);
    } catch (err) {
      console.error("Failed to fetch audit logs", err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setServerSearch(filterText);
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setFilterText("");
    setServerSearch("");
    setSelectedCategory("ALL");
    setSelectedRiskFilter("ALL");
    setDateFilter("");
    setCurrentPage(1);
  };

  const exportExcel = async () => {
    try {
      const XLSX = await import("xlsx");
      const exportData = processedLogs.map((l: any) => {
        const meta = typeof l.metadata === "string" ? JSON.parse(l.metadata) : (l.metadata || {});
        return {
          "Tarih": new Date(l.createdAt).toLocaleString("tr-TR"),
          "Kullanıcı": l.user ? `${l.user.firstName || ""} ${l.user.lastName || ""}`.trim() || l.user.username : 'Sistem',
          "İşlem Tipi": l.type,
          "Kategori": l.category || "GENEL",
          "İçerik": l.content || meta.action || "Detay yok",
          "IP Adresi": l.ipAddress || "0.0.0.0",
          "Şirket": l.tenant?.name || "Sistem Geneli",
          "Risk Derecesi": getActivityLevel(l) === "error" ? "Yüksek" : getActivityLevel(l) === "warning" ? "Orta" : "Düşük"
        };
      });
      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Denetim Kayıtları");
      XLSX.writeFile(wb, `Audit_Denetim_Kayitlari_${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch (e) {
      console.error(e);
      alert("Excel dışa aktarma sırasında bir hata oluştu.");
    }
  };

  // Client-side filtering based on categories, levels, local filter text, and date
  const processedLogs = useMemo(() => {
    return logs.filter((log) => {
      const level = getActivityLevel(log);
      const type = (log.type || "").toUpperCase();
      const cat = (log.category || "").toUpperCase();
      const content = (log.content || "").toLowerCase();
      const userName = (log.user?.username || "sistem").toLowerCase();
      const userFullName = `${log.user?.firstName || ""} ${log.user?.lastName || ""}`.toLowerCase();
      
      // Category filter
      if (selectedCategory !== "ALL") {
        if (selectedCategory === "AUTH" && !type.includes("LOGIN") && !type.includes("LOGOUT")) return false;
        if (selectedCategory === "EMPLOYEE" && !type.includes("EMPLOYEE") && !type.includes("USER")) return false;
        if (selectedCategory === "SECURITY" && cat !== "SECURITY" && !type.includes("DELETE") && !type.includes("CLEAR")) return false;
        if (selectedCategory === "SYSTEM" && cat !== "SYSTEM" && cat !== "SETTINGS" && !type.includes("SYSTEM")) return false;
      }

      // Risk level filter (clicked from stats cards)
      if (selectedRiskFilter !== "ALL") {
        if (selectedRiskFilter === "HIGH" && level !== "error") return false;
        if (selectedRiskFilter === "MEDIUM" && level !== "warning") return false;
        if (selectedRiskFilter === "LOW" && level !== "info") return false;
      }

      // Date filter
      if (dateFilter) {
        const logDateStr = new Date(log.createdAt).toISOString().split("T")[0];
        if (logDateStr !== dateFilter) return false;
      }

      // Local search text filter
      if (filterText && !serverSearch) {
        const query = filterText.toLowerCase();
        return content.includes(query) || 
               type.toLowerCase().includes(query) || 
               userName.includes(query) || 
               userFullName.includes(query) ||
               (log.ipAddress || "").includes(query);
      }

      return true;
    });
  }, [logs, selectedCategory, selectedRiskFilter, dateFilter, filterText, serverSearch]);

  // Paginated logs
  const paginatedLogs = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return processedLogs.slice(startIndex, startIndex + itemsPerPage);
  }, [processedLogs, currentPage]);

  const totalPages = Math.ceil(processedLogs.length / itemsPerPage);

  // Statistics calculation for dynamic display
  const statsSummary = useMemo(() => {
    const total = logs.length;
    const highRisk = logs.filter(l => getActivityLevel(l) === "error").length;
    const activeUsers = new Set(logs.map(l => l.userId).filter(Boolean)).size;
    const authActions = logs.filter(l => l.type.includes("LOGIN") || l.type.includes("LOGOUT")).length;

    return { total, highRisk, activeUsers, authActions };
  }, [logs]);

  return (
    <div className="space-y-6 pb-20">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="DENETİM KAYITLARI (AUDIT)"
          subtitle="Sistem genelindeki tüm personel değişikliklerini, kritik güvenlik aksiyonlarını ve kullanıcı girişlerini denetleyin."
          icon={<ShieldCheck className="w-6 h-6 text-indigo-500" />}
          rightContent={
            <div className="flex items-center gap-3">
              {/* Excel Export */}
              <button 
                onClick={exportExcel}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-[10px] uppercase flex items-center gap-2 transition-all shadow-md shadow-indigo-600/10"
              >
                <Download className="w-3.5 h-3.5" /> EXCEL YÜKLE
              </button>

              {/* Auto Refresh Toggle */}
              <button 
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={clsx(
                  "flex items-center gap-2 px-4 py-2.5 rounded-xl text-[10px] font-black border transition-all select-none",
                  autoRefresh 
                    ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" 
                    : "bg-slate-100 dark:bg-white/5 text-slate-400 border-transparent hover:border-slate-200"
                )}
              >
                <Zap className={clsx("w-3.5 h-3.5", autoRefresh && "animate-pulse")} />
                {autoRefresh ? "CANLI AKIŞ: AÇIK" : "CANLI AKIŞ: KAPALI"}
              </button>

              {/* Manual Refresh */}
              <button 
                onClick={() => fetchLogs(true)} 
                className="p-2.5 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-white rounded-xl transition-all border border-transparent"
                title="Yenile"
              >
                <RefreshCw className={clsx("w-4 h-4", (isLoading || isRefreshing) && "animate-spin")} />
              </button>
            </div>
          }
        />
      </div>

      {/* Interactive Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Actions Card */}
        <div 
          onClick={() => {
            setSelectedRiskFilter("ALL");
            setSelectedCategory("ALL");
            setCurrentPage(1);
          }}
          className={clsx(
            "bg-white p-6 flex flex-col justify-between border-2 transition-all duration-300 rounded-[2rem] cursor-pointer hover:shadow-lg relative overflow-hidden group",
            selectedRiskFilter === "ALL" && selectedCategory === "ALL" 
              ? "border-indigo-600 shadow-md shadow-indigo-50 animate-in fade-in" 
              : "border-slate-100 hover:border-indigo-200"
          )}
        >
          <div className="flex items-start justify-between">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-indigo-50 text-indigo-600 font-bold">
              <Activity className="w-5 h-5" />
            </div>
            <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">TÜM İŞLEMLER</span>
          </div>
          <div className="mt-6">
            <h3 className="text-3xl font-black italic tracking-tighter text-slate-900 leading-none">
              {statsSummary.total}
            </h3>
            <p className="text-[8px] font-bold text-slate-400 uppercase mt-2 italic leading-tight">Yüklenen Toplam Kayıt</p>
          </div>
        </div>

        {/* High Risk Card */}
        <div 
          onClick={() => {
            setSelectedRiskFilter("HIGH");
            setSelectedCategory("ALL");
            setCurrentPage(1);
          }}
          className={clsx(
            "bg-white p-6 flex flex-col justify-between border-2 transition-all duration-300 rounded-[2rem] cursor-pointer hover:shadow-lg relative overflow-hidden group",
            selectedRiskFilter === "HIGH" 
              ? "border-rose-600 shadow-md shadow-rose-50 animate-in fade-in" 
              : "border-slate-100 hover:border-rose-200"
          )}
        >
          <div className="flex items-start justify-between">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-rose-50 text-rose-600 font-bold">
              <ShieldAlert className="w-5 h-5 animate-pulse" />
            </div>
            <span className="text-[9px] font-black uppercase tracking-wider text-rose-500">KRİTİK / SİLME</span>
          </div>
          <div className="mt-6">
            <h3 className="text-3xl font-black italic tracking-tighter text-rose-600 leading-none">
              {statsSummary.highRisk}
            </h3>
            <p className="text-[8px] font-bold text-slate-400 uppercase mt-2 italic leading-tight">
              {statsSummary.highRisk > 0 ? "İnceleme Gerektirebilir" : "Güvenli Durumda"}
            </p>
          </div>
        </div>

        {/* Auth Actions Card */}
        <div 
          onClick={() => {
            setSelectedRiskFilter("ALL");
            setSelectedCategory("AUTH");
            setCurrentPage(1);
          }}
          className={clsx(
            "bg-white p-6 flex flex-col justify-between border-2 transition-all duration-300 rounded-[2rem] cursor-pointer hover:shadow-lg relative overflow-hidden group",
            selectedCategory === "AUTH" 
              ? "border-emerald-600 shadow-md shadow-emerald-50 animate-in fade-in" 
              : "border-slate-100 hover:border-emerald-200"
          )}
        >
          <div className="flex items-start justify-between">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-emerald-50 text-emerald-600 font-bold">
              <Key className="w-5 h-5" />
            </div>
            <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">GİRİŞ / ÇIKIŞ</span>
          </div>
          <div className="mt-6">
            <h3 className="text-3xl font-black italic tracking-tighter text-slate-900 leading-none">
              {statsSummary.authActions}
            </h3>
            <p className="text-[8px] font-bold text-slate-400 uppercase mt-2 italic leading-tight">Oturum Doğrulama Sayısı</p>
          </div>
        </div>

        {/* Unique Users Card */}
        <div 
          className="bg-white p-6 flex flex-col justify-between border border-slate-100 transition-all duration-300 rounded-[2rem] relative overflow-hidden"
        >
          <div className="flex items-start justify-between">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-blue-50 text-blue-600 font-bold">
              <User className="w-5 h-5" />
            </div>
            <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">AKTİF YÖNETİCİ</span>
          </div>
          <div className="mt-6">
            <h3 className="text-3xl font-black italic tracking-tighter text-slate-900 leading-none">
              {statsSummary.activeUsers}
            </h3>
            <p className="text-[8px] font-bold text-slate-400 uppercase mt-2 italic leading-tight">İşlem Yapan Benzersiz Kişi</p>
          </div>
        </div>
      </div>

      {/* Main Grid: Controls + Logs list on the left, details pane on the right */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-4">
          
          {/* Filters and Search Bar */}
          <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-4">
            <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row items-center gap-3">
              {/* Search text input */}
              <div className="relative flex-1 w-full">
                 <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                 <input 
                   type="text" 
                   placeholder="Kullanıcı adı, içerik veya IP ara... (Enter tuşu ile derin arama)" 
                   value={filterText} 
                   onChange={(e) => {
                     setFilterText(e.target.value);
                     setCurrentPage(1);
                   }} 
                   className="w-full pl-12 pr-6 py-3.5 bg-slate-50 border-none rounded-2xl text-xs font-black italic outline-none focus:ring-2 focus:ring-indigo-600 transition-all" 
                 />
              </div>

              <div className="flex items-center gap-2 w-full md:w-auto">
                {/* Date filter input */}
                <div className="relative flex-1 md:flex-initial">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input 
                    type="date" 
                    value={dateFilter} 
                    onChange={(e) => {
                      setDateFilter(e.target.value);
                      setCurrentPage(1);
                    }} 
                    className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border-none rounded-2xl text-xs font-black italic outline-none focus:ring-2 focus:ring-indigo-600" 
                  />
                </div>

                <button 
                  type="submit" 
                  className="px-6 py-3.5 bg-slate-900 hover:bg-black text-white rounded-2xl font-black text-[10px] uppercase italic transition-all shadow-md"
                >
                  FİLTRELE
                </button>
              </div>
            </form>

            {/* Quick Category Tabs & Reset button */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: "ALL", label: "Tüm İşlemler" },
                  { id: "AUTH", label: "Giriş/Çıkış" },
                  { id: "EMPLOYEE", label: "Personel Yönetimi" },
                  { id: "SECURITY", label: "Güvenlik & Silme" },
                  { id: "SYSTEM", label: "Sistem Olayları" }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setSelectedCategory(tab.id);
                      setSelectedRiskFilter("ALL"); // Reset risk filter to avoid strict double filtering
                      setCurrentPage(1);
                    }}
                    className={clsx(
                      "px-4 py-2 rounded-xl text-[10px] font-black uppercase italic transition-all border",
                      selectedCategory === tab.id
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-slate-50 text-slate-500 border-transparent hover:border-slate-200 hover:bg-slate-100"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {(filterText || serverSearch || selectedCategory !== "ALL" || selectedRiskFilter !== "ALL" || dateFilter) && (
                <button
                  onClick={handleClearFilters}
                  className="text-[9px] font-black text-rose-500 hover:text-rose-700 bg-rose-50 px-3 py-2 rounded-xl border border-rose-100 transition-all uppercase tracking-widest"
                >
                  Filtreleri Temizle
                </button>
              )}
            </div>
          </div>

          {/* Active Filter Indicator */}
          {(selectedRiskFilter !== "ALL" || selectedCategory !== "ALL" || dateFilter || serverSearch) && (
            <div className="flex items-center gap-3 bg-indigo-50 border border-indigo-100 p-4 rounded-3xl text-indigo-900 text-xs font-bold animate-in fade-in">
              <SlidersHorizontal className="w-4 h-4 shrink-0 text-indigo-500" />
              <div>
                Aktif Filtre: 
                {selectedRiskFilter !== "ALL" && <span className="bg-white px-2 py-0.5 rounded-lg border border-indigo-200 ml-1.5 text-[10px]">Risk: {selectedRiskFilter === "HIGH" ? "Yüksek" : "Orta/Düşük"}</span>}
                {selectedCategory !== "ALL" && <span className="bg-white px-2 py-0.5 rounded-lg border border-indigo-200 ml-1.5 text-[10px]">Kategori: {selectedCategory}</span>}
                {dateFilter && <span className="bg-white px-2 py-0.5 rounded-lg border border-indigo-200 ml-1.5 text-[10px]">Tarih: {dateFilter}</span>}
                {serverSearch && <span className="bg-white px-2 py-0.5 rounded-lg border border-indigo-200 ml-1.5 text-[10px]">Derin Arama: &quot;{serverSearch}&quot;</span>}
              </div>
            </div>
          )}

          {/* Logs List Area */}
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-[3rem] border border-slate-100 gap-4 shadow-sm">
              <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
              <p className="text-slate-400 font-black uppercase tracking-widest text-[10px]">Kayıtlar Analiz Ediliyor...</p>
            </div>
          ) : (
            <div className="space-y-3">
              {paginatedLogs.map((log) => (
                <AuditLogListItem 
                  key={log.id} 
                  log={log} 
                  isSelected={selectedLog?.id === log.id} 
                  onClick={() => setSelectedLog(log)} 
                />
              ))}

              {/* Empty state */}
              {processedLogs.length === 0 && (
                <div className="text-center py-28 bg-white rounded-[3.5rem] border-2 border-slate-100 shadow-sm">
                   <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                     <ShieldCheck className="w-9 h-9 text-slate-200" />
                   </div>
                   <h3 className="text-lg font-black text-slate-400 italic uppercase">KAYIT BULUNAMADI</h3>
                   <p className="text-slate-400 font-medium mt-1 text-sm">Aradığınız kriterlere uygun denetim kaydı bulunmuyor.</p>
                   {(filterText || serverSearch) && (
                     <button
                       onClick={handleClearFilters}
                       className="mt-6 px-6 py-2.5 bg-slate-900 hover:bg-black text-white rounded-xl font-bold text-[10px] uppercase italic transition-all"
                     >
                       Tüm Kayıtları Göster
                     </button>
                   )}
                </div>
              )}

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between p-4 bg-white rounded-[2rem] border border-slate-100 shadow-sm mt-4 select-none">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase italic text-slate-400 text-xs">
                      Toplam {processedLogs.length} kayıttan {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, processedLogs.length)} arası gösteriliyor
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      disabled={currentPage === 1} 
                      onClick={() => setCurrentPage(prev => prev - 1)} 
                      className="p-2 border border-slate-100 hover:border-slate-200 hover:bg-slate-50 disabled:opacity-30 rounded-xl transition-all"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-[10px] font-black italic bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                      {currentPage} / {totalPages}
                    </span>
                    <button 
                      disabled={currentPage === totalPages} 
                      onClick={() => setCurrentPage(prev => prev + 1)} 
                      className="p-2 border border-slate-100 hover:border-slate-200 hover:bg-slate-50 disabled:opacity-30 rounded-xl transition-all"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Details Panel */}
        <div className="xl:col-span-1">
          <AuditLogDetail log={selectedLog} />
        </div>
      </div>
    </div>
  );
}
