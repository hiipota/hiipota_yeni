"use client";

import { useEffect, useState } from "react";
import { 
  Building2, Users, Calendar, ShieldCheck, ShieldAlert, Search, RefreshCcw, 
  LayoutGrid, Table as TableIcon, Upload, Trash2, History, RotateCcw, 
  FileArchive, AlertTriangle, Clock, Server, CheckCircle2, ShieldX
} from "lucide-react";
import BulkImportTenantModal from "./BulkImportTenantModal";
import { clsx } from "clsx";
import Image from "next/image";
import { toast } from "react-hot-toast";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";

interface Tenant {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  isActive: boolean;
  licenseEnd: string | null;
  maxEmployees: number;
  employeeCount: number;
  activeCount: number;
}

interface Backup {
  id: string;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  backupPath: string;
  size: number;
  deletedAt: string;
  expiresAt: string;
  isPurged: boolean;
  purgedAt: string | null;
  remainingDays: number;
  isExpired: boolean;
}

export default function TenantsAdminPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [showBulkModal, setShowBulkModal] = useState(false);

  const [backups, setBackups] = useState<Backup[]>([]);
  const [backupsLoading, setBackupsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"list" | "backups">("list");
  const [deletingTenant, setDeletingTenant] = useState<Tenant | null>(null);
  const [deleteConfirmName, setDeleteConfirmName] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchTenants = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/tenants");
      if (res.ok) {
        const data = await res.json();
        if (data.tenants) {
          setTenants(data.tenants);
        }
      } else {
        toast.error("Şirketler yüklenirken bir hata oluştu");
      }
    } catch (error) {
      toast.error("Şirketler yüklenirken bir hata oluştu");
    } finally {
      setLoading(false);
    }
  };

  const fetchBackups = async () => {
    try {
      setBackupsLoading(true);
      const res = await fetch("/api/admin/tenants/backup");
      if (res.ok) {
        const data = await res.json();
        if (data.backups) {
          setBackups(data.backups);
        }
      } else {
        toast.error("Yedekler yüklenirken bir hata oluştu");
      }
    } catch (error) {
      toast.error("Yedekler yüklenirken bir hata oluştu");
    } finally {
      setBackupsLoading(false);
    }
  };

  useEffect(() => {
    fetchTenants();
  }, []);

  const toggleStatus = async (id: string, currentStatus: boolean) => {
    try {
      const res = await fetch("/api/admin/tenants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isActive: !currentStatus }),
      });

      if (res.ok) {
        setTenants(prev => prev.map(t => t.id === id ? { ...t, isActive: !currentStatus } : t));
        toast.success(`Şirket ${!currentStatus ? "aktif" : "pasif"} duruma getirildi`);
      } else {
        toast.error("Durum güncellenemedi");
      }
    } catch (error) {
      toast.error("Bir hata oluştu");
    }
  };

  const handleDeleteTenant = async () => {
    if (!deletingTenant) return;
    if (deleteConfirmName.trim() !== deletingTenant.name.trim()) {
      toast.error("Şirket adı birebir eşleşmelidir!");
      return;
    }

    const actionKey = `delete-${deletingTenant.id}`;
    try {
      setActionLoading(actionKey);
      const res = await fetch(`/api/admin/tenants?id=${deletingTenant.id}`, {
        method: "DELETE"
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || "Şirket başarıyla yedeklendi ve silindi.");
        setDeletingTenant(null);
        setDeleteConfirmName("");
        fetchTenants();
      } else {
        toast.error(data.error || "Şirket silinemedi");
      }
    } catch (error) {
      toast.error("Silme işlemi sırasında hata oluştu");
    } finally {
      setActionLoading(null);
    }
  };

  const handleRestoreBackup = async (backupId: string) => {
    const actionKey = `restore-${backupId}`;
    try {
      setActionLoading(actionKey);
      const res = await fetch("/api/admin/tenants/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ backupId })
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || "Şirket başarıyla geri yüklendi.");
        fetchTenants();
        fetchBackups();
      } else {
        toast.error(data.error || "Geri yükleme başarısız");
      }
    } catch (error) {
      toast.error("Geri yükleme sırasında hata oluştu");
    } finally {
      setActionLoading(null);
    }
  };

  const handlePurgeBackup = async (backupId: string) => {
    const actionKey = `purge-${backupId}`;
    try {
      setActionLoading(actionKey);
      const res = await fetch(`/api/admin/tenants/backup?backupId=${backupId}`, {
        method: "DELETE"
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || "Yedek kalıcı olarak yok edildi.");
        fetchBackups();
      } else {
        toast.error(data.error || "Kalıcı silme başarısız");
      }
    } catch (error) {
      toast.error("Yok etme sırasında hata oluştu");
    } finally {
      setActionLoading(null);
    }
  };

  const filteredTenants = tenants.filter(t => 
    t.name.toLowerCase().includes(search.toLowerCase()) || 
    t.slug.toLowerCase().includes(search.toLowerCase())
  );

  const getLicenseStatus = (date: string | null) => {
    if (!date) return { label: "Süresiz", color: "text-slate-400 bg-slate-100" };
    const end = new Date(date);
    const now = new Date();
    const diffDays = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return { label: "Süresi Doldu", color: "text-rose-600 bg-rose-100" };
    if (diffDays < 30) return { label: `${diffDays} Gün Kaldı`, color: "text-amber-600 bg-amber-100" };
    return { label: "Aktif", color: "text-emerald-600 bg-emerald-100" };
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-700">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="ŞİRKET YÖNETİMİ & YASAL İMHA"
          subtitle="Sistemdeki tüm şirketlerin lisans durumunu yönetin, kritik verileri yedekleyip silin ve yasal imha süreçlerini izleyin."
          icon={<Building2 className="w-6 h-6 text-indigo-500" />}
          rightContent={
            <div className="flex items-center gap-3">
              {activeTab === "list" && (
                <button onClick={() => setShowBulkModal(true)} className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-[10px] uppercase tracking-tighter shadow-lg shadow-indigo-600/20 active:scale-95 transition-all"><Upload className="w-3.5 h-3.5" />Toplu Şirket Yükle</button>
              )}
              {activeTab === "list" && (
                <div className="relative group">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                  <input 
                    type="text" 
                    placeholder="Şirket Ara..." 
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-xl w-full md:w-48 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-bold italic text-[10px] uppercase text-white placeholder:text-white/30 backdrop-blur-md shadow-sm"
                  />
                </div>
              )}
              <button 
                onClick={activeTab === "list" ? fetchTenants : fetchBackups}
                className="p-2 bg-white/5 border border-white/10 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition-all shadow-sm group backdrop-blur-md"
                title="Yenile"
              >
                <RefreshCcw className={clsx("w-4 h-4", (loading || backupsLoading) && "animate-spin text-indigo-400")} />
              </button>
              {activeTab === "list" && (
                <div className="bg-white/5 border border-white/10 rounded-xl p-0.5 flex shadow-sm backdrop-blur-md">
                  <button 
                    onClick={() => setViewMode("table")}
                    className={clsx("p-1.5 rounded-lg transition-all", viewMode === "table" ? "bg-white text-indigo-900 shadow-lg" : "text-white/40 hover:text-white/60")}
                  >
                    <TableIcon className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={() => setViewMode("grid")}
                    className={clsx("p-1.5 rounded-lg transition-all", viewMode === "grid" ? "bg-white text-indigo-900 shadow-lg" : "text-white/40 hover:text-white/60")}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          }
        />
      </div>

      {/* Tabs Menu */}
      <div className="flex gap-2 border-b border-slate-100 pb-2">
        <button
          onClick={() => setActiveTab("list")}
          className={clsx(
            "px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2",
            activeTab === "list"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10"
              : "text-slate-500 hover:bg-slate-50"
          )}
        >
          <Building2 className="w-4 h-4" />
          Aktif Şirketler ({tenants.length})
        </button>
        <button
          onClick={() => { setActiveTab("backups"); fetchBackups(); }}
          className={clsx(
            "px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2",
            activeTab === "backups"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10"
              : "text-slate-500 hover:bg-slate-50"
          )}
        >
          <History className="w-4 h-4" />
          Yasal İmha Raporu & Yedekler ({backups.length})
        </button>
      </div>

      {activeTab === "list" ? (
        <>
          <div id="module-stats" className="-mt-2">
            <DashboardStats 
              isSuperAdmin={true}
              stats={[
                {
                  id: 'total_tenants_admin',
                  title: 'Toplam Şirket',
                  value: tenants.length,
                  subtitle: 'Sistem Geneli',
                  icon: <Building2 className="w-5 h-5" />,
                  colorClass: 'bg-indigo-600',
                  detailType: 'table'
                },
                {
                  id: 'active_tenants_admin',
                  title: 'Aktif Şirketler',
                  value: tenants.filter(t => t.isActive).length,
                  subtitle: 'Aktif Kullanılan',
                  icon: <ShieldCheck className="w-5 h-5" />,
                  colorClass: 'bg-emerald-600',
                  detailType: 'table'
                },
                {
                  id: 'inactive_tenants_admin',
                  title: 'Pasif Şirketler',
                  value: tenants.filter(t => !t.isActive).length,
                  subtitle: 'Durdurulmuş',
                  icon: <ShieldAlert className="w-5 h-5" />,
                  colorClass: 'bg-rose-600',
                  detailType: 'table'
                }
              ]}
            />
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <RefreshCcw className="w-8 h-8 text-indigo-500 animate-spin" />
              <p className="text-sm font-bold text-slate-400 uppercase italic">Şirketler Yükleniyor...</p>
            </div>
          ) : filteredTenants.length === 0 ? (
            <div className="bg-white rounded-[2.5rem] p-12 text-center border border-slate-100 shadow-sm">
              <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-slate-700 mb-1">Hiç Şirket Bulunamadı</h3>
              <p className="text-xs text-slate-400">Arama kriterlerinize uyan şirket bulunmuyor.</p>
            </div>
          ) : viewMode === "table" ? (
            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/50">
                      <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase italic">Şirket Detayı</th>
                      <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase italic">Kapasite</th>
                      <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase italic">Lisans</th>
                      <th className="px-8 py-5 text-center text-[10px] font-black text-slate-400 uppercase italic">Durum</th>
                      <th className="px-8 py-5 text-right text-[10px] font-black text-slate-400 uppercase italic">Aksiyonlar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {filteredTenants.map((tenant) => {
                      const lic = getLicenseStatus(tenant.licenseEnd);
                      const usagePercent = Math.round((tenant.activeCount / tenant.maxEmployees) * 100);
                      
                      return (
                        <tr key={tenant.id} className="hover:bg-slate-50/50 transition-colors group">
                          <td className="px-8 py-6">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center p-1.5 shadow-sm group-hover:scale-105 transition-transform">
                                {tenant.logoUrl ? (
                                  <Image src={tenant.logoUrl} alt="" width={48} height={48} className="w-full h-full object-contain" />
                                ) : (
                                  <span className="text-xl font-black text-slate-400 italic">{tenant.name.charAt(0)}</span>
                                )}
                              </div>
                              <div>
                                <p className="font-black text-slate-900 italic uppercase leading-none">{tenant.name}</p>
                                <p className="text-xs text-slate-400 font-bold mt-1.5 lowercase">@{tenant.slug}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            <div className="space-y-2 max-w-[120px]">
                              <div className="flex justify-between text-[10px] font-black italic">
                                  <span className="text-slate-500 uppercase">DOLULUK</span>
                                  <span className={clsx(usagePercent > 90 ? "text-rose-500" : "text-indigo-600")}>%{usagePercent}</span>
                              </div>
                              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                  <div 
                                    className={clsx("h-full transition-all duration-1000", usagePercent > 90 ? "bg-rose-500" : "bg-indigo-600")} 
                                    style={{ width: `${Math.min(usagePercent, 100)}%` }} 
                                  />
                              </div>
                              <p className="text-[9px] font-bold text-slate-400 uppercase italic">{tenant.activeCount} / {tenant.maxEmployees} Kişi</p>
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            <div className={clsx("inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase italic", lic.color)}>
                              <Calendar className="w-3 h-3" />
                              {lic.label}
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            <div className="flex justify-center">
                              <button 
                                onClick={() => toggleStatus(tenant.id, tenant.isActive)}
                                className={clsx(
                                  "relative inline-flex h-7 w-12 items-center rounded-full transition-all focus:outline-none ring-offset-2 focus:ring-2 focus:ring-indigo-500",
                                  tenant.isActive ? "bg-indigo-600" : "bg-slate-300"
                                )}
                              >
                                <span className={clsx(
                                  "inline-block h-5 w-5 transform rounded-full bg-white transition-all shadow-sm",
                                  tenant.isActive ? "translate-x-6" : "translate-x-1"
                                )} />
                              </button>
                            </div>
                          </td>
                          <td className="px-8 py-6 text-right">
                            <div className="flex items-center justify-end gap-3">
                              <span className={clsx(
                                "text-[9px] font-black uppercase italic px-2 py-0.5 rounded-lg border mr-2",
                                tenant.isActive ? "text-indigo-500 border-indigo-200 bg-indigo-50" : "text-slate-400 border-slate-200 bg-slate-50"
                              )}>
                                {tenant.isActive ? "AKTİF" : "PASİF"}
                              </span>
                              <button
                                onClick={() => setDeletingTenant(tenant)}
                                className="p-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl text-rose-600 transition-all shadow-sm"
                                title="Şirketi Sil ve Yedekle"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTenants.map((tenant) => {
                  const lic = getLicenseStatus(tenant.licenseEnd);
                  const usagePercent = Math.round((tenant.activeCount / tenant.maxEmployees) * 100);
                  
                  return (
                    <div key={tenant.id} className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-sm hover:shadow-xl transition-all group relative overflow-hidden">
                      <div className="absolute top-0 right-0 flex">
                        <div className={clsx(
                          "px-6 py-2 rounded-bl-[1.5rem] text-[9px] font-black italic uppercase text-white shadow-lg",
                          tenant.isActive ? "bg-indigo-600" : "bg-slate-400"
                        )}>
                            {tenant.isActive ? "AKTİF" : "PASİF"}
                        </div>
                      </div>

                      <div className="flex items-center gap-5 mb-8">
                          <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center p-2 group-hover:scale-110 transition-transform shadow-sm">
                            {tenant.logoUrl ? (
                              <Image src={tenant.logoUrl} alt="" width={64} height={64} className="w-full h-full object-contain" />
                            ) : (
                              <span className="text-2xl font-black text-slate-300 italic">{tenant.name.charAt(0)}</span>
                            )}
                          </div>
                          <div>
                            <h3 className="text-lg font-black text-slate-900 italic uppercase leading-none">{tenant.name}</h3>
                            <p className="text-xs font-bold text-slate-400 mt-2 lowercase">@{tenant.slug}</p>
                          </div>
                      </div>

                      <div className="space-y-6">
                          <div className="bg-slate-50 rounded-2xl p-4">
                            <div className="flex justify-between items-end mb-2">
                                <span className="text-[10px] font-black text-slate-400 uppercase italic">Kapasite Kullanımı</span>
                                <span className="text-sm font-black text-slate-900 italic">%{usagePercent}</span>
                            </div>
                            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden mb-2">
                                <div className={clsx("h-full", usagePercent > 90 ? "bg-rose-500" : "bg-indigo-600")} style={{ width: `${Math.min(usagePercent, 100)}%` }} />
                            </div>
                            <p className="text-[10px] font-bold text-slate-500 text-center uppercase italic">{tenant.activeCount} / {tenant.maxEmployees} Personel</p>
                          </div>

                          <div className="flex items-center justify-between gap-4">
                            <div className="flex flex-col">
                                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest italic mb-1">Lisans</span>
                                <span className={clsx("text-[11px] font-bold italic px-3 py-1 rounded-lg w-fit", lic.color)}>{lic.label}</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <button 
                                onClick={() => toggleStatus(tenant.id, tenant.isActive)}
                                className={clsx(
                                  "relative inline-flex h-8 w-14 items-center rounded-full transition-all shadow-md",
                                  tenant.isActive ? "bg-indigo-600" : "bg-slate-300"
                                )}
                              >
                                <span className={clsx(
                                  "inline-block h-6 w-6 transform rounded-full bg-white transition-all shadow-lg",
                                  tenant.isActive ? "translate-x-7" : "translate-x-1"
                                )} />
                              </button>
                              <button 
                                onClick={() => setDeletingTenant(tenant)}
                                className="p-2.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl text-rose-600 transition-all shadow-sm"
                                title="Şirketi Sil ve Yedekle"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                      </div>
                    </div>
                  );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-6">
          <div className="bg-amber-50 border border-amber-100 rounded-3xl p-6 flex flex-col md:flex-row items-start md:items-center gap-4 shadow-sm animate-in slide-in-from-top duration-500">
            <div className="p-3 bg-amber-100 rounded-2xl text-amber-700">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-black text-amber-800 uppercase italic">Yasal Saklama ve İmha Politikası</h4>
              <p className="text-xs text-amber-700/80 mt-1 leading-relaxed">
                Silinen şirket verileri yanlışlıkla silme ve yasal hak taleplerine karşı koruma amacıyla <strong>90 gün</strong> süreyle şifrelenmiş yedek dosyasında saklanır. 
                Bu sürenin sonunda yedekler sunucudan <strong>otomatik ve kalıcı olarak yok edilir</strong>. Süresi geçmiş yedeklere hiçbir şekilde erişilemez.
              </p>
            </div>
          </div>

          {backupsLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <RefreshCcw className="w-8 h-8 text-indigo-500 animate-spin" />
              <p className="text-sm font-bold text-slate-400 uppercase italic">Yasal İmha Verileri Yükleniyor...</p>
            </div>
          ) : backups.length === 0 ? (
            <div className="bg-white rounded-[2.5rem] p-12 text-center border border-slate-100 shadow-sm">
              <FileArchive className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-slate-700 mb-1">Yedek Bulunamadı</h3>
              <p className="text-xs text-slate-400">Şu anda sistemde silinmiş şirket veya yasal yedek bulunmuyor.</p>
            </div>
          ) : (
            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden animate-in fade-in duration-500">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/50">
                      <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase italic">Silinen Şirket</th>
                      <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase italic">Silinme Tarihi</th>
                      <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase italic">Kalan Süre (İmha)</th>
                      <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase italic">Veri Boyutu</th>
                      <th className="px-8 py-5 text-center text-[10px] font-black text-slate-400 uppercase italic">Durum</th>
                      <th className="px-8 py-5 text-right text-[10px] font-black text-slate-400 uppercase italic">İşlemler</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {backups.map((backup) => {
                      const isActioning = actionLoading === `restore-${backup.id}` || actionLoading === `purge-${backup.id}`;
                      
                      return (
                        <tr key={backup.id} className="hover:bg-slate-50/50 transition-colors group">
                          <td className="px-8 py-6">
                            <div className="flex items-center gap-3">
                              <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-slate-500">
                                <Building2 className="w-5 h-5" />
                              </div>
                              <div>
                                <p className="font-black text-slate-900 italic uppercase leading-none">{backup.tenantName}</p>
                                <p className="text-xs text-slate-400 font-bold mt-1.5 lowercase">@{backup.tenantSlug}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            <div className="flex flex-col">
                              <span className="text-xs font-bold text-slate-700">{new Date(backup.deletedAt).toLocaleDateString("tr-TR")}</span>
                              <span className="text-[10px] text-slate-400 font-semibold mt-1">{new Date(backup.deletedAt).toLocaleTimeString("tr-TR", {hour: '2-digit', minute:'2-digit'})}</span>
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            {backup.isPurged ? (
                              <span className="text-[10px] font-black text-slate-400 uppercase bg-slate-100 px-2.5 py-1 rounded-xl">İmha Edildi</span>
                            ) : (
                              <div className="flex items-center gap-2">
                                <Clock className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                                <span className={clsx(
                                  "text-xs font-black italic uppercase",
                                  backup.remainingDays <= 10 ? "text-rose-600" : "text-amber-600"
                                )}>
                                  {backup.remainingDays} Gün Sonra İmha
                                </span>
                              </div>
                            )}
                          </td>
                          <td className="px-8 py-6">
                            <span className="text-xs font-bold text-slate-600">{formatSize(backup.size)}</span>
                          </td>
                          <td className="px-8 py-6">
                            <div className="flex justify-center">
                              {backup.isPurged ? (
                                <div className="flex items-center gap-1.5 text-rose-600 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-100 text-[10px] font-black uppercase italic">
                                  <ShieldX className="w-3.5 h-3.5" />
                                  Ulaşılamaz (Yok Edildi)
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5 text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-100 text-[10px] font-black uppercase italic">
                                  <Server className="w-3.5 h-3.5" />
                                  Ulaşılabilir
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-8 py-6 text-right">
                            <div className="flex items-center justify-end gap-2.5">
                              {!backup.isPurged ? (
                                <>
                                  <button
                                    disabled={isActioning}
                                    onClick={() => handleRestoreBackup(backup.id)}
                                    className="flex items-center gap-1 px-4 py-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 disabled:opacity-50 rounded-xl font-bold text-[10px] uppercase tracking-tighter transition-all"
                                  >
                                    <RotateCcw className="w-3 h-3" />
                                    Yeniden Yükle
                                  </button>
                                  <button
                                    disabled={isActioning}
                                    onClick={() => handlePurgeBackup(backup.id)}
                                    className="flex items-center gap-1 px-4 py-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 disabled:opacity-50 rounded-xl font-bold text-[10px] uppercase tracking-tighter transition-all"
                                    title="Kalıcı Olarak Diskten Sil"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    Kalıcı Yok Et
                                  </button>
                                </>
                              ) : (
                                <div className="text-[10px] text-slate-400 font-bold italic uppercase flex items-center gap-1.5 bg-slate-50 border border-slate-100 rounded-xl px-4 py-2 select-none">
                                  <CheckCircle2 className="w-3 h-3 text-slate-400" />
                                  Kayıt Kapatıldı ({backup.purgedAt ? new Date(backup.purgedAt).toLocaleDateString("tr-TR") : "-"})
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Şirket Silme Onay Modalı */}
      {deletingTenant && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="p-8">
              <div className="flex items-center gap-4 mb-6">
                <div className="p-3.5 bg-rose-100 text-rose-600 rounded-2xl">
                  <AlertTriangle className="w-6 h-6 animate-bounce" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 italic uppercase">Şirket Silme ve Yedekleme</h3>
                  <p className="text-xs text-slate-400 font-semibold mt-0.5">Bu işlem çok kritik sonuçlar doğuracaktır.</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-rose-50 border border-rose-100 rounded-2xl p-4 text-rose-800 text-xs leading-relaxed font-semibold">
                  <p className="mb-2">⚠️ <strong>Önemli Uyarı:</strong></p>
                  <p>Bu şirketi sildiğinizde; şirkete ait tüm kullanıcılar, personeller, departmanlar, loglar ve tüm veriler veritabanından kalıcı olarak silinecektir.</p>
                  <p className="mt-2">Silme başlamadan önce verilerin şifreli yedeği alınacak ve 90 gün boyunca yasal imha ekranında saklanacaktır.</p>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase italic">Onaylamak için Şirket Adını Yazın</label>
                  <div className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2 text-xs font-black text-slate-700 italic select-none">
                    {deletingTenant.name}
                  </div>
                  <input
                    type="text"
                    placeholder="Şirket adını buraya yazın..."
                    value={deleteConfirmName}
                    onChange={(e) => setDeleteConfirmName(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 focus:border-rose-500 rounded-xl focus:outline-none font-bold text-xs transition-colors"
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-8">
                <button
                  onClick={() => { setDeletingTenant(null); setDeleteConfirmName(""); }}
                  className="flex-1 px-4 py-3 border border-slate-200 text-slate-500 hover:bg-slate-50 rounded-xl font-bold text-xs uppercase transition-all"
                >
                  Vazgeç
                </button>
                <button
                  disabled={deleteConfirmName.trim() !== deletingTenant.name.trim() || actionLoading === `delete-${deletingTenant.id}`}
                  onClick={handleDeleteTenant}
                  className="flex-1 px-4 py-3 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-xl font-bold text-xs uppercase transition-all shadow-lg shadow-rose-600/10"
                >
                  {actionLoading === `delete-${deletingTenant.id}` ? "Yedekleniyor ve Siliniyor..." : "Sil ve Yedek Oluştur"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showBulkModal && (
        <BulkImportTenantModal onClose={() => setShowBulkModal(false)} onSuccess={fetchTenants} />
      )}
    </div>
  );
}
