"use client";

import { useEffect, useState, useRef } from "react";
import { 
  Shield, User, Check, X, Search, 
  Lock, Building, ArrowUpDown, 
  SlidersHorizontal, Settings, Plus, 
  Filter, Eye, ChevronDown,
  RefreshCw, FileSpreadsheet, Loader2, AlertCircle
} from "lucide-react";
import { clsx } from "clsx";
import { toast } from "sonner";
import ModuleBanner from "@/components/ModuleBanner";
import TenantSelector from "@/components/TenantSelector";
import { isAllTenantsFilter } from "@/lib/tenant-filter";

// Yetki Listesi ve Kategorileri (Modüller)
const PERMISSIONS_LIST = [
  { id: "employees.view", label: "Personel Listesi Görüntüleme", category: "PERSONEL" },
  { id: "employees.create", label: "Yeni Personel Ekleme", category: "PERSONEL" },
  { id: "employees.edit", label: "Personel Düzenleme", category: "PERSONEL" },
  { id: "leave.view", label: "İzin Taleplerini Görüntüleme", category: "İZİN" },
  { id: "leave.approve", label: "İzin Onaylama Yetkisi", category: "İZİN" },
  { id: "expense.view", label: "Masrafları Görüntüleme", category: "MASRAF" },
  { id: "expense.approve", label: "Masraf Onaylama Yetkisi", category: "MASRAF" },
  { id: "assets.manage", label: "Zimmet Yönetimi", category: "VARLIK" },
  { id: "announcements.create", label: "Duyuru Yayınlama", category: "İLETİŞİM" },
  { id: "system.logs", label: "Sistem Loglarını Görme", category: "SİSTEM" },
  { id: "system.backup", label: "Yedekleme/Geri Yükleme", category: "SİSTEM" },
];

const MODULE_LIST = Array.from(new Set(PERMISSIONS_LIST.map(p => p.category)));

const ROLE_LABELS: { [key: string]: string } = {
  SUPER_ADMIN: "Süper Admin",
  COMPANY_ADMIN: "Şirket Admin",
  HR: "İK Sorumlusu",
  EMPLOYEE: "Çalışan"
};

