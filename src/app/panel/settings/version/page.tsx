"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { 
  Tag, 
  Settings, 
  Save, 
  Sparkles, 
  Building2, 
  History, 
  Loader2, 
  Info, 
  Lock, 
  ChevronRight, 
  Globe, 
  CalendarDays, 
  FileText,
  X,
  Download,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Calendar
} from "lucide-react";
import ModuleBanner from "@/components/ModuleBanner";
import { toast } from "sonner";
import Image from "next/image";

interface TenantVersion {
  id: string;
  name: string;
  logoUrl?: string | null;
  appVersion: string;
  versionNotes: string;
  versionHistory: Array<{
    version: string;
    notes: string;
    date: string;
  }>;
  versionUpdatedAt?: string;
}

export default function VersionSettingsPage() {
  const { data: session } = useSession();
  const role = session?.user?.role ?? "";
  const isSuperAdmin = role === "SUPER_ADMIN";

  const [isLoading, setIsLoading] = useState(true);
  const [globalVersion, setGlobalVersion] = useState("v2.4.0-Premium");
  const [globalNotes, setGlobalNotes] = useState("");
  const [tenants, setTenants] = useState<TenantVersion[]>([]);
  
  // Single tenant updates
  const [editingTenantId, setEditingTenantId] = useState<string | null>(null);
  const [tempVersion, setTempVersion] = useState("");
  const [tempNotes, setTempNotes] = useState("");
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);
  const [isSingleUpdating, setIsSingleUpdating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // History modal state
  const [selectedTenant, setSelectedTenant] = useState<TenantVersion | null>(null);

  // Sorting states
  const [sortField, setSortField] = useState<'name' | 'appVersion' | 'versionNotes' | 'versionUpdatedAt'>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Resizable columns states
  const [colWidths, setColWidths] = useState<{ [key: string]: number }>({
    company: 230,
    version: 150,
    notes: 280,
    date: 180,
    actions: 140
  });

  useEffect(() => {
    const savedWidths = localStorage.getItem("tenant-version-col-widths");
    if (savedWidths) {
      try {
        setColWidths(JSON.parse(savedWidths));
      } catch (e) {}
    }
  }, []);

  const handleResizeStart = (colKey: string, startEvent: React.MouseEvent) => {
    startEvent.preventDefault();
    const startWidth = colWidths[colKey];
    const startX = startEvent.clientX;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const newWidth = Math.max(80, startWidth + deltaX); // min 80px
      setColWidths(prev => {
        const updated = { ...prev, [colKey]: newWidth };
        localStorage.setItem("tenant-version-col-widths", JSON.stringify(updated));
        return updated;
      });
    };

    const handleMouseUp = () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  const handleSort = (field: 'name' | 'appVersion' | 'versionNotes' | 'versionUpdatedAt') => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const renderSortIcon = (field: 'name' | 'appVersion' | 'versionNotes' | 'versionUpdatedAt') => {
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3 text-slate-300 opacity-60 shrink-0" />;
    return sortDirection === 'asc' 
      ? <ArrowUp className="w-3 h-3 text-indigo-600 shrink-0" /> 
      : <ArrowDown className="w-3 h-3 text-indigo-600 shrink-0" />;
  };

  const sortedTenants = [...tenants].sort((a, b) => {
    let valA = a[sortField] || "";
    let valB = b[sortField] || "";

    if (sortField === 'appVersion') {
      valA = a.appVersion || globalVersion;
      valB = b.appVersion || globalVersion;
    }

    if (typeof valA === 'string') {
      return sortDirection === 'asc' 
        ? valA.localeCompare(valB, 'tr') 
        : valB.localeCompare(valA, 'tr');
    }

    return 0;
  });

  const fetchVersions = async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    try {
      const res = await fetch("/api/admin/tenant-versions");
      if (!res.ok) throw new Error("Veriler yüklenemedi.");
      const data = await res.json();
      setGlobalVersion(data.globalVersion);
      setTenants(data.tenants || []);
    } catch (error: any) {
      toast.error("Sürüm verileri yüklenirken hata oluştu.");
    } finally {
      if (showLoading) setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isSuperAdmin) {
      fetchVersions();
    }
  }, [isSuperAdmin]);

  // Şirket Bazında Özet Sürüm Raporu (Excel)
  const handleExportSummary = async () => {
    if (tenants.length === 0) return;
    setIsExporting(true);
    try {
      const dataToExport = tenants.map(t => ({
        "Şirket Adı": t.name,
        "Şirket ID": t.id,
        "Mevcut Sürüm": t.appVersion || `${globalVersion} (Varsayılan)`,
        "Sürüm Açıklaması / Notu": t.versionNotes || "Açıklama girilmedi",
        "Son Güncelleme": t.versionUpdatedAt ? new Date(t.versionUpdatedAt).toLocaleString("tr-TR") : "Değişiklik yok",
        "Geçmiş Güncelleme Sayısı": t.versionHistory ? t.versionHistory.length : 0
      }));

      const XLSX = await import("xlsx");
      const ws = XLSX.utils.json_to_sheet(dataToExport);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Şirket Sürümleri");
      
      // Auto-fit widths
      ws['!cols'] = [{ wch: 25 }, { wch: 15 }, { wch: 25 }, { wch: 45 }, { wch: 25 }, { wch: 25 }];

      XLSX.writeFile(wb, `Hiipota_Sirket_Surumleri_${new Date().toISOString().split("T")[0]}.xlsx`);
      toast.success("Şirket bazlı sürüm raporu başarıyla indirildi!");
    } catch (e) {
      toast.error("Rapor oluşturulurken hata oluştu.");
    } finally {
      setIsExporting(false);
    }
  };

  // Genel Sürüm Tarihçesi Raporu (Excel)
  const handleExportFullHistory = async () => {
    if (tenants.length === 0) return;
    setIsExporting(true);
    try {
      const historyRows: any[] = [];

      tenants.forEach(t => {
        // En son/aktif versiyon
        historyRows.push({
          "Şirket Adı": t.name,
          "Sürüm": t.appVersion || `${globalVersion} (Varsayılan)`,
          "Sürüm Notu / Açıklaması": t.versionNotes || "Mevcut sürüm",
          "Güncelleme Tarihi": t.versionUpdatedAt ? new Date(t.versionUpdatedAt).toLocaleString("tr-TR") : "Varsayılan",
          "Durum": "AKTİF"
        });

        // Geçmişteki versiyonlar
        if (t.versionHistory && t.versionHistory.length > 0) {
          t.versionHistory.forEach(log => {
            historyRows.push({
              "Şirket Adı": t.name,
              "Sürüm": log.version,
              "Sürüm Notu / Açıklaması": log.notes,
              "Güncelleme Tarihi": new Date(log.date).toLocaleDateString("tr-TR") + " " + new Date(log.date).toLocaleTimeString("tr-TR", {hour: '2-digit', minute:'2-digit'}),
              "Durum": "ARŞİV"
            });
          });
        }
      });

      const XLSX = await import("xlsx");
      const ws = XLSX.utils.json_to_sheet(historyRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Tüm Sürüm Tarihçesi");
      
      // Auto-fit widths
      ws['!cols'] = [{ wch: 25 }, { wch: 20 }, { wch: 55 }, { wch: 25 }, { wch: 15 }];

      XLSX.writeFile(wb, `Hiipota_Detayli_Surum_Tarihcesi_${new Date().toISOString().split("T")[0]}.xlsx`);
      toast.success("Genel sürüm tarihçesi raporu başarıyla indirildi!");
    } catch (e) {
      toast.error("Rapor oluşturulurken hata oluştu.");
    } finally {
      setIsExporting(false);
    }
  };

  // Restrict access for non-superadmins
  if (!isSuperAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-slate-400 gap-3">
        <Lock className="w-16 h-16 text-slate-200" />
        <h2 className="text-xl font-black text-slate-400 uppercase">Erişim Yetkiniz Yok</h2>
        <p className="text-sm">Sürüm ayarları sayfasına sadece Hiipota Süper Yöneticisi erişebilir.</p>
      </div>
    );
  }

  const handleBulkUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!globalVersion.trim()) {
      toast.error("Lütfen geçerli bir sürüm numarası yazın.");
      return;
    }

    setIsBulkUpdating(true);
    try {
      const res = await fetch("/api/admin/tenant-versions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "BULK",
          globalVersion,
          globalNotes
        })
      });

      if (!res.ok) throw new Error();
      toast.success("Varsayılan sürüm güncellendi ve tüm şirketlere topluca atandı!");
      
      // Dispatch version updated event locally
      window.dispatchEvent(new CustomEvent("version-updated", { detail: { version: globalVersion } }));
      
      fetchVersions(false);
      setGlobalNotes("");
    } catch (e) {
      toast.error("Toplu güncelleme başarısız oldu.");
    } finally {
      setIsBulkUpdating(false);
    }
  };

  const handleSingleUpdate = async (tenantId: string) => {
    if (!tempVersion.trim()) {
      toast.error("Lütfen geçerli bir sürüm numarası yazın.");
      return;
    }

    setIsSingleUpdating(true);
    try {
      const res = await fetch("/api/admin/tenant-versions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SINGLE",
          tenantId,
          tenantVersion: tempVersion,
          tenantNotes: tempNotes
        })
      });

      if (!res.ok) throw new Error();
      toast.success("Şirkete özel sürüm başarıyla tanımlandı!");
      
      setEditingTenantId(null);
      fetchVersions(false);
    } catch (e) {
      toast.error("Sürüm güncellenemedi.");
    } finally {
      setIsSingleUpdating(false);
    }
  };

  return (
    <div className="space-y-8 pb-20">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="SÜRÜM & VERSİYON AYARLARI"
          subtitle="Tüm SaaS platformunun genel sürümünü belirleyin veya şirketlere özel sürümler ile sürüm notları (changelog) atayın."
          icon={<Tag className="w-6 h-6 text-indigo-500" />}
          rightContent={
            <div className="flex items-center gap-2">
              <button 
                onClick={handleExportSummary}
                disabled={isExporting || tenants.length === 0}
                className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-700 transition-all shadow-lg shadow-slate-900/10 disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" /> Şirket Raporu
              </button>
              <button 
                onClick={handleExportFullHistory}
                disabled={isExporting || tenants.length === 0}
                className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/25 disabled:opacity-50"
              >
                <History className="w-3.5 h-3.5" /> Genel Tarihçe Raporu
              </button>
            </div>
          }
        />
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-32 gap-4">
          <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
          <p className="text-sm text-slate-500 font-bold uppercase tracking-widest">Sürüm Yapılandırması Yükleniyor...</p>
        </div>
      ) : (
        <div className="space-y-6">
          
          {/* Üst Satır: Global/Varsayılan Ayarlar Formu (Yatay Tasarım) */}
          <div className="bg-slate-900 text-white rounded-[2.5rem] p-6 shadow-xl relative overflow-hidden group">
            <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl group-hover:scale-110 transition-all duration-700" />
            
            <form onSubmit={handleBulkUpdate} className="relative z-10 grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
              {/* Başlık ve İkon */}
              <div className="xl:col-span-4 flex items-center gap-4">
                <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-sm border border-white/5 shrink-0">
                  <Globe className="w-6 h-6 text-indigo-400" />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase italic tracking-wider leading-none">Varsayılan Sistem Sürümü</h3>
                  <p className="text-[10px] text-slate-400 font-medium mt-1.5">Yeni ve overridesız şirketlere atanacak varsayılan sürüm</p>
                </div>
              </div>

              {/* Sürüm Etiketi / No */}
              <div className="xl:col-span-2 space-y-1">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Sürüm Etiketi / No</label>
                <input 
                  type="text" 
                  placeholder="Örn: v2.4.0-Premium" 
                  value={globalVersion}
                  onChange={(e) => setGlobalVersion(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 transition-all"
                  required
                />
              </div>

              {/* Genel Sürüm Notları */}
              <div className="xl:col-span-4 space-y-1">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Genel Sürüm Notları (Changelog)</label>
                <textarea 
                  placeholder="Bu sürümle birlikte yapılan iyileştirmeleri ve değişiklikleri buraya not edin..."
                  value={globalNotes}
                  onChange={(e) => setGlobalNotes(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 min-h-[38px] max-h-[38px] resize-none transition-all"
                />
              </div>

              {/* TÜMÜNE UYGULA Butonu */}
              <div className="xl:col-span-2 space-y-1">
                <div className="invisible hidden xl:block text-[9px] font-black uppercase tracking-widest select-none">&nbsp;</div>
                <button 
                  type="submit"
                  disabled={isBulkUpdating}
                  className="w-full py-2.5 bg-indigo-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-indigo-500 active:scale-95 transition-all shadow-xl shadow-indigo-600/20 flex items-center justify-center gap-2"
                >
                  {isBulkUpdating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  TÜMÜNE UYGULA
                </button>
              </div>
            </form>
          </div>

          {/* Alt Satır: Şirket Bazlı Yönetim Tablosu (Tam Genişlik) */}
          <div className="space-y-6">
            <div className="bg-white border border-slate-100 rounded-[2.5rem] shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                    <Building2 className="w-5 h-5 text-indigo-500" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-800 uppercase italic">Şirket Bazlı Özelleştirme</h3>
                    <p className="text-xs text-slate-500 font-medium">Her şirket için çalışan sürümü bireysel olarak tanımlayın ve değiştirin.</p>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto w-full select-none">
                <table className="w-full text-left border-collapse table-fixed" style={{ tableLayout: "fixed" }}>
                  <thead>
                    <tr className="bg-slate-50/50 border-b border-slate-100">
                      {/* Şirket */}
                      <th 
                        style={{ width: colWidths.company }} 
                        className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400 relative group/th border-r border-slate-100/50"
                      >
                        <div 
                          className="flex items-center gap-1.5 cursor-pointer hover:text-indigo-600 transition-colors" 
                          onClick={() => handleSort('name')}
                        >
                          Şirket {renderSortIcon('name')}
                        </div>
                        <div 
                          onMouseDown={(e) => handleResizeStart('company', e)}
                          className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-indigo-500/50 active:bg-indigo-600 transition-colors z-20"
                        />
                      </th>

                      {/* Aktif Çalışan Sürüm */}
                      <th 
                        style={{ width: colWidths.version }} 
                        className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400 relative group/th border-r border-slate-100/50"
                      >
                        <div 
                          className="flex items-center gap-1.5 cursor-pointer hover:text-indigo-600 transition-colors" 
                          onClick={() => handleSort('appVersion')}
                        >
                          Aktif Çalışan Sürüm {renderSortIcon('appVersion')}
                        </div>
                        <div 
                          onMouseDown={(e) => handleResizeStart('version', e)}
                          className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-indigo-500/50 active:bg-indigo-600 transition-colors z-20"
                        />
                      </th>

                      {/* Sürüm Açıklaması */}
                      <th 
                        style={{ width: colWidths.notes }} 
                        className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400 relative group/th border-r border-slate-100/50"
                      >
                        <div 
                          className="flex items-center gap-1.5 cursor-pointer hover:text-indigo-600 transition-colors" 
                          onClick={() => handleSort('versionNotes')}
                        >
                          Sürüm Açıklaması {renderSortIcon('versionNotes')}
                        </div>
                        <div 
                          onMouseDown={(e) => handleResizeStart('notes', e)}
                          className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-indigo-500/50 active:bg-indigo-600 transition-colors z-20"
                        />
                      </th>

                      {/* Son Değişiklik Tarihi */}
                      <th 
                        style={{ width: colWidths.date }} 
                        className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400 relative group/th border-r border-slate-100/50"
                      >
                        <div 
                          className="flex items-center gap-1.5 cursor-pointer hover:text-indigo-600 transition-colors" 
                          onClick={() => handleSort('versionUpdatedAt')}
                        >
                          Son Değişiklik Tarihi {renderSortIcon('versionUpdatedAt')}
                        </div>
                        <div 
                          onMouseDown={(e) => handleResizeStart('date', e)}
                          className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-indigo-500/50 active:bg-indigo-600 transition-colors z-20"
                        />
                      </th>

                      {/* İşlemler */}
                      <th 
                        style={{ width: colWidths.actions }} 
                        className="px-4 py-3 text-right text-[10px] font-black uppercase tracking-widest text-slate-400 relative"
                      >
                        <span>İşlemler</span>
                        <div 
                          onMouseDown={(e) => handleResizeStart('actions', e)}
                          className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-indigo-500/50 active:bg-indigo-600 transition-colors z-20"
                        />
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {sortedTenants.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-20 text-center text-slate-400">
                          Sistemde tanımlı bir şirket bulunamadı.
                        </td>
                      </tr>
                    ) : (
                      sortedTenants.map((t) => {
                        const isEditing = editingTenantId === t.id;
                        return (
                          <tr key={t.id} className="group hover:bg-slate-50/20 transition-colors border-b border-slate-50/50">
                            {/* Şirket */}
                            <td className="px-4 py-2 overflow-hidden" style={{ width: colWidths.company }}>
                              <div className="flex items-center gap-2.5 min-w-0">
                                {t.logoUrl ? (
                                  <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-100 relative shrink-0 border border-slate-200/50">
                                    <Image src={t.logoUrl} alt="" fill className="object-contain p-1" />
                                  </div>
                                ) : (
                                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-white font-black uppercase italic text-xs shrink-0 shadow-sm">
                                    {t.name.charAt(0)}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="text-xs font-black text-slate-900 uppercase italic leading-none truncate" title={t.name}>{t.name}</div>
                                  <span className="text-[8px] text-slate-400 font-bold uppercase tracking-wider mt-0.5 block truncate">ID: {t.id}</span>
                                </div>
                              </div>
                            </td>

                            {/* Aktif Çalışan Sürüm */}
                            <td className="px-4 py-2 overflow-hidden" style={{ width: colWidths.version }}>
                              {isEditing ? (
                                <input 
                                  type="text"
                                  value={tempVersion}
                                  onChange={(e) => setTempVersion(e.target.value)}
                                  placeholder="Örn: v2.5.0"
                                  className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500/20"
                                />
                              ) : (
                                <span className={`inline-block px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider leading-none ${
                                  t.appVersion 
                                    ? "bg-emerald-50 text-emerald-600 border border-emerald-100" 
                                    : "bg-slate-50 text-slate-400 border border-slate-100 italic"
                                }`}>
                                  {t.appVersion || "Varsayılan Sürüm"}
                                </span>
                              )}
                            </td>

                            {/* Sürüm Açıklaması */}
                            <td className="px-4 py-2 overflow-hidden" style={{ width: colWidths.notes }}>
                              {isEditing ? (
                                <textarea 
                                  value={tempNotes}
                                  onChange={(e) => setTempNotes(e.target.value)}
                                  placeholder="Sürüm notu..."
                                  className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500/20 min-h-[36px]"
                                />
                              ) : (
                                <p className="text-xs text-slate-600 font-medium truncate" title={t.versionNotes}>
                                  {t.versionNotes || <span className="text-slate-400 italic">Açıklama yok</span>}
                                </p>
                              )}
                            </td>

                            {/* Son Değişiklik Tarihi */}
                            <td className="px-4 py-2 overflow-hidden" style={{ width: colWidths.date }}>
                              {t.versionUpdatedAt ? (
                                <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <span className="truncate">
                                    {new Date(t.versionUpdatedAt).toLocaleDateString("tr-TR")} {new Date(t.versionUpdatedAt).toLocaleTimeString("tr-TR", {hour: '2-digit', minute:'2-digit'})}
                                  </span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5 text-xs text-slate-400 italic">
                                  <Calendar className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                                  <span>Değişiklik yok</span>
                                </div>
                              )}
                            </td>

                            {/* İşlemler */}
                            <td className="px-4 py-2 text-right overflow-hidden" style={{ width: colWidths.actions }}>
                              <div className="flex items-center justify-end gap-1.5">
                                {isEditing ? (
                                  <>
                                    <button 
                                      onClick={() => setEditingTenantId(null)}
                                      className="px-2.5 py-1 border border-slate-200 text-slate-500 rounded-lg text-[10px] font-bold hover:bg-slate-50 transition-all uppercase tracking-wider"
                                    >
                                      Vazgeç
                                    </button>
                                    <button 
                                      onClick={() => handleSingleUpdate(t.id)}
                                      disabled={isSingleUpdating}
                                      className="flex items-center gap-1 px-2.5 py-1 bg-indigo-600 text-white rounded-lg text-[10px] font-black hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/10 uppercase tracking-widest"
                                    >
                                      {isSingleUpdating ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <Save className="w-3 h-3" />
                                      )}
                                      KAYDET
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button 
                                      onClick={() => setSelectedTenant(t)}
                                      title="Sürüm Notu Geçmişi (Changelog)"
                                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                    >
                                      <History className="w-3.5 h-3.5" />
                                    </button>
                                    <button 
                                      onClick={() => {
                                        setEditingTenantId(t.id);
                                        setTempVersion(t.appVersion || globalVersion);
                                        setTempNotes(t.versionNotes || "");
                                      }}
                                      className="flex items-center gap-0.5 px-2.5 py-1 bg-slate-50 text-slate-600 rounded-lg text-[10px] font-bold hover:bg-indigo-50 hover:text-indigo-600 transition-all border border-slate-100"
                                    >
                                      Özelleştir <ChevronRight className="w-3 h-3" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tarihçe / Geçmiş Sürüm Notları Modalı */}
      {selectedTenant && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] w-full max-w-xl shadow-2xl overflow-hidden animate-in zoom-in duration-300">
            <div className="p-8 border-b border-slate-50 relative bg-slate-50/50">
              <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center shadow-sm mb-4">
                <History className="w-7 h-7 text-indigo-500" />
              </div>
              <h3 className="text-xl font-black text-slate-950 uppercase italic leading-none">{selectedTenant.name}</h3>
              <p className="text-xs text-slate-500 font-medium mt-1.5 uppercase tracking-wider">Geçmiş Sürümler ve Güncelleme Kayıtları</p>
              <button 
                onClick={() => setSelectedTenant(null)}
                className="absolute top-8 right-8 p-2 hover:bg-white rounded-full text-slate-400 transition-colors shadow-sm"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-8 max-h-[50vh] overflow-y-auto space-y-6">
              {selectedTenant.versionHistory && selectedTenant.versionHistory.length > 0 ? (
                <div className="relative pl-6 border-l-2 border-indigo-100 space-y-6">
                  {selectedTenant.versionHistory.map((log, i) => (
                    <div key={i} className="relative">
                      {/* Timeline Dot */}
                      <div className="absolute -left-[31px] top-1.5 w-4 h-4 rounded-full bg-indigo-500 border-4 border-white shadow-sm" />
                      
                      <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100/50 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="px-2.5 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-[10px] font-black uppercase tracking-wider">{log.version}</span>
                          <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                            <CalendarDays className="w-3.5 h-3.5" />
                            {new Date(log.date).toLocaleDateString("tr-TR")}
                          </div>
                        </div>
                        <p className="text-xs text-slate-600 font-medium leading-relaxed mt-2 whitespace-pre-line">{log.notes}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-3">
                  <FileText className="w-12 h-12 text-slate-200" />
                  <p className="text-xs font-bold uppercase tracking-wider">Kayıtlı Sürüm Geçmişi Yok</p>
                  <p className="text-[11px] text-slate-400 text-center px-10">Şirket ilk sürüm güncellemesini aldıktan sonra sürüm geçmişi burada listelenecektir.</p>
                </div>
              )}
            </div>

            <div className="p-8 bg-slate-50/50 flex">
              <button 
                onClick={() => setSelectedTenant(null)}
                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-indigo-600/10 hover:bg-indigo-700 transition-all"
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
