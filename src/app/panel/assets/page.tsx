"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { 
  Briefcase, Plus, Box, CheckCircle2, AlertCircle, 
  Download, Mail, Eye, Edit2, Loader2, Search,
  Smartphone, Monitor, Laptop, Printer, Car, Watch,
  MoreVertical, X, Filter, Save, Trash2, Globe, Wrench
} from "lucide-react";
import { clsx } from "clsx";
import TenantSelector from "@/components/TenantSelector";
import { isAllTenantsFilter } from "@/lib/tenant-filter";
import { AddAssetModal } from "./components/AddAssetModal";
import { AssignAssetModal } from "./components/AssignAssetModal";
import { EditAssetModal } from "./components/EditAssetModal";
import { PersonAssetsModal } from "./components/PersonAssetsModal";
import { AssetSettingsModal } from "./components/AssetSettingsModal";
import { AssetServiceLogsModal } from "./components/AssetServiceLogsModal";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";
import DynamicTable from "@/components/DynamicTable";
import { toast } from "sonner";

export default function AssetsPage() {
  const { data: session } = useSession();
  const role = session?.user?.role;
  const isSuperAdmin = role === "SUPER_ADMIN";
  const isCompanyAdmin = role === "COMPANY_ADMIN";
  const isAdmin = role === "SUPER_ADMIN" || role === "COMPANY_ADMIN";
  
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState<any>(null);
  const [showEditModal, setShowEditModal] = useState<any>(null);
  const [showPersonAssetsModal, setShowPersonAssetsModal] = useState<any>(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showServiceLogsModal, setShowServiceLogsModal] = useState<any>(null);

  const [statsData, setStatsData] = useState<any>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch(`/api/assets/stats?tenantId=${selectedTenantId || ""}`);
        if (res.ok) {
          const data = await res.json();
          setStatsData(data);
        }
      } catch (e) {
        console.error("Error fetching stats:", e);
      }
    };
    fetchStats();
  }, [selectedTenantId, refreshKey]);

  const handleExportExcel = () => {
    // Trigger internal export of DynamicTable
    window.dispatchEvent(new CustomEvent("export_assets_master"));
  };

  const handleEmailData = async () => {
    try {
      const res = await fetch("/api/assets/export-email", { method: "POST" });
      if (res.ok) toast.success("Zimmet listesi email adresinize gönderildi.");
      else toast.error("Email gönderilirken bir hata oluştu.");
    } catch (e) {
      toast.error("İşlem başarısız.");
    }
  };

  const handleDownloadPDF = async (row: any) => {
    if (!row.employee) {
      toast.error("Zimmetli personel olmayan cihazlar için form üretilemez.");
      return;
    }
    const { generateAssetDeliveryForm } = await import("@/lib/pdf");
    const doc = await generateAssetDeliveryForm(row, row.employee, row.tenant);
    doc.save(`Zimmet_Teslim_Formu_${row.serialNumber}.pdf`);
  };

  const initialColumns = useMemo(() => [
    { key: "tenant.name", label: "ŞİRKET", width: "120px", visible: isSuperAdmin },
    { key: "category", label: "KATEGORİ", width: "100px", visible: true },
    { 
      key: "name", 
      label: "VARLIK ADI", 
      width: "250px", 
      visible: true,
      render: (val: string, row: any) => {
        let imageUrl = null;
        try {
          const imgs = JSON.parse(row.images || "[]");
          if (imgs.length > 0) imageUrl = imgs[0];
        } catch(e) {}

        return (
          <div className="flex items-center gap-3">
            {imageUrl ? (
              <div className="w-10 h-8 rounded-lg overflow-hidden border border-slate-100 dark:border-white/5 bg-slate-50 shrink-0">
                <img src={imageUrl} className="w-full h-full object-cover" alt="" />
              </div>
            ) : (
              <div className="w-10 h-8 rounded-lg bg-slate-100 dark:bg-white/5 flex items-center justify-center shrink-0">
                <Box className="w-4 h-4 text-slate-300" />
              </div>
            )}
            <div className="flex flex-col">
              <span className="font-black text-slate-800 dark:text-white truncate leading-tight">{val}</span>
              {(row.brand || row.model) && (
                <span className="text-[9px] font-black text-indigo-500 uppercase tracking-tighter opacity-70 italic">
                  {row.brand} {row.model}
                </span>
              )}
            </div>
          </div>
        );
      }
    },
    { key: "serialNumber", label: "SERİ NO", width: "120px", visible: true, render: (val: string) => <span className="font-mono text-[9px] opacity-70">{val || "â€”"}</span> },
    {
      key: "status",
      label: "DURUM",
      width: "120px",
      visible: true,
      render: (val: string) => {
        const config: any = {
          AVAILABLE: { label: "IT ENVANTERİ", bg: "bg-emerald-50 text-emerald-600 border-emerald-100", icon: CheckCircle2 },
          ASSIGNED: { label: "ZİMMETLİ", bg: "bg-indigo-50 text-indigo-600 border-indigo-100", icon: Briefcase },
          PERT: { label: "PERT / HURDA", bg: "bg-rose-50 text-rose-600 border-rose-100", icon: AlertCircle },
          UNDER_REPAIR: { label: "TAMİRDE", bg: "bg-amber-50 text-amber-600 border-amber-100", icon: Wrench },
        };
        const c = config[val] || config.AVAILABLE;
        return (
          <div className={clsx("inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border text-[8px] font-black italic", c.bg)}>
            {c.icon && <c.icon className="w-3 h-3" />} {c.label}
          </div>
        );
      }
    },
    {
      key: "employee",
      label: "ZİMMETLİ PERSONEL",
      width: "180px",
      visible: true,
      render: (val: any, row: any) => {
        if (!val) {
          if (row.status === "PERT") return <span className="text-rose-400 italic">PERT / HURDA</span>;
          return <span className="text-slate-400 italic font-medium">IT ENVANTERİ</span>;
        }
        const fallbackUrl = `https://api.dicebear.com/7.x/initials/svg?seed=${val.firstName}%20${val.lastName}&backgroundColor=6366f1&fontSize=40`;
        return (
          <div className="flex items-center gap-2">
             <div className="w-6 h-6 rounded-lg overflow-hidden border border-white shadow-sm shrink-0">
              <img src={val.photoUrl || fallbackUrl} className="w-full h-full object-cover" alt="" />
            </div>
            <span className="font-black text-slate-800 dark:text-white truncate">{val.firstName} {val.lastName}</span>
          </div>
        );
      }
    },
    {
      key: "warrantyExpiry",
      label: "GARANTİ / BAKIM",
      width: "140px",
      visible: true,
      render: (_: any, row: any) => {
        const isExpired = row.warrantyExpiry && new Date(row.warrantyExpiry) < new Date();
        return (
          <div className="flex flex-col gap-0.5">
            {row.warrantyExpiry && (
               <div className={`flex items-center gap-1 text-[8px] font-black uppercase italic ${isExpired ? 'text-rose-500' : 'text-slate-500'}`}>
                 <Box className="w-2.5 h-2.5" /> Gar: {new Date(row.warrantyExpiry).toLocaleDateString('tr-TR')}
               </div>
            )}
            {row.nextMaintenance && (
               <div className="flex items-center gap-1 text-[8px] font-black uppercase italic text-indigo-500">
                 <Wrench className="w-2.5 h-2.5" /> Bak: {new Date(row.nextMaintenance).toLocaleDateString('tr-TR')}
               </div>
            )}
            {!row.warrantyExpiry && !row.nextMaintenance && <span className="text-slate-300">â€”</span>}
          </div>
        );
      }
    },
    { key: "costCenter", label: "MALİYET M.", width: "100px", visible: true, render: (val: string) => <span className="text-[10px] font-black opacity-60 uppercase">{val || "â€”"}</span> },
    { key: "condition", label: "KONDİSYON", width: "150px", visible: true, render: (val: string) => <span className="truncate block opacity-60 normal-case">{val}</span> },
    { key: "purchasePrice", label: "ALIŞ FİYATI", width: "120px", visible: false, render: (val: any) => val ? `${new Intl.NumberFormat("tr-TR").format(val)} â‚º` : "â€”" },
    { key: "createdAt", label: "KAYIT TARİHİ", width: "120px", visible: false, render: (val: any) => val ? new Date(val).toLocaleDateString('tr-TR') : "â€”" },
    { key: "id", label: "VARLIK ID", width: "100px", visible: false }
  ], [isSuperAdmin]);

  const tableExtraParams = useMemo(() => ({ 
    tenantId: selectedTenantId || "" 
  }), [selectedTenantId]);

  return (
    <div className="space-y-6">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title={isAdmin ? "KAYITLI ZİMMETLER" : "ZİMMETİMDEKİ CİHAZLAR"}
          subtitle={isAdmin ? "Şirket envanterini ve personel atamalarını kontrol panelinden yönetin." : "Size zimmetlenmiş varlıkların detayları ve tarihçesi."}
          icon={<Briefcase className="w-6 h-6 text-indigo-500" />}
          onSearch={(q) => setSearch(q)}
          searchPlaceholder="Cihaz, seri no veya açıklama ara..."
          rightContent={
                          isAdmin && (
                <div className="flex items-center gap-3">
                  {/* Super Admin selector inside banner box as requested */}
                  {isSuperAdmin && (
                    <div className="relative group">
                      <div className="absolute inset-0 bg-white/5 rounded-2xl blur group-hover:blur-md transition-all"></div>
                      <TenantSelector selectedTenantId={selectedTenantId} onSelect={setSelectedTenantId} />
                    </div>
                  )}

                  {(isCompanyAdmin || (isSuperAdmin && !isAllTenantsFilter(selectedTenantId))) && (
                    <div className="flex flex-col items-center justify-center -mt-1">
                      <Link 
                        href="/panel/settings/module-managers"
                        className="px-5 py-3 bg-white/10 hover:bg-white/20 text-white rounded-2xl font-black text-[10px] uppercase italic transition-all border border-white/20 shadow-sm flex items-center gap-2 group active:scale-95"
                      >
                        <Wrench className="w-4 h-4 group-hover:rotate-45 transition-transform" />
                        Modül Yetkilisi Ata
                      </Link>
                      {statsData?.moduleManagerName && (
                        <span className="text-[9px] font-bold text-white/80 mt-1 uppercase tracking-wider">
                          Yetkili: {statsData.moduleManagerName}
                        </span>
                      )}
                    </div>
                  )}

                  <button 
                    onClick={() => setShowSettingsModal(true)}
                    className="w-12 h-12 bg-white/10 hover:bg-white/20 border border-white/20 rounded-2xl flex items-center justify-center transition-all group active:scale-95"
                    title="Modül Ayarları"
                  >
                    <Filter className="w-5 h-5 text-white group-hover:rotate-180 transition-transform duration-500" />
                  </button>
                  <button 
                    onClick={() => setShowAddModal(true)}
                    className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-[10px] uppercase italic transition-all shadow-xl shadow-indigo-600/20 active:scale-95 flex items-center gap-2 group relative z-10"
                  >
                    <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
                    Zimmet Ekle
                  </button>
                  
                  <Link 
                    href="/panel/reports"
                    className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase italic transition-all shadow-xl shadow-emerald-500/20 active:scale-95 flex items-center gap-2 group relative z-10"
                  >
                    <Box className="w-4 h-4 group-hover:-translate-y-1 transition-transform" />
                    Envanter Raporu
                  </Link>
                </div>
              )
          }
        />
      </div>

      {isAdmin && (
        <div id="module-stats" className="-mt-12">
          <DashboardStats 
            isSuperAdmin={isSuperAdmin}
            stats={[
              { id: 'total_assets', title: 'Toplam Varlık', value: statsData?.summary?.totalCount ?? 0, subtitle: 'Kayıtlı Cihaz', icon: <Box className="w-5 h-5" />, colorClass: 'bg-slate-800', detailType: 'custom', apiEndpoint: `/api/assets?tenantId=${selectedTenantId || ''}`, detailPageUrl: '/panel/assets' },
              { id: 'available_assets', title: 'IT Envanteri', value: statsData?.summary?.statusCounts?.AVAILABLE ?? 0, subtitle: 'Boşta / Stokta', icon: <CheckCircle2 className="w-5 h-5" />, colorClass: 'bg-emerald-600', detailType: 'custom', apiEndpoint: `/api/assets?tenantId=${selectedTenantId || ''}&status=AVAILABLE`, detailPageUrl: '/panel/assets' },
              { id: 'assigned_assets', title: 'Zimmetli', value: statsData?.summary?.statusCounts?.ASSIGNED ?? 0, subtitle: 'Personel Kullanımında', icon: <Briefcase className="w-5 h-5" />, colorClass: 'bg-indigo-600', detailType: 'custom', apiEndpoint: `/api/assets?tenantId=${selectedTenantId || ''}&status=ASSIGNED`, detailPageUrl: '/panel/assets' },
              { id: 'pert_assets', title: 'Pert / Hurda', value: statsData?.summary?.statusCounts?.PERT ?? 0, subtitle: 'Kullanım Dışı', icon: <Trash2 className="w-5 h-5" />, colorClass: 'bg-rose-500', detailType: 'custom', apiEndpoint: `/api/assets?tenantId=${selectedTenantId || ''}&status=PERT`, detailPageUrl: '/panel/assets' }
            ]}
          />
        </div>
      )}

      {/* Action Toolbar */}
      <div className="flex items-center justify-between bg-white dark:bg-slate-900/50 p-4 rounded-[2.5rem] border border-slate-100 dark:border-white/5 shadow-sm">
        <div className="flex items-center gap-4">
           <p className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest px-2">Zimmet Dökümü ve İşlemler</p>
        </div>
        <div className="flex items-center gap-2">
           <button 
             onClick={handleExportExcel}
             className="px-6 py-2.5 bg-emerald-500 text-white rounded-xl text-[10px] font-black uppercase italic hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20 flex items-center gap-2"
           >
             <Download className="w-4 h-4" /> Tüm Listeyi Excel Al
           </button>
           <button 
             onClick={handleEmailData}
             className="px-6 py-2.5 bg-indigo-500 text-white rounded-xl text-[10px] font-black uppercase italic hover:bg-indigo-600 transition-all shadow-lg shadow-indigo-500/20 flex items-center gap-2"
           >
             <Mail className="w-4 h-4" /> Email ile Gönder
           </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900/50 rounded-[3rem] border border-slate-100 dark:border-white/5 p-2 shadow-sm">
        <DynamicTable 
          tableName="assets_master"
          apiEndpoint="/api/assets"
          columns={initialColumns}
          extraParams={tableExtraParams}
          refreshKey={refreshKey}
          isSuperAdmin={isSuperAdmin}
          onEdit={setShowEditModal}
          onDelete={(row: any) => {
            if (confirm("Bu zimmet kaydını silmek istediğinize emin misiniz?")) {
              fetch(`/api/assets/${row.id}`, { method: "DELETE" }).then(() => setRefreshKey(k => k + 1));
            }
          }}
          onViewCV={(row: any) => {
            if (row.employee) {
              setShowPersonAssetsModal(row.employee);
            } else {
              toast.info("Bu varlık herhangi bir personele zimmetli değil.");
            }
          }}
          customActions={[
            { label: "Bakım Geçmişi", icon: <Wrench className="w-4 h-4" />, onClick: (row: any) => setShowServiceLogsModal(row) },
            { label: "Zimmet Formu (PDF)", icon: <Download className="w-4 h-4" />, onClick: (row: any) => handleDownloadPDF(row) }
          ]}
        />
      </div>

      {showAddModal && <AddAssetModal isSuperAdmin={isSuperAdmin} onClose={() => setShowAddModal(false)} onSuccess={() => { setShowAddModal(false); setRefreshKey(prev => prev + 1); }} />}
      {showAssignModal && <AssignAssetModal asset={showAssignModal} onClose={() => setShowAssignModal(null)} onSuccess={() => { setShowAssignModal(null); setRefreshKey(prev => prev + 1); }} />}
      {showEditModal && <EditAssetModal asset={showEditModal} onClose={() => setShowEditModal(null)} onSuccess={() => { setShowEditModal(null); setRefreshKey(prev => prev + 1); }} />}
      {showPersonAssetsModal && <PersonAssetsModal employee={showPersonAssetsModal} onClose={() => setShowPersonAssetsModal(null)} />}
      {showSettingsModal && <AssetSettingsModal isSuperAdmin={isSuperAdmin} tenantId={selectedTenantId} onClose={() => setShowSettingsModal(false)} />}
      {showServiceLogsModal && <AssetServiceLogsModal asset={showServiceLogsModal} onClose={() => setShowServiceLogsModal(null)} />}
    </div>
  );
}