export default function PermissionsPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [currentUserRole, setCurrentUserRole] = useState<string>("EMPLOYEE");
  const [canManage, setCanManage] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Filtre State'leri
  const [selectedTenantId, setSelectedTenantId] = useState<string>("");
  const [selectedModule, setSelectedModule] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Tablo Yapılandırması State'leri (LocalStorage)
  const [colWidths, setColWidths] = useState<{ [key: string]: number }>({
    tenantName: 180,
    moduleName: 140,
    userName: 200,
    description: 450
  });

  const [visibleCols, setVisibleCols] = useState<{ [key: string]: boolean }>({
    tenantName: true,
    moduleName: true,
    userName: true,
    description: true
  });

  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" } | null>(null);

  // Modallar
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [modalUser, setModalUser] = useState<any>(null);
  const [modalPermissions, setModalPermissions] = useState<string[]>([]);
  const [modalUserRole, setModalUserRole] = useState<string>("EMPLOYEE");
  
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [newAssignUserSearch, setNewAssignUserSearch] = useState<string>("");
  const [selectedNewUser, setSelectedNewUser] = useState<any>(null);

  const [showSettingsPopover, setShowSettingsPopover] = useState<boolean>(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedWidths = localStorage.getItem("perm_col_widths");
    if (savedWidths) { try { setColWidths(JSON.parse(savedWidths)); } catch {} }

    const savedVisible = localStorage.getItem("perm_visible_cols");
    if (savedVisible) { try { setVisibleCols(JSON.parse(savedVisible)); } catch {} }

    const savedSort = localStorage.getItem("perm_sort_config");
    if (savedSort) { try { setSortConfig(JSON.parse(savedSort)); } catch {} }

    const handleOutsideClick = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setShowSettingsPopover(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    fetchData();
  }, [selectedTenantId]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const tenantParam = isAllTenantsFilter(selectedTenantId) ? "all" : selectedTenantId;
      const url = `/api/admin/permissions-matrix?tenantId=${tenantParam}`;
      const res = await fetch(url);
      const data = await res.json();
      
      if (res.ok) {
        setUsers(data.users || []);
        // Sort tenants alphabetically
        const sortedTenants = (data.tenants || []).sort((a: any, b: any) => a.name.localeCompare(b.name));
        setTenants(sortedTenants);
        setCurrentUserRole(data.currentUserRole || "EMPLOYEE");
        setCanManage(data.canManage ?? false);
        
        if (data.currentUserRole === "COMPANY_ADMIN" && data.tenants?.length > 0) {
          setSelectedTenantId(data.tenants[0].id);
        }
      } else {
        toast.error(data.error || "Veriler çekilemedi");
      }
    } catch (e) {
      toast.error("Bağlantı hatası oluştu");
    } finally {
      setIsLoading(false);
    }
  };

  const startResize = (e: React.MouseEvent, colKey: string) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = colWidths[colKey] || 150;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const currentX = moveEvent.clientX;
      const newWidth = Math.max(80, startWidth + (currentX - startX));
      setColWidths(prev => {
        const updated = { ...prev, [colKey]: newWidth };
        localStorage.setItem("perm_col_widths", JSON.stringify(updated));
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

  const toggleColumnVisibility = (colKey: string) => {
    const updated = { ...visibleCols, [colKey]: !visibleCols[colKey] };
    setVisibleCols(updated);
    localStorage.setItem("perm_visible_cols", JSON.stringify(updated));
  };

  const handleSort = (colKey: string) => {
    let direction: "asc" | "desc" = "asc";
    if (sortConfig && sortConfig.key === colKey && sortConfig.direction === "asc") {
      direction = "desc";
    }
    const newSort = { key: colKey, direction };
    setSortConfig(newSort);
    localStorage.setItem("perm_sort_config", JSON.stringify(newSort));
  };

  const handleSavePermissions = async (userId: string, perms: string[], targetRole?: string) => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/permissions-matrix", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, permissions: perms, role: targetRole })
      });

      const data = await res.json();
      if (res.ok) {
        toast.success("Yetkiler başarıyla güncellendi");
        setIsEditModalOpen(false);
        setIsAddModalOpen(false);
        setSelectedNewUser(null);
        fetchData();
      } else {
        toast.error(data.error || "Hata oluştu");
      }
    } catch (e) {
      toast.error("Sunucu ile iletişim kurulamadı");
    } finally {
      setIsSaving(false);
    }
  };

  const openEditModal = (user: any) => {
    if (!canManage) return;
    setModalUser(user);
    setModalPermissions([...user.parsedPermissions]);
    setModalUserRole(user.role);
    setIsEditModalOpen(true);
  };

  const togglePermissionInModal = (permId: string) => {
    setModalPermissions(prev => 
      prev.includes(permId) ? prev.filter(p => p !== permId) : [...prev, permId]
    );
  };

  const handleExportCSV = () => {
    if (filteredRows.length === 0) {
      toast.error("Dışa aktarılacak veri bulunamadı.");
      return;
    }

    const headers = ["Şirket Adı", "Modül Adı", "Yetkili Personel", "Yetkili Rolü", "Yetki Açıklaması"];
    const rows = filteredRows.map(r => [
      `"${r.tenantName.replace(/"/g, '""')}"`,
      `"${r.moduleName}"`,
      `"${r.userName.replace(/"/g, '""')}"`,
      `"${r.role}"`,
      `"${r.description.replace(/"/g, '""')}"`
    ]);

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Yetki_Matrisi_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetFilters = () => {
    setSelectedTenantId(currentUserRole === "SUPER_ADMIN" ? "" : (tenants[0]?.id || ""));
    setSelectedModule("all");
    setSearchQuery("");
  };

  const isFilterActive = selectedModule !== "all" || searchQuery.trim() !== "" || (currentUserRole === "SUPER_ADMIN" && !isAllTenantsFilter(selectedTenantId));

  const tableRows: any[] = [];
  users.forEach(user => {
    const categoriesWithPermissions: { [key: string]: typeof PERMISSIONS_LIST } = {};
    
    user.parsedPermissions.forEach((permId: string) => {
      const permDetail = PERMISSIONS_LIST.find(p => p.id === permId);
      if (permDetail) {
        if (!categoriesWithPermissions[permDetail.category]) {
          categoriesWithPermissions[permDetail.category] = [];
        }
        categoriesWithPermissions[permDetail.category].push(permDetail);
      }
    });

    const activeCategories = Object.keys(categoriesWithPermissions);
    
    if (activeCategories.length > 0) {
      activeCategories.forEach(category => {
        tableRows.push({
          id: `${user.id}-${category}`,
          userId: user.id,
          user: user,
          tenantName: user.tenantName || "Sistem Genel",
          moduleName: category,
          userName: `${user.firstName} ${user.lastName}`,
          email: user.email,
          role: user.role,
          description: categoriesWithPermissions[category].map(p => p.label).join(", "),
          hasPermission: true
        });
      });
    } else {
      tableRows.push({
        id: `${user.id}-none`,
        userId: user.id,
        user: user,
        tenantName: user.tenantName || "Sistem Genel",
        moduleName: "—",
        userName: `${user.firstName} ${user.lastName}`,
        email: user.email,
        role: user.role,
        description: "Yetki Tanımlanmamış",
        hasPermission: false
      });
    }
  });

  let filteredRows = tableRows.filter(row => {
    if (selectedModule !== "all" && row.moduleName !== selectedModule) return false;
    if (searchQuery.trim() !== "") {
      const query = searchQuery.toLowerCase();
      return row.userName.toLowerCase().includes(query) || row.tenantName.toLowerCase().includes(query) || row.description.toLowerCase().includes(query);
    }
    return true;
  });

  filteredRows.sort((a, b) => {
    if (a.hasPermission && !b.hasPermission) return -1;
    if (!a.hasPermission && b.hasPermission) return 1;

    if (sortConfig) {
      let aVal = a[sortConfig.key] || "";
      let bVal = b[sortConfig.key] || "";
      if (typeof aVal === "string") aVal = aVal.toLowerCase();
      if (typeof bVal === "string") bVal = bVal.toLowerCase();
      if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
    }
    
    const nameA = a.userName.toLowerCase();
    const nameB = b.userName.toLowerCase();
    return nameA.localeCompare(nameB);
  });

  const filteredAllUsersForAssign = users.filter(u => {
    const fullName = `${u.firstName || ""} ${u.lastName || ""}`.toLowerCase();
    const email = (u.email || "").toLowerCase();
    const query = newAssignUserSearch.toLowerCase();
    return fullName.includes(query) || email.includes(query);
  });

  return (
    <div className="space-y-4 animate-in fade-in duration-500">
      
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="YETKİ & İZİN YÖNETİMİ"
          subtitle="Sistem genelinde veya seçili şirkette kimlerin hangi modüllere yetkili olduğunu izleyin ve yönetin."
          icon={<Shield className="w-6 h-6 text-indigo-500" />}
        />
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-lg overflow-hidden transition-all">
        <div className="p-4 flex flex-wrap items-center justify-between gap-4 bg-slate-50/50 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-indigo-500" />
            <h2 className="text-sm font-black text-slate-800 tracking-tight uppercase">Gelişmiş Arama ve Filtreler</h2>
            {isFilterActive && (
              <button 
                onClick={resetFilters}
                className="ml-2 px-2 py-1 bg-rose-50 hover:bg-rose-100 border border-rose-100 text-rose-600 rounded-lg text-[10px] font-black uppercase flex items-center gap-1"
              >
                <RefreshCw className="w-2.5 h-2.5" /> Temizle
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={handleExportCSV}
              className="p-2 hover:bg-emerald-50 rounded-xl transition-all border border-emerald-200 text-emerald-600 flex items-center gap-1.5 text-xs font-bold"
              title="Excel/CSV Olarak İndir"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Excel</span>
            </button>

            <div className="relative" ref={popoverRef}>
              <button 
                onClick={() => setShowSettingsPopover(!showSettingsPopover)}
                className="p-2 hover:bg-slate-100 rounded-xl transition-all border border-slate-200 text-slate-600 flex items-center gap-1.5 text-xs font-bold"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Kolonlar</span>
              </button>

              {showSettingsPopover && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-100 shadow-2xl rounded-2xl p-4 z-50">
                  <h4 className="text-xs font-black text-slate-400 uppercase mb-3 pb-1.5 border-b">Tablo Kolonları</h4>
                  <div className="space-y-2">
                    <label className="flex items-center gap-2.5 text-xs font-bold cursor-pointer">
                      <input type="checkbox" checked={visibleCols.tenantName} onChange={() => toggleColumnVisibility("tenantName")} className="rounded border-slate-300 text-indigo-600 w-4 h-4"/> Şirket Adı
                    </label>
                    <label className="flex items-center gap-2.5 text-xs font-bold cursor-pointer">
                      <input type="checkbox" checked={visibleCols.moduleName} onChange={() => toggleColumnVisibility("moduleName")} className="rounded border-slate-300 text-indigo-600 w-4 h-4"/> Modül Adı
                    </label>
                    <label className="flex items-center gap-2.5 text-xs font-bold cursor-pointer">
                      <input type="checkbox" checked={visibleCols.userName} onChange={() => toggleColumnVisibility("userName")} className="rounded border-slate-300 text-indigo-600 w-4 h-4"/> Yetkili Personel
                    </label>
                    <label className="flex items-center gap-2.5 text-xs font-bold cursor-pointer">
                      <input type="checkbox" checked={visibleCols.description} onChange={() => toggleColumnVisibility("description")} className="rounded border-slate-300 text-indigo-600 w-4 h-4"/> Yetki Açıklaması
                    </label>
                  </div>
                </div>
              )}
            </div>

            {canManage && (
              <button 
                onClick={() => setIsAddModalOpen(true)}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Yeni Yetki Ata
              </button>
            )}
          </div>
        </div>

        <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50/20">
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">ŞİRKET SEÇİMİ</label>
            {currentUserRole === "SUPER_ADMIN" ? (
              <TenantSelector
                variant="light"
                tenants={tenants}
                selectedTenantId={selectedTenantId || null}
                onSelect={(id) => setSelectedTenantId(id ?? "")}
                allLabel="Tüm Şirketler (Alfabetik)"
                fullWidth
              />
            ) : (
              <div className="relative">
                <Building className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <select
                  value={selectedTenantId}
                  disabled
                  className="w-full pl-10 pr-4 py-2 text-xs font-bold text-slate-700 border border-slate-200 rounded-xl bg-white outline-none"
                >
                  {tenants.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">MODÜL SEÇİMİ</label>
            <div className="relative">
              <Shield className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <select 
                value={selectedModule}
                onChange={(e) => setSelectedModule(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-xs font-bold text-slate-700 border border-slate-200 rounded-xl bg-white outline-none"
              >
                <option value="all">Tüm Modüller</option>
                {MODULE_LIST.map(mod => <option key={mod} value={mod}>{mod}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">ARAMA</label>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input 
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="İsim, yetki ara..."
                className="w-full pl-10 pr-4 py-2 text-xs font-bold text-slate-700 border border-slate-200 rounded-xl bg-white outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-left border-collapse table-fixed">
            <thead>
              <tr className="bg-slate-900 text-white text-[11px] font-black uppercase tracking-wider select-none relative">
                {visibleCols.tenantName && (
                  <th style={{ width: colWidths.tenantName }} className="p-2 relative group cursor-pointer hover:bg-slate-800">
                    <div className="flex items-center justify-between" onClick={() => handleSort("tenantName")}>
                      <span>Şirket Adı</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-50" />
                    </div>
                    <div onMouseDown={(e) => startResize(e, "tenantName")} className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize z-10" />
                  </th>
                )}
                {visibleCols.moduleName && (
                  <th style={{ width: colWidths.moduleName }} className="p-2 relative group cursor-pointer hover:bg-slate-800">
                    <div className="flex items-center justify-between" onClick={() => handleSort("moduleName")}>
                      <span>Modül Adı</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-50" />
                    </div>
                    <div onMouseDown={(e) => startResize(e, "moduleName")} className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize z-10" />
                  </th>
                )}
                {visibleCols.userName && (
                  <th style={{ width: colWidths.userName }} className="p-2 relative group cursor-pointer hover:bg-slate-800">
                    <div className="flex items-center justify-between" onClick={() => handleSort("userName")}>
                      <span>Yetkili Personel</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-50" />
                    </div>
                    <div onMouseDown={(e) => startResize(e, "userName")} className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize z-10" />
                  </th>
                )}
                {visibleCols.description && (
                  <th style={{ width: colWidths.description }} className="p-2 relative group cursor-pointer hover:bg-slate-800">
                    <div className="flex items-center justify-between" onClick={() => handleSort("description")}>
                      <span>Yetki Açıklaması</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-50" />
                    </div>
                    <div onMouseDown={(e) => startResize(e, "description")} className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize z-10" />
                  </th>
                )}
                {canManage && <th className="p-2 text-right w-[80px]">İşlemler</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-indigo-500"/></td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center"><AlertCircle className="w-6 h-6 text-slate-300 mx-auto"/> Kayıt Yok</td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.id} className={clsx("transition-colors text-xs text-slate-700 font-semibold hover:bg-indigo-50/20", row.role === "COMPANY_ADMIN" && "bg-blue-50/30")}>
                    {visibleCols.tenantName && <td className="px-2 py-1.5 border-r border-slate-50 truncate" title={row.tenantName}>{row.tenantName}</td>}
                    {visibleCols.moduleName && <td className="px-2 py-1.5 border-r border-slate-50 truncate">{row.moduleName}</td>}
                    {visibleCols.userName && <td className="px-2 py-1.5 border-r border-slate-50 truncate" title={row.userName}>{row.userName} {row.role === "COMPANY_ADMIN" && "(Admin)"}</td>}
                    {visibleCols.description && <td className="px-2 py-1.5 border-r border-slate-50 truncate text-[11px]" title={row.description}>{row.description}</td>}
                    {canManage && (
                      <td className="px-2 py-1.5 text-right">
                        <button onClick={() => openEditModal(row.user)} className="p-1.5 bg-slate-100 hover:bg-indigo-100 text-slate-600 hover:text-indigo-600 rounded-lg">
                          <Settings className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Modal */}
      {isEditModalOpen && modalUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-black text-slate-800">{modalUser.firstName} {modalUser.lastName} Yetkileri</h3>
              <button onClick={() => setIsEditModalOpen(false)} className="p-1 hover:bg-slate-100 rounded-full"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-4 overflow-y-auto space-y-4">
              {MODULE_LIST.map(moduleName => {
                const modulePerms = PERMISSIONS_LIST.filter(p => p.category === moduleName);
                return (
                  <div key={moduleName} className="border border-slate-100 rounded-xl p-3">
                    <h4 className="font-bold text-indigo-600 mb-2">{moduleName}</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {modulePerms.map(p => (
                        <label key={p.id} className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                          <input type="checkbox" checked={modalPermissions.includes(p.id)} onChange={() => togglePermissionInModal(p.id)} className="rounded border-slate-300 text-indigo-600"/>
                          {p.label}
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="p-4 border-t border-slate-100 flex justify-end gap-2">
              <button onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 rounded-xl">İptal</button>
              <button onClick={() => handleSavePermissions(modalUser.id, modalPermissions, modalUserRole)} disabled={isSaving} className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 rounded-xl">{isSaving ? "Kaydediliyor..." : "Kaydet"}</button>
            </div>
          </div>
        </div>
      )}

      {/* Add Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-black text-slate-800">Yeni Yetki Ata</h3>
              <button onClick={() => { setIsAddModalOpen(false); setSelectedNewUser(null); }} className="p-1 hover:bg-slate-100 rounded-full"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-4 overflow-y-auto">
              {!selectedNewUser ? (
                <>
                  <input type="text" placeholder="Kullanıcı ara..." value={newAssignUserSearch} onChange={(e) => setNewAssignUserSearch(e.target.value)} className="w-full p-2 border border-slate-200 rounded-xl text-sm mb-4" />
                  <div className="space-y-2">
                    {filteredAllUsersForAssign.slice(0, 10).map(u => (
                      <div key={u.id} onClick={() => { setSelectedNewUser(u); setModalUserRole(u.role); setModalPermissions([...u.parsedPermissions]); }} className="p-2 border border-slate-100 rounded-xl cursor-pointer hover:bg-slate-50 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-bold">{u.firstName} {u.lastName}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </div>
                        <Plus className="w-4 h-4 text-indigo-500"/>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-indigo-50 rounded-xl">
                    <span className="font-bold text-indigo-700">{selectedNewUser.firstName} {selectedNewUser.lastName}</span>
                    <button onClick={() => setSelectedNewUser(null)} className="text-xs text-indigo-600 hover:underline">Değiştir</button>
                  </div>
                  {MODULE_LIST.map(moduleName => {
                    const modulePerms = PERMISSIONS_LIST.filter(p => p.category === moduleName);
                    return (
                      <div key={moduleName} className="border border-slate-100 rounded-xl p-3">
                        <h4 className="font-bold text-indigo-600 mb-2">{moduleName}</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {modulePerms.map(p => (
                            <label key={p.id} className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                              <input type="checkbox" checked={modalPermissions.includes(p.id)} onChange={() => togglePermissionInModal(p.id)} className="rounded border-slate-300 text-indigo-600"/>
                              {p.label}
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            {selectedNewUser && (
              <div className="p-4 border-t border-slate-100 flex justify-end gap-2">
                <button onClick={() => { setIsAddModalOpen(false); setSelectedNewUser(null); }} className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 rounded-xl">İptal</button>
                <button onClick={() => handleSavePermissions(selectedNewUser.id, modalPermissions, modalUserRole)} disabled={isSaving} className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 rounded-xl">{isSaving ? "Kaydediliyor..." : "Kaydet"}</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
