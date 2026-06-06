"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import {  Users, UserCheck, FileCheck, Briefcase, Star, Box, Building2, Search, X, Settings, Upload , Settings2 } from "lucide-react";
import { useSearchParams, useRouter } from "next/navigation";
import { clsx } from "clsx";
import EditEmployeeModal from "./EditEmployeeModal";
import SuperAdminView from "./SuperAdminView";
import BulkImportModal from "./BulkImportModal";
import * as XLSX from "xlsx";
import { toast } from "sonner";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";
import DynamicTable from "@/components/DynamicTable";
import EmployeeCV from "@/components/EmployeeCV";
import { Employee } from "@/components/employees/shared";

export default function EmployeesPage() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const isCompanyAdmin = session?.user?.role === "COMPANY_ADMIN";
  const isHR = session?.user?.role === "HR_ADMIN";
  const canEdit = isSuperAdmin || isCompanyAdmin || isHR;

  const queryTenantId = searchParams.get("tenantId");
  const activeTenantId = isSuperAdmin ? queryTenantId : session?.user?.tenantId;
  const showSuperAdminView = isSuperAdmin && !queryTenantId && !searchParams.get("all");

  const [search, setSearch] = useState("");
    const [showBulkModal, setShowBulkModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [showCVModal, setShowCVModal] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [tenants, setTenants] = useState<any[]>([]);
  const [showTenantPicker, setShowTenantPicker] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showTableSettings, setShowTableSettings] = useState(false);
  
  const [filters, setFilters] = useState({
    department: "",
    status: "ACTIVE",
    bloodType: "",
    gender: ""
  });

  const queryStatus = searchParams.get("status");
  useEffect(() => {
    if (queryStatus !== null) {
      setFilters(prev => ({
        ...prev,
        status: queryStatus === "ALL" ? "" : queryStatus
      }));
    }
  }, [queryStatus]);

  const [tableColumns, setTableColumns] = useState<any[]>([
    { key: "fullName", label: "AD SOYAD", width: "180px", visible: true },
    { key: "department", label: "DEPARTMAN", width: "120px", visible: true },
    { key: "title", label: "UNVAN", width: "120px", visible: true },
    { key: "hireDate", label: "GİRİŞ TARİHİ", width: "100px", visible: true },
    { key: "leaveBalance", label: "İZİN BAKİYESİ", width: "100px", visible: true },
    { key: "phone", label: "CEP TELEFONU", width: "120px", visible: true },
    { key: "bloodType", label: "KAN GRUBU", width: "80px", visible: false },
    { key: "employmentStatus", label: "DURUM", width: "80px", visible: false }
  ]);

  // Load Preferences
  useEffect(() => {
    fetch("/api/user/preferences?key=table_employees_main")
      .then(res => res.json())
      .then(data => {
        let cols = data.value ? JSON.parse(data.value) : null;
        if (!cols) {
          cols = [
            { key: "fullName", label: "AD SOYAD", width: "180px", visible: true },
            { key: "department", label: "DEPARTMAN", width: "120px", visible: true },
            { key: "title", label: "UNVAN", width: "120px", visible: true },
            { key: "hireDate", label: "GİRİŞ TARİHİ", width: "100px", visible: true },
            { key: "leaveBalance", label: "İZİN BAKİYESİ", width: "100px", visible: true },
            { key: "phone", label: "CEP TELEFONU", width: "120px", visible: true },
            { key: "bloodType", label: "KAN GRUBU", width: "80px", visible: false },
            { key: "employmentStatus", label: "DURUM", width: "80px", visible: false }
          ];
        }
        
        // Şirket Adı sütununu her zaman en güncel etiketle ve isSuperAdmin kontrolüyle yönet
        const hasTenantCol = cols.some((c: any) => c.key === "tenant.name");
        if (isSuperAdmin) {
          if (!hasTenantCol) {
            cols.splice(1, 0, { key: "tenant.name", label: "ŞİRKET ADI", width: "150px", visible: true });
          } else {
            cols = cols.map((c: any) => c.key === "tenant.name" ? { ...c, label: "ŞİRKET ADI" } : c);
          }
        } else {
          cols = cols.filter((c: any) => c.key !== "tenant.name");
        }
        
        setTableColumns(cols);
      }).catch(() => {});
  }, [isSuperAdmin]);

  // Super Admin Tenant List
  useEffect(() => {
    if (isSuperAdmin) {
      fetch("/api/admin/tenants").then(r => r.json()).then(d => setTenants(d.tenants || []));
    }
  }, [isSuperAdmin]);

  const handleExportAll = async () => {
    toast.promise(async () => {
      const params = new URLSearchParams({ limit: "5000", ...(activeTenantId && { tenantId: activeTenantId }), ...filters });
      const res = await fetch(`/api/employees?${params}`);
      const data = await res.json();
      const worksheet = XLSX.utils.json_to_sheet(data.employees || []);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Personel Listesi");
      XLSX.writeFile(workbook, "Personel_Listesi.xlsx");
    }, { loading: "Hazırlanıyor...", success: "Excel aktarıldı.", error: "Hata!" });
  };

  if (showSuperAdminView) return <SuperAdminView />;

  return (
    <div className="space-y-6">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title={isSuperAdmin ? "SÜPER TERMİNAL" : "PERSONEL YÖNETİMİ"}
          subtitle="Personel verilerini, departmanları ve özlük dosyalarını buradan yönetin."
          icon={<Users className="w-6 h-6 text-indigo-500" />}
          onSearch={setSearch}
          rightContent={(
            <div className="flex gap-2">
               {isSuperAdmin && (
                   <div className="relative">
                      <button onClick={() => setShowTenantPicker(!showTenantPicker)} className="px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-2xl font-black uppercase text-[10px] italic border border-white/10 flex items-center gap-2">
                      <Building2 className="w-4 h-4" /> ŞİRKET SEÇ
                    </button>
                    {showTenantPicker && (
                      <div className="absolute top-full mt-2 left-0 w-64 bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl z-[100] p-4 border border-slate-100 dark:border-white/10 animate-in zoom-in-95 duration-200">
                         <div className="space-y-1 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                            {tenants.map(t => (
                              <button key={t.id} onClick={() => { router.push(`/panel/employees?tenantId=${t.id}`); setShowTenantPicker(false); }}
                                className={clsx("w-full text-left p-3 hover:bg-indigo-50 dark:hover:bg-white/5 rounded-xl text-[10px] font-black uppercase italic", activeTenantId === t.id ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-400")}>
                                {t.name}
                              </button>
                            ))}
                         </div>
                      </div>
                    )}
                 </div>
               )}
               {canEdit && (
    <button onClick={() => router.push('/panel/employees/settings/fields')} className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-full font-bold text-sm transition-all flex items-center gap-2">
      <Settings2 className="w-4 h-4" /> Modül Ayarları
    </button>
  )}
<button onClick={() => router.push('/panel/employees/new')} className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black uppercase text-[10px] italic shadow-xl shadow-indigo-600/20 active:scale-95">
                 + YENİ PERSONEL
               </button>
               <button onClick={() => setShowBulkModal(true)} className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-2xl font-black uppercase text-[10px] italic border border-white/10 flex items-center gap-2 shadow-xl active:scale-95 transition-all">
                  <Upload className="w-4 h-4" /> TOPLU AKTARIM
               </button>
            </div>
          )}
        />
      </div>

      <div className="flex border-b border-slate-200 dark:border-white/5 justify-between items-center mb-1 pb-2">
        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] italic text-indigo-600">PERSONEL LİSTESİ</h3>
        
        <div className="flex items-center gap-3">
          <button onClick={() => setShowFilters(!showFilters)} className={clsx("flex items-center gap-2 text-[10px] font-black uppercase italic transition-all px-3 py-1.5 rounded-xl", showFilters ? "bg-indigo-50 text-indigo-600" : "text-slate-400 hover:text-indigo-600 hover:bg-indigo-50/50")}>
            <Box className="w-4 h-4" /> {showFilters ? "FİLTRELERİ GİZLE" : "FİLTRELE"}
          </button>

          <button onClick={handleExportAll} className="flex items-center gap-2 text-[10px] font-black uppercase italic px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white border border-emerald-100">
            <FileCheck className="w-3.5 h-3.5" /> EXCEL AKTAR
          </button>

          <div className="relative">
            <button onClick={() => setShowTableSettings(!showTableSettings)} className={clsx("p-2 rounded-xl border transition-all", showTableSettings ? "bg-indigo-600 text-white" : "bg-white dark:bg-white/5 text-slate-400")}>
              <Settings className="w-4 h-4" />
            </button>
            {showTableSettings && (
              <div className="absolute top-full right-0 mt-2 w-64 bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl z-[100] p-6 border border-slate-100">
                 <div className="space-y-1 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                    {tableColumns.map((col, idx) => (
                      <div key={col.key} className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-xl">
                        <span className="text-[10px] font-black uppercase italic text-slate-600">{col.label}</span>
                        <button onClick={() => { const newCols = [...tableColumns]; newCols[idx].visible = !newCols[idx].visible; setTableColumns(newCols); }}
                          className={clsx("w-8 h-4 rounded-full relative transition-all", col.visible ? "bg-indigo-600" : "bg-slate-200")}>
                          <div className={clsx("absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all", col.visible ? "right-0.5" : "left-0.5")} />
                        </button>
                      </div>
                    ))}
                 </div>
                 <button onClick={() => {
                    fetch("/api/user/preferences", { method: "POST", body: JSON.stringify({ key: "table_employees_main", value: JSON.stringify(tableColumns) }) })
                      .then(() => { toast.success("Kaydedildi."); setShowTableSettings(false); });
                 }} className="w-full mt-4 py-3 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase italic">KAYDET</button>
              </div>
            )}
          </div>
        </div>
      </div>

      {showFilters && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 bg-slate-50 dark:bg-white/5 rounded-3xl border border-slate-100 dark:border-white/5 animate-in slide-in-from-top-2 duration-200">
          <div>
            <label className="block text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5 italic">Durum</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
              className="w-full px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl text-[10px] font-black uppercase italic text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
            >
              <option value="">TÜMÜ</option>
              <option value="ACTIVE">AKTİF</option>
              <option value="PASSIVE">PASİF</option>
            </select>
          </div>
          <div>
            <label className="block text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5 italic">Departman</label>
            <input
              type="text"
              placeholder="Departman ara..."
              value={filters.department}
              onChange={(e) => setFilters(prev => ({ ...prev, department: e.target.value }))}
              className="w-full px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl text-[10px] font-black uppercase italic text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm placeholder:text-slate-400"
            />
          </div>
          <div>
            <label className="block text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5 italic">Kan Grubu</label>
            <input
              type="text"
              placeholder="A+ / B- vb."
              value={filters.bloodType}
              onChange={(e) => setFilters(prev => ({ ...prev, bloodType: e.target.value }))}
              className="w-full px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl text-[10px] font-black uppercase italic text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm placeholder:text-slate-400"
            />
          </div>
          <div>
            <label className="block text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5 italic">Cinsiyet</label>
            <select
              value={filters.gender}
              onChange={(e) => setFilters(prev => ({ ...prev, gender: e.target.value }))}
              className="w-full px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl text-[10px] font-black uppercase italic text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
            >
              <option value="">TÜMÜ</option>
              <option value="MALE">ERKEK</option>
              <option value="FEMALE">KADIN</option>
            </select>
          </div>
        </div>
      )}

      <DynamicTable 
        apiEndpoint="/api/employees"
        tableName="employees_main"
        refreshKey={refreshKey}
        onEdit={canEdit ? (emp) => router.push(`/panel/employees/${emp.id}/edit`) : undefined}
        onViewCV={(emp) => { setSelectedEmployee(emp); setShowCVModal(true); }}
        isSuperAdmin={isSuperAdmin}
        extraParams={{ 
          ...filters, 
          search,
          ...(activeTenantId && { tenantId: activeTenantId })
        }}
        columns={tableColumns.map(col => ({
          ...col,
          render: col.key === "fullName" ? (_: any, row: any) => `${row.firstName} ${row.lastName}` :
                  col.key === "hireDate" ? (val: any) => val ? new Date(val).toLocaleDateString("tr-TR") : "-" :
                  col.key === "leaveBalance" ? (val: any) => <span className="text-indigo-600 font-black italic">{val || 0} GÜN</span> :
                  col.key === "employmentStatus" ? (val: any) => (
                    <span className={clsx("px-2 py-0.5 rounded-lg text-[8px] font-black uppercase italic", val === "ACTIVE" ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-500")}>
                      {val === "ACTIVE" ? "AKTİF" : "PASİF"}
                    </span>
                  ) :
                  col.key === "tenant.name" ? (_: any, row: any) => (
                    <span className="font-bold text-slate-700">{row.tenant?.name || "-"}</span>
                  ) : undefined
        }))}
      />

      {showBulkModal && <BulkImportModal onClose={() => setShowBulkModal(false)} onSuccess={() => setRefreshKey(k => k + 1)} tenantId={activeTenantId!} />}
      {showEditModal && selectedEmployee && (
        <EditEmployeeModal employee={selectedEmployee} onClose={() => setShowEditModal(false)} isSuperAdmin={isSuperAdmin} onSuccess={() => setRefreshKey(prev => prev + 1)} />
      )}
      {showCVModal && selectedEmployee && (
        <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
           <div className="relative w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-white rounded-[3rem]">
              <button onClick={() => setShowCVModal(false)} className="absolute top-8 right-8 p-3 text-slate-400 hover:text-rose-600 rounded-2xl transition-all z-10"><X className="w-6 h-6" /></button>
              <EmployeeCV employee={selectedEmployee} onEdit={canEdit ? (emp) => { setShowCVModal(false); setSelectedEmployee(emp); setShowEditModal(true); } : undefined} />
           </div>
        </div>
      )}
    </div>
  );
}
