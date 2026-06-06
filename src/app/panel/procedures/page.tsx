"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import {
  BookOpen, FileText, Plus, Search, Filter, Calendar, User, Clock,
  AlertTriangle, CheckCircle2, Archive, FileEdit, Trash2, Settings,
  Activity, Building2, Download, Upload, Link2, Users, Check,
  ChevronRight, X, ExternalLink, FileSpreadsheet, TrendingUp, ThumbsUp, HelpCircle, ShieldCheck
} from "lucide-react";

export default function ProceduresPage() {
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();

  // Authentication & Authorization check
  const isLoaded = sessionStatus === "authenticated";
  const user = session?.user as any;
  const isManager = user?.role === "SUPER_ADMIN" || user?.role === "COMPANY_ADMIN" || user?.role === "HR_ADMIN" || user?.isAlsoEmployee;
  const isWriter = isManager || user?.role === "WRITER";

  // Tab State
  const [activeTab, setActiveTab] = useState("dashboard"); // dashboard, all, mandatory, drafts, reports, templates, matrix

  // Data States
  const [procedures, setProcedures] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [reportsData, setReportsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Matrix Custom States
  const [matrixSort, setMatrixSort] = useState<{ procId: string; order: "asc" | "desc" } | null>(null);
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({});
  const [tenants, setTenants] = useState<any[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState<string>("");
  const [savingPermission, setSavingPermission] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [tenantsLoading, setTenantsLoading] = useState(false);

  // Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("");

  // Dashboard Clickable Stats Filter State
  const [selectedStatFilter, setSelectedStatFilter] = useState<string | null>(null);

  // Slide-over Drawer State (Create/Edit Form)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingProcedure, setEditingProcedure] = useState<any>(null);

  // Form Fields
  const [formTitle, setFormTitle] = useState("");
  const [formCategory, setFormCategory] = useState("");
  const [formContent, setFormContent] = useState("");
  const [formFileUrl, setFormFileUrl] = useState("");
  const [formDepartment, setFormDepartment] = useState("");
  const [formRoleRestriction, setFormRoleRestriction] = useState("");
  const [formStatus, setFormStatus] = useState("DRAFT");
  const [formIsMandatory, setFormIsMandatory] = useState(false);
  const [formMandatoryDeadline, setFormMandatoryDeadline] = useState("");
  const [formExpiresAt, setFormExpiresAt] = useState("");
  const [formReadTimeEstimate, setFormReadTimeEstimate] = useState("120");
  const [formChangeLog, setFormChangeLog] = useState("");

  // Dynamic Permissions Form State
  const [formPermissions, setFormPermissions] = useState<any[]>([]); // { type: 'USER'|'DEPARTMENT'|'ROLE', targetId: string }
  const [permType, setPermType] = useState("DEPARTMENT");
  const [permTarget, setPermTarget] = useState("");

  // Self-referential relations State
  const [formRelations, setFormRelations] = useState<string[]>([]);

  // Category Manager Modal
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");

  // Uploading State
  const [uploading, setUploading] = useState(false);

  // Fetch initial data
  const fetchData = async () => {
    try {
      setLoading(true);
      const queryParam = selectedTenantId ? `?tenantId=${selectedTenantId}` : "";
      
      // Fetch procedures
      const procRes = await fetch(`/api/procedures${queryParam}`);
      if (procRes.ok) {
        const procData = await procRes.json();
        setProcedures(procData);
      }

      // Fetch categories
      const catRes = await fetch(`/api/procedures/categories${queryParam}`);
      if (catRes.ok) {
        const catData = await catRes.json();
        setCategories(catData);
      }

      // Fetch templates
      const tempRes = await fetch("/api/procedures/templates");
      if (tempRes.ok) {
        const tempData = await tempRes.json();
        setTemplates(tempData);
      }

      // Fetch reports (Managers only)
      if (isManager) {
        const repRes = await fetch(`/api/procedures/reports${queryParam}`);
        if (repRes.ok) {
          const repData = await repRes.json();
          setReportsData(repData);
        }

        // Fetch users in company for permissions assignment
        const empQuery = selectedTenantId 
          ? `?limit=200&tenantId=${selectedTenantId}` 
          : "?limit=200";
        const userRes = await fetch(`/api/employees${empQuery}`);
        if (userRes.ok) {
          const userData = await userRes.json();
          setAllUsers(Array.isArray(userData) ? userData : userData.employees || []);
        }
      }
      setLoading(false);
    } catch (e) {
      console.error(e);
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isLoaded) {
      fetchData();
    }
  }, [isLoaded, selectedTenantId]);

  // Load saved column widths
  useEffect(() => {
    try {
      const savedWidths = localStorage.getItem("procedure_matrix_widths");
      if (savedWidths) {
        setColumnWidths(JSON.parse(savedWidths));
      }
    } catch (e) {
      console.error("Failed to load saved column widths", e);
    }
  }, []);

  // Mouse event handlers for resizing columns
  const handleResizeMouseDown = (colId: string, e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = columnWidths[colId] || (colId === "employee" ? 220 : 160);

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const newWidth = Math.max(80, startWidth + deltaX); // min-width 80px
      setColumnWidths((prev) => {
        const updated = { ...prev, [colId]: newWidth };
        localStorage.setItem("procedure_matrix_widths", JSON.stringify(updated));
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

  // Toggle Sort
  const handleColumnSort = (procId: string) => {
    setMatrixSort((prev) => {
      if (prev?.procId === procId) {
        if (prev.order === "desc") return { procId, order: "asc" };
        return null; // toggle off
      }
      return { procId, order: "desc" };
    });
  };

  // Helper function to check read permission for sorting and cell logic
  const checkEmployeeReadAccess = (emp: any, proc: any) => {
    if (!emp) return false;
    const empUserId = emp.userId;
    const empRole = emp.user?.role || "EMPLOYEE";
    const empDept = emp.department || "";
    const empTitle = emp.title || "";

    const isSystemAdmin = empRole === "SUPER_ADMIN" || empRole === "COMPANY_ADMIN" || empRole === "HR_ADMIN";
    const isAuthor = proc.authorId === empUserId;
    if (isSystemAdmin || isAuthor) return true;

    if (proc.permissions.length === 0) return true; // Public inside company

    for (const perm of proc.permissions) {
      if (perm.type === "USER" && perm.targetId === empUserId) {
        return true;
      }
      if (perm.type === "DEPARTMENT" && empDept && perm.targetId.toLowerCase() === empDept.toLowerCase()) {
        return true;
      }
      if (perm.type === "ROLE" && empTitle && perm.targetId.toLowerCase() === empTitle.toLowerCase()) {
        return true;
      }
      if (perm.type === "ROLE" && perm.targetId.toLowerCase() === empRole.toLowerCase()) {
        return true;
      }
    }
    return false;
  };

  // Helper to determine order value (for sorting)
  const getEmpPermissionValue = (emp: any, proc: any) => {
    const empUserId = emp.userId;
    const empRole = emp.user?.role || "EMPLOYEE";
    const isSystemAdmin = empRole === "SUPER_ADMIN" || empRole === "COMPANY_ADMIN" || empRole === "HR_ADMIN";
    const isAuthor = proc.authorId === empUserId;
    if (isSystemAdmin || isAuthor) return 3; // YAZAR

    const hasRead = checkEmployeeReadAccess(emp, proc);
    return hasRead ? 2 : 1; // OKUR = 2, KISITLI = 1
  };

  // Load tenants for SUPER_ADMIN
  useEffect(() => {
    if (isLoaded && user?.role === "SUPER_ADMIN") {
      setTenantsLoading(true);
      fetch("/api/admin/tenants")
        .then((r) => r.json())
        .then((d) => {
          setTenants(d.tenants ?? []);
          setTenantsLoading(false);
        })
        .catch((err) => {
          console.error("Failed to load tenants", err);
          setTenantsLoading(false);
        });
    }
  }, [isLoaded, user?.role]);

    // Matrix useEffect unified with global selectedTenantId

  // Handle Cell Click for permission toggle
  const handleCellClick = async (emp: any, proc: any) => {
    const isUserRoleAdmin = user?.role === "SUPER_ADMIN" || user?.role === "COMPANY_ADMIN" || user?.role === "HR_ADMIN";
    if (!isManager && !isUserRoleAdmin) {
      alert("Yetki Değiştirme: Bu işlem için yetkiniz bulunmamaktadır.");
      return;
    }

    const empUserId = emp.userId;
    if (!empUserId) {
      alert("Hata: Çalışanın kullanıcı kaydı bulunamadı.");
      return;
    }

    const currentlyHasAccess = checkEmployeeReadAccess(emp, proc);
    setSavingPermission(emp.id + "_" + proc.id);

    try {
      const currentPermissions = proc.permissions || [];
      const hasDirectUserPerm = currentPermissions.some((p: any) => p.type === "USER" && p.targetId === empUserId);

      let newPermissions = [...currentPermissions];

      if (currentlyHasAccess) {
        // Toggle to Denied (KISITLI)
        if (hasDirectUserPerm) {
          newPermissions = newPermissions.filter((p: any) => !(p.type === "USER" && p.targetId === empUserId));
        } else {
          // Had access via department, role or because it's public.
          // We restrict it by explicitly allowing all OTHER users.
          const allowedUserIds = allUsers
            .map(u => u.userId)
            .filter(uid => uid && uid !== empUserId && checkEmployeeReadAccess(allUsers.find(x => x.userId === uid), proc));

          newPermissions = allowedUserIds.map(uid => ({ type: "USER", targetId: uid }));
        }
      } else {
        // Toggle to Allowed (OKUR)
        newPermissions = newPermissions.filter((p: any) => !(p.type === "USER" && p.targetId === empUserId));
        newPermissions.push({ type: "USER", targetId: empUserId });
      }

      // Call PUT /api/procedures/[id]
      const res = await fetch("/api/procedures/" + proc.id, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          permissions: newPermissions
        })
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Sunucu hatası");
      }

      const updatedProc = await res.json();

      // Update local state immediately
      setProcedures(prev => prev.map(p => {
        if (p.id === proc.id) {
          return {
            ...p,
            permissions: updatedProc.permissions || newPermissions.map((np, idx) => ({
              id: "new_" + idx,
              procedureId: proc.id,
              ...np
            }))
          };
        }
        return p;
      }));

      setToastMessage("Yetkilendirme başarıyla güncellendi.");
      setTimeout(() => setToastMessage(null), 3000);
    } catch (error: any) {
      console.error("Yetki güncellenirken hata oluştu:", error);
      alert("Hata: " + error.message);
    } finally {
      setSavingPermission(null);
    }
  };

  // Handle file upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        setFormFileUrl(data.url);
      } else {
        alert("Dosya yüklenirken hata oluştu.");
      }
    } catch (err) {
      console.error(err);
      alert("Dosya yüklenemedi.");
    } finally {
      setUploading(false);
    }
  };

  // Open Drawer for Create
  const openCreateDrawer = () => {
    setEditingProcedure(null);
    setFormTitle("");
    setFormCategory(categories[0]?.id || "");
    setFormContent("");
    setFormFileUrl("");
    setFormDepartment("");
    setFormRoleRestriction("");
    setFormStatus("DRAFT");
    setFormIsMandatory(false);
    setFormMandatoryDeadline("");
    setFormExpiresAt("");
    setFormReadTimeEstimate("120");
    setFormPermissions([]);
    setFormRelations([]);
    setFormChangeLog("");
    setDrawerOpen(true);
  };

  // Open Drawer for Edit
  const openEditDrawer = (proc: any) => {
    setEditingProcedure(proc);
    setFormTitle(proc.title);
    setFormCategory(proc.categoryId);
    setFormContent(proc.content || "");
    setFormFileUrl(proc.fileUrl || "");
    setFormDepartment(proc.department || "");
    setFormRoleRestriction(proc.roleRestriction || "");
    setFormStatus(proc.status);
    setFormIsMandatory(proc.isMandatory);
    setFormMandatoryDeadline(proc.mandatoryDeadline ? proc.mandatoryDeadline.split("T")[0] : "");
    setFormExpiresAt(proc.expiresAt ? proc.expiresAt.split("T")[0] : "");
    setFormReadTimeEstimate(proc.readTimeEstimate.toString());
    setFormPermissions(proc.permissions || []);
    setFormRelations(proc.relationsFrom?.map((r: any) => r.toProcedureId) || []);
    setFormChangeLog("");
    setDrawerOpen(true);
  };

  // Create or Update Procedure
  const handleSaveProcedure = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      title: formTitle,
      categoryId: formCategory,
      content: formContent,
      fileUrl: formFileUrl,
      department: formDepartment,
      roleRestriction: formRoleRestriction,
      status: formStatus,
      isMandatory: formIsMandatory,
      mandatoryDeadline: formMandatoryDeadline || null,
      expiresAt: formExpiresAt || null,
      readTimeEstimate: parseInt(formReadTimeEstimate || "120"),
      permissions: formPermissions,
      relations: formRelations,
      changeLog: formChangeLog || "Düzenleme yapıldı",
      ...(user?.role === "SUPER_ADMIN" ? { tenantId: selectedTenantId } : {})
    };

    try {
      const url = editingProcedure ? `/api/procedures/${editingProcedure.id}` : "/api/procedures";
      const method = editingProcedure ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setDrawerOpen(false);
        fetchData();
      } else {
        const err = await res.json();
        alert(`Hata: ${err.error}`);
      }
    } catch (err) {
      console.error(err);
      alert("Kayıt sırasında teknik bir sorun oluştu.");
    }
  };

  // Add Dynamic Permission Target
  const addPermission = () => {
    if (!permTarget.trim()) return;
    setFormPermissions([...formPermissions, { type: permType, targetId: permTarget.trim() }]);
    setPermTarget("");
  };

  // Remove Permission
  const removePermission = (idx: number) => {
    setFormPermissions(formPermissions.filter((_, i) => i !== idx));
  };

  // Delete Category
  const handleDeleteCategory = async (id: string) => {
    if (!confirm("Bu kategoriyi silmek istediğinize emin misiniz?")) return;
    try {
      const res = await fetch(`/api/procedures/categories/${id}`, { method: "DELETE" });
      if (res.ok) {
        fetchData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Add Category
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;

    try {
      const res = await fetch("/api/procedures/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          name: newCategoryName,
          ...(user?.role === "SUPER_ADMIN" ? { tenantId: selectedTenantId } : {})
        }),
      });

      if (res.ok) {
        setNewCategoryName("");
        setCategoryModalOpen(false);
        fetchData();
      } else {
        const err = await res.json();
        alert(err.error || "Kategori eklenemedi.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Use Template to Create Procedure
  const handleUseTemplate = (tpl: any) => {
    setEditingProcedure(null);
    setFormTitle(tpl.name);
    setFormCategory(categories[0]?.id || "");
    setFormContent(tpl.content);
    setFormFileUrl("");
    setFormDepartment(tpl.category || "");
    setFormRoleRestriction("");
    setFormStatus("DRAFT");
    setFormIsMandatory(false);
    setFormMandatoryDeadline("");
    setFormExpiresAt("");
    setFormReadTimeEstimate("120");
    setFormPermissions([]);
    setFormRelations([]);
    setFormChangeLog("");
    setActiveTab("all");
    setDrawerOpen(true);
  };

  // Soft delete / archive a procedure
  const handleArchiveProcedure = async (id: string) => {
    if (!confirm("Bu prosedürü yayından kaldırıp arşivlemek istediğinize emin misiniz?")) return;
    try {
      const res = await fetch(`/api/procedures/${id}`, { method: "DELETE" });
      if (res.ok) {
        fetchData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Filter procedures locally
  const filteredProcedures = procedures.filter((proc) => {
    const matchesSearch =
      proc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (proc.content && proc.content.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (proc.department && proc.department.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory = !selectedCategory || proc.categoryId === selectedCategory;
    const matchesDepartment = !selectedDepartment || proc.department === selectedDepartment;

    return matchesSearch && matchesCategory && matchesDepartment;
  });

  // Split procedures by status/tabs
  const dashboardStats = {
    total: procedures.length,
    unreadMandatory: procedures.filter(p => p.isMandatory && p.reads.length === 0).length,
    published: procedures.filter(p => p.status === "PUBLISHED" || p.status === "REVISED").length,
    drafts: procedures.filter(p => p.status === "DRAFT").length,
  };

  if (!isLoaded || loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950 text-white">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
          <span className="text-sm font-black tracking-widest uppercase">Prosedür Modülü Yükleniyor...</span>
        </div>
      </div>
    );
  }

  // Get distinct departments in procedures for dropdown filters
  const allDepartments = Array.from(
    new Set(procedures.map(p => p.department).filter(Boolean))
  ) as string[];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8 flex flex-col gap-6 relative animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-500/10 rounded-2xl border border-indigo-500/20 text-indigo-400">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black uppercase tracking-tight">Prosedür Modülü</h1>
              <p className="text-xs text-slate-400 mt-0.5">Şirketin operasyonel hafızasını yönetin, okundu takibini yapın.</p>
            </div>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          {/* Company Selector for Super Admin in Header */}
          {user?.role === "SUPER_ADMIN" && (
            <div className="flex items-center gap-2 bg-slate-900 border border-white/5 rounded-2xl px-3 py-2 shrink-0">
              <Building2 className="w-4 h-4 text-indigo-400" />
              <select
                value={selectedTenantId}
                onChange={(e) => setSelectedTenantId(e.target.value)}
                className="bg-transparent border-none text-xs font-black uppercase tracking-wider text-slate-300 focus:outline-none cursor-pointer pr-8 select-none py-1"
              >
                <option value="" className="bg-slate-900">-- Şirket Seçin --</option>
                {tenants.map((t) => (
                  <option key={t.id} value={t.id} className="bg-slate-900">
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {isWriter && (
            <button
              onClick={openCreateDrawer}
              disabled={user?.role === "SUPER_ADMIN" && !selectedTenantId}
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition-all shadow-lg ${
                user?.role === "SUPER_ADMIN" && !selectedTenantId
                  ? "bg-slate-800 text-slate-500 cursor-not-allowed border border-white/5 shadow-none"
                  : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30"
              }`}
            >
              <Plus className="w-4 h-4" /> Prosedür Oluştur
            </button>
          )}
          {isManager && (
            <button
              onClick={() => setCategoryModalOpen(true)}
              disabled={user?.role === "SUPER_ADMIN" && !selectedTenantId}
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-3 border rounded-2xl text-xs font-black uppercase tracking-wider transition-all ${
                user?.role === "SUPER_ADMIN" && !selectedTenantId
                  ? "bg-slate-800/50 text-slate-500 border-white/5 cursor-not-allowed"
                  : "bg-white/5 hover:bg-white/10 border-white/10 text-white"
              }`}
            >
              <Settings className="w-4 h-4" /> Kategoriler
            </button>
          )}
        </div>
      </div>
      {/* Tabs */}
      <div className="flex gap-2 border-b border-white/5 overflow-x-auto pb-px scrollbar-hide shrink-0">
        {[
          { id: "dashboard", label: "Dashboard", icon: Activity, visible: true },
          { id: "all", label: "Tüm Prosedürler", icon: FileText, visible: true },
          { id: "mandatory", label: `Zorunlu Okumalar (${dashboardStats.unreadMandatory})`, icon: AlertTriangle, visible: true },
          { id: "drafts", label: "Taslaklar", icon: Archive, visible: isWriter },
          { id: "reports", label: "Raporlar", icon: FileSpreadsheet, visible: isManager },
          { id: "matrix", label: "Yetki Matrisi", icon: ShieldCheck, visible: isManager },
          { id: "templates", label: "Şablonlar", icon: HelpCircle, visible: true }
        ].filter(t => t.visible).map(t => (
          <button
            key={t.id}
            onClick={() => {
              setActiveTab(t.id);
              setSelectedStatFilter(null); // Clear selected stats sub-filter when tab changes
            }}
            className={`flex items-center gap-2 px-4 py-3 font-bold text-xs uppercase tracking-wider border-b-2 transition-all whitespace-nowrap -mb-px ${
              activeTab === t.id && !selectedStatFilter
                ? "border-indigo-500 text-indigo-400 font-black bg-indigo-500/5 rounded-t-xl"
                : "border-transparent text-slate-400 hover:text-white"
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col gap-6">
        {user?.role === "SUPER_ADMIN" && !selectedTenantId ? (
          <div className="flex-1 flex flex-col items-center justify-center min-h-[450px] border border-white/5 bg-slate-900/10 rounded-3xl p-8 text-center backdrop-blur-md relative overflow-hidden animate-in fade-in duration-300">
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-transparent opacity-50" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
            
            <div className="relative z-10 flex flex-col items-center max-w-sm">
              <div className="p-5 bg-indigo-500/10 border border-indigo-500/20 rounded-3xl text-indigo-400 mb-6 shadow-inner animate-pulse">
                <Building2 className="w-12 h-12" />
              </div>
              <h3 className="text-xl font-black uppercase tracking-wider text-white">Şirket Seçimi Gerekli</h3>
              <p className="text-xs text-slate-400 mt-3 leading-relaxed">
                Süper Admin olarak prosedür, kategori, rapor veya yetki matrisi işlemlerini gerçekleştirmek için lütfen üst menüden bir şirket seçin.
              </p>
              <div className="mt-8 flex items-center gap-2 text-[10px] font-bold text-indigo-400 uppercase tracking-widest bg-indigo-500/5 border border-indigo-500/10 px-4 py-2 rounded-2xl">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-ping" />
                Seçim Bekleniyor
              </div>
            </div>
          </div>
        ) : (
          <>{/* Tab 1: Dashboard */}
        {activeTab === "dashboard" && (
          <div className="flex flex-col gap-6">
            {/* Quick Stats (Now Clickable) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div 
                onClick={() => setSelectedStatFilter("all")} 
                className={`p-5 bg-white/[0.02] border rounded-2xl cursor-pointer hover:border-indigo-500/40 hover:bg-white/[0.04] transition-all ${
                  selectedStatFilter === "all" ? "border-indigo-500/60 bg-indigo-500/5 shadow-inner" : "border-white/5"
                }`}
              >
                <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Tüm Prosedürler</div>
                <div className="text-3xl font-black mt-2 text-white">{dashboardStats.total}</div>
                <div className="text-[9px] text-slate-400 mt-1 uppercase">Toplam belge</div>
              </div>
              <div 
                onClick={() => setSelectedStatFilter("mandatory")} 
                className={`p-5 bg-white/[0.02] border rounded-2xl cursor-pointer hover:border-amber-500/40 hover:bg-white/[0.04] transition-all relative overflow-hidden group ${
                  selectedStatFilter === "mandatory" ? "border-amber-500/60 bg-amber-500/5 shadow-inner" : "border-white/5"
                }`}
              >
                <div className="absolute top-0 right-0 p-4 opacity-5 text-indigo-500">
                  <AlertTriangle className="w-16 h-16" />
                </div>
                <div className="text-[10px] font-black text-amber-500 uppercase tracking-widest flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span> Zorunlu Okumalarım
                </div>
                <div className="text-3xl font-black mt-2 text-amber-500">{dashboardStats.unreadMandatory}</div>
                <div className="text-[9px] text-slate-400 mt-1 uppercase">Okunması gereken</div>
              </div>
              <div 
                onClick={() => setSelectedStatFilter("published")} 
                className={`p-5 bg-white/[0.02] border rounded-2xl cursor-pointer hover:border-emerald-500/40 hover:bg-white/[0.04] transition-all ${
                  selectedStatFilter === "published" ? "border-emerald-500/60 bg-emerald-500/5 shadow-inner" : "border-white/5"
                }`}
              >
                <div className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Yayında Olanlar</div>
                <div className="text-3xl font-black mt-2 text-emerald-500">{dashboardStats.published}</div>
                <div className="text-[9px] text-slate-400 mt-1 uppercase">Aktif yürürlükte</div>
              </div>
              <div 
                onClick={() => setSelectedStatFilter("drafts")} 
                className={`p-5 bg-white/[0.02] border rounded-2xl cursor-pointer hover:border-slate-500/40 hover:bg-white/[0.04] transition-all ${
                  selectedStatFilter === "drafts" ? "border-slate-500/60 bg-slate-500/5 shadow-inner" : "border-white/5"
                }`}
              >
                <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Taslaklarım</div>
                <div className="text-3xl font-black mt-2 text-white">{dashboardStats.drafts}</div>
                <div className="text-[9px] text-slate-400 mt-1 uppercase">Hazırlık aşamasında</div>
              </div>
            </div>

            {/* If a stat filter is selected, render its corresponding detailed report table inline */}
            {selectedStatFilter ? (
              <div className="p-6 bg-white/[0.01] border border-white/5 rounded-3xl flex flex-col gap-4 animate-in slide-in-from-bottom duration-300">
                <div className="flex justify-between items-center border-b border-white/5 pb-3">
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-wider text-indigo-400">
                      {selectedStatFilter === "all" && "Tüm Prosedürler Raporu"}
                      {selectedStatFilter === "mandatory" && "Zorunlu Okumalar Raporu"}
                      {selectedStatFilter === "published" && "Yayındaki Prosedürler Raporu"}
                      {selectedStatFilter === "drafts" && "Taslaklar Raporu"}
                    </h3>
                    <p className="text-[10px] text-slate-500 mt-0.5">Seçilen kategoriye ait detaylı tablo ve durum bilgisi.</p>
                  </div>
                  
                  <button
                    onClick={() => setSelectedStatFilter(null)}
                    className="px-3.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1 text-slate-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" /> Raporu Kapat
                  </button>
                </div>
                
                <div className="w-full overflow-x-auto border border-white/5 rounded-2xl bg-slate-900/30">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-slate-900 border-b border-white/5 text-[10px] font-black uppercase text-slate-400">
                        <th className="p-4 text-left">Prosedür Başlığı</th>
                        <th className="p-4 text-left">Kategori</th>
                        <th className="p-4 text-left">Departman</th>
                        <th className="p-4 text-center">Sürüm</th>
                        <th className="p-4 text-center">Durum</th>
                        <th className="p-4 text-center">Okuma Durumum</th>
                        <th className="p-4 text-center">Okunma Oranı</th>
                        <th className="p-4 text-right">İşlem</th>
                      </tr>
                    </thead>
                    <tbody>
                      {procedures
                        .filter(p => {
                          if (selectedStatFilter === "all") return true;
                          if (selectedStatFilter === "mandatory") return p.isMandatory;
                          if (selectedStatFilter === "published") return p.status === "PUBLISHED" || p.status === "REVISED";
                          if (selectedStatFilter === "drafts") return p.status === "DRAFT";
                          return true;
                        })
                        .map((proc) => {
                          const hasRead = proc.reads?.length > 0 && proc.reads[0].isConfirmed;
                          const reportSum = reportsData?.readStatusSummary?.find((r: any) => r.id === proc.id);
                          const ratio = reportSum ? reportSum.ratio : (hasRead ? 100 : 0);

                          return (
                            <tr key={proc.id} className="border-b border-white/5 hover:bg-white/[0.01] text-xs text-slate-300">
                              <td className="p-4 font-bold uppercase text-white truncate max-w-[200px]" title={proc.title}>
                                {proc.title}
                              </td>
                              <td className="p-4">{proc.category?.name}</td>
                              <td className="p-4 uppercase text-[10px] font-bold">{proc.department || "Tümü"}</td>
                              <td className="p-4 text-center">V{proc.version}</td>
                              <td className="p-4 text-center">
                                <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${
                                  proc.status === "PUBLISHED" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" :
                                  proc.status === "REVISED" ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20" :
                                  proc.status === "DRAFT" ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" : "bg-slate-500/10 text-slate-400"
                                }`}>
                                  {proc.status}
                                </span>
                              </td>
                              <td className="p-4 text-center">
                                <span className={`px-2.5 py-0.5 rounded-full text-[8px] font-black uppercase ${
                                  hasRead ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                                }`}>
                                  {hasRead ? "OKUNDU" : "OKUNMADI"}
                                </span>
                              </td>
                              <td className="p-4 text-center">
                                <span className="font-black text-indigo-400">% {ratio}</span>
                              </td>
                              <td className="p-4 text-right">
                                <Link
                                  href={`/panel/procedures/${proc.id}`}
                                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[9px] font-black uppercase tracking-wider transition-all"
                                >
                                  Aç
                                </Link>
                              </td>
                            </tr>
                          );
                        })}
                      {procedures.filter(p => {
                        if (selectedStatFilter === "all") return true;
                        if (selectedStatFilter === "mandatory") return p.isMandatory;
                        if (selectedStatFilter === "published") return p.status === "PUBLISHED" || p.status === "REVISED";
                        if (selectedStatFilter === "drafts") return p.status === "DRAFT";
                        return true;
                      }).length === 0 && (
                        <tr>
                          <td colSpan={8} className="p-8 text-center text-slate-500">
                            Bu kategoriye ait herhangi bir prosedür bulunmamaktadır.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              /* Default Overview Dashboard Layout */
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - Outstanding Mandatory and Recent */}
                <div className="lg:col-span-2 flex flex-col gap-6">
                  {/* Mandatory Warning Banner */}
                  {dashboardStats.unreadMandatory > 0 && (
                    <div className="p-5 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center gap-4 animate-pulse">
                      <div className="p-3 bg-amber-500/20 rounded-xl text-amber-400 shrink-0">
                        <AlertTriangle className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-white uppercase tracking-tight">Bekleyen Zorunlu Okuma Göreviniz Var</h4>
                        <p className="text-xs text-slate-300 mt-0.5">Yönetim tarafından atanmış {dashboardStats.unreadMandatory} adet prosedürü henüz okumadınız. Süresi geçmeden incelemeniz rica olunur.</p>
                        <button onClick={() => setActiveTab("mandatory")} className="text-[10px] font-black text-amber-400 uppercase tracking-wider hover:underline mt-2 flex items-center gap-1">
                          Şimdi Oku <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Recently Updated Procedures */}
                  <div className="p-6 bg-white/[0.01] border border-white/5 rounded-3xl flex flex-col gap-4">
                    <div className="flex justify-between items-center border-b border-white/5 pb-3">
                      <h3 className="text-sm font-black uppercase tracking-wider text-slate-300">Son Güncellenen Prosedürler</h3>
                      <button onClick={() => setActiveTab("all")} className="text-[10px] font-black text-indigo-400 uppercase hover:underline">Tümünü Gör</button>
                    </div>
                    <div className="flex flex-col gap-3">
                      {procedures.slice(0, 5).map((proc) => (
                        <Link
                          href={`/panel/procedures/${proc.id}`}
                          key={proc.id}
                          className="p-4 bg-white/[0.01] hover:bg-white/[0.03] border border-white/5 hover:border-white/10 rounded-2xl flex justify-between items-center transition-all group"
                        >
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-indigo-500/5 text-indigo-400 rounded-lg group-hover:bg-indigo-500/10">
                              <FileText className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="text-xs font-bold text-white uppercase truncate max-w-[200px] sm:max-w-md">{proc.title}</div>
                              <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                                <span>V{proc.version}</span>
                                <span>•</span>
                                <span>{proc.category?.name}</span>
                                <span>•</span>
                                <span>{format(new Date(proc.updatedAt), "dd MMMM yyyy", { locale: tr })}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            {proc.isMandatory && (
                              <span className="px-2 py-0.5 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-md text-[8px] font-black uppercase">ZORUNLU</span>
                            )}
                            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:translate-x-0.5 transition-transform" />
                          </div>
                        </Link>
                      ))}
                      {procedures.length === 0 && (
                        <p className="text-xs text-slate-500 text-center py-6">Kayıtlı aktif prosedür bulunmamaktadır.</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Column - Expiring and Stats */}
                <div className="flex flex-col gap-6">
                  {/* Expiring Soon */}
                  <div className="p-6 bg-white/[0.01] border border-white/5 rounded-3xl flex flex-col gap-4">
                    <h3 className="text-sm font-black uppercase tracking-wider text-slate-300 border-b border-white/5 pb-3">Yaklaşan Yayından Kalkmalar</h3>
                    <div className="flex flex-col gap-3">
                      {procedures.filter(p => p.expiresAt).slice(0, 4).map((proc) => {
                        const daysLeft = Math.ceil((new Date(proc.expiresAt).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
                        return (
                          <div key={proc.id} className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl flex justify-between items-center">
                            <div>
                              <div className="text-xs font-bold text-white truncate max-w-[150px]">{proc.title}</div>
                              <div className="text-[9px] text-slate-400 mt-1">Son Tarih: {format(new Date(proc.expiresAt), "dd.MM.yyyy")}</div>
                            </div>
                            <span className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase ${
                              daysLeft <= 7 ? "bg-rose-500/15 text-rose-400 border border-rose-500/20" : "bg-slate-500/10 text-slate-400"
                            }`}>
                              {daysLeft} gün kaldı
                            </span>
                          </div>
                        );
                      })}
                      {procedures.filter(p => p.expiresAt).length === 0 && (
                        <p className="text-xs text-slate-500 text-center py-6">Yaklaşan yayından kalkma süresi bulunmuyor.</p>
                      )}
                    </div>
                  </div>

                  {/* Most Viewed / Read Rates */}
                  {isManager && reportsData && (
                    <div className="p-6 bg-white/[0.01] border border-white/5 rounded-3xl flex flex-col gap-4">
                      <h3 className="text-sm font-black uppercase tracking-wider text-slate-300 border-b border-white/5 pb-3">En Çok Okunan Prosedürler</h3>
                      <div className="flex flex-col gap-3">
                        {reportsData.mostViewed?.slice(0, 4).map((item: any) => (
                          <div key={item.id} className="p-3 bg-white/[0.01] border border-white/5 rounded-2xl flex justify-between items-center">
                            <div className="text-xs font-bold text-white truncate max-w-[150px] uppercase">{item.title}</div>
                            <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">{item.viewsCount} Görüntüleme</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: All Procedures */}
        {activeTab === "all" && (
          <div className="flex flex-col gap-6">
            {/* Filters Bar */}
            <div className="flex flex-col lg:flex-row gap-4 p-5 bg-white/[0.01] border border-white/5 rounded-2xl shrink-0">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Prosedür adı, içerik veya departman ara..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-slate-900 border border-white/5 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500/50"
                />
              </div>

              <div className="flex flex-col md:flex-row gap-3">
                <div className="w-full md:w-48 relative">
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full pl-4 pr-10 py-3 bg-slate-900 border border-white/5 rounded-xl text-xs text-slate-300 focus:outline-none appearance-none"
                  >
                    <option value="">Tüm Kategoriler</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                  <Filter className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                </div>

                <div className="w-full md:w-48 relative">
                  <select
                    value={selectedDepartment}
                    onChange={(e) => setSelectedDepartment(e.target.value)}
                    className="w-full pl-4 pr-10 py-3 bg-slate-900 border border-white/5 rounded-xl text-xs text-slate-300 focus:outline-none appearance-none"
                  >
                    <option value="">Tüm Departmanlar</option>
                    {allDepartments.map((dept) => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                  <Filter className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Grid list of procedures cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProcedures.filter(p => p.status !== "DRAFT" && p.status !== "ARCHIVED").map((proc) => {
                const hasRead = proc.reads?.length > 0 && proc.reads[0].isConfirmed;
                return (
                  <div
                    key={proc.id}
                    className="p-5 bg-white/[0.01] hover:bg-white/[0.02] border border-white/5 hover:border-white/10 rounded-2xl flex flex-col justify-between gap-4 transition-all"
                  >
                    <div>
                      {/* Badge Top */}
                      <div className="flex justify-between items-center gap-2">
                        <span className="px-2 py-0.5 bg-slate-500/10 text-slate-400 border border-white/5 rounded-md text-[9px] font-black uppercase">
                          {proc.category?.name}
                        </span>
                        
                        <div className="flex items-center gap-1.5">
                          {proc.isMandatory && (
                            <span className="px-2 py-0.5 bg-amber-500/15 text-amber-500 border border-amber-500/20 rounded-md text-[8px] font-black uppercase">ZORUNLU</span>
                          )}
                          <span className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase ${
                            hasRead ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20" : "bg-rose-500/15 text-rose-400 border border-rose-500/20"
                          }`}>
                            {hasRead ? "OKUNDU" : "OKUNMADI"}
                          </span>
                        </div>
                      </div>

                      {/* Title */}
                      <h4 className="text-sm font-black text-white uppercase mt-4 leading-snug line-clamp-2">
                        {proc.title}
                      </h4>
                      {proc.department && (
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1.5 flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-indigo-400" /> {proc.department}
                        </p>
                      )}
                    </div>

                    {/* Footer Info & Actions */}
                    <div className="border-t border-white/5 pt-3.5 mt-2 flex justify-between items-center">
                      <div className="flex flex-col">
                        <span className="text-[9px] text-slate-500 font-bold uppercase">Revizyon V{proc.version}</span>
                        <span className="text-[9px] text-slate-400 mt-0.5">
                          {format(new Date(proc.updatedAt), "dd.MM.yyyy")}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {isWriter && (
                          <button
                            onClick={() => openEditDrawer(proc)}
                            className="p-2 hover:bg-white/5 text-slate-400 hover:text-white rounded-lg transition-all"
                            title="Düzenle"
                          >
                            <FileEdit className="w-4 h-4" />
                          </button>
                        )}
                        {isWriter && (
                          <button
                            onClick={() => handleArchiveProcedure(proc.id)}
                            className="p-2 hover:bg-white/5 text-rose-400 hover:text-rose-300 rounded-lg transition-all"
                            title="Yayından Kaldır / Arşivle"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                        <Link
                          href={`/panel/procedures/${proc.id}`}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all shadow-md shadow-indigo-600/10"
                        >
                          Aç
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredProcedures.filter(p => p.status !== "DRAFT" && p.status !== "ARCHIVED").length === 0 && (
                <div className="col-span-full py-12 text-center text-slate-500 text-xs">
                  Arama kriterlerinize uyan yayında prosedür bulunamadı.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Mandatory Readings */}
        {activeTab === "mandatory" && (
          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-300 border-b border-white/5 pb-2">Okunması Zorunlu Prosedürler</h3>
            <div className="grid gap-3">
              {procedures.filter(p => p.isMandatory).map((proc) => {
                const hasRead = proc.reads?.length > 0 && proc.reads[0].isConfirmed;
                return (
                  <div
                    key={proc.id}
                    className="p-5 bg-white/[0.01] border border-white/5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 animate-stagger-item"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-md text-[8px] font-black uppercase">ZORUNLU OKUMA</span>
                        {proc.mandatoryDeadline && (
                          <span className="text-[10px] text-rose-400 font-bold">
                            Son Okuma: {format(new Date(proc.mandatoryDeadline), "dd.MM.yyyy")}
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-black text-white uppercase mt-2">{proc.title}</h4>
                      <div className="flex items-center gap-3 mt-1.5 text-[10px] text-slate-400">
                        <span>Kategori: {proc.category?.name}</span>
                        <span>•</span>
                        <span>Revizyon: V{proc.version}</span>
                        {proc.readTimeEstimate && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {Math.ceil(proc.readTimeEstimate / 60)} Dk</span>
                          </>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4 shrink-0">
                      <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider ${
                        hasRead ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/25" : "bg-amber-500/15 text-amber-500 border border-amber-500/25 animate-pulse"
                      }`}>
                        {hasRead ? "TAMAMLANDI" : "BEKLEYEN OKUMA"}
                      </span>
                      <Link
                        href={`/panel/procedures/${proc.id}`}
                        className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all"
                      >
                        Oku
                      </Link>
                    </div>
                  </div>
                );
              })}
              {procedures.filter(p => p.isMandatory).length === 0 && (
                <p className="text-xs text-slate-500 text-center py-8">Tanımlanmış zorunlu okuma göreviniz bulunmuyor.</p>
              )}
            </div>
          </div>
        )}

        {/* Tab 4: Drafts */}
        {activeTab === "drafts" && (
          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-300 border-b border-white/5 pb-2">Hazırlık Aşamasındaki Taslaklar</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {procedures.filter(p => p.status === "DRAFT").map((proc) => (
                <div key={proc.id} className="p-5 bg-white/[0.01] border border-white/5 rounded-2xl flex flex-col justify-between gap-4">
                  <div>
                    <span className="px-2 py-0.5 bg-slate-500/10 text-slate-400 border border-white/5 rounded-md text-[9px] font-black uppercase">
                      {proc.category?.name}
                    </span>
                    <h4 className="text-sm font-black text-white uppercase mt-3 leading-snug line-clamp-2">{proc.title}</h4>
                    {proc.department && (
                      <p className="text-[10px] text-slate-400 mt-1 uppercase font-bold">{proc.department}</p>
                    )}
                  </div>
                  
                  <div className="border-t border-white/5 pt-3.5 mt-2 flex justify-between items-center">
                    <span className="text-[9px] text-slate-500 uppercase font-bold">Oluşturma: {format(new Date(proc.createdAt), "dd.MM.yyyy")}</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEditDrawer(proc)}
                        className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white rounded-lg text-[10px] font-black uppercase tracking-wider transition-all"
                      >
                        Düzenle
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {procedures.filter(p => p.status === "DRAFT").length === 0 && (
                <p className="col-span-full text-xs text-slate-500 text-center py-8">Bekleyen taslağınız bulunmuyor.</p>
              )}
            </div>
          </div>
        )}

        {/* Tab 5: Reports */}
        {activeTab === "reports" && isManager && reportsData && (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Read Status Summary per Procedure */}
              <div className="p-6 bg-white/[0.01] border border-white/5 rounded-3xl flex flex-col gap-4 lg:col-span-2">
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-300 border-b border-white/5 pb-3">Prosedür Okunma Oranları</h3>
                <div className="flex flex-col gap-4">
                  {reportsData.readStatusSummary?.map((sum: any) => (
                    <div key={sum.id} className="p-5 bg-white/[0.01] border border-white/5 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div className="flex-1">
                        <div className="text-xs font-bold text-white uppercase">{sum.title}</div>
                        <div className="text-[10px] text-slate-400 mt-1">Departman: {sum.department || 'Tümü'}</div>
                      </div>
                      
                      {/* Bar graph */}
                      <div className="w-full md:w-64">
                        <div className="flex justify-between items-center mb-1 text-[10px] font-black uppercase">
                          <span className="text-indigo-400">% {sum.ratio} Okundu</span>
                          <span className="text-slate-400">{sum.readCount} / {sum.totalCount} Kullanıcı</span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-white/5">
                          <div 
                            className={`h-full rounded-full transition-all ${
                              sum.ratio >= 80 ? "bg-emerald-500" : sum.ratio >= 50 ? "bg-amber-500" : "bg-rose-500"
                            }`} 
                            style={{ width: `${sum.ratio}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  ))}
                  {(!reportsData.readStatusSummary || reportsData.readStatusSummary.length === 0) && (
                    <p className="text-xs text-slate-500 text-center py-6">Raporlanacak yayında prosedür yok.</p>
                  )}
                </div>
              </div>

              {/* Arşiv */}
              <div className="p-6 bg-white/[0.01] border border-white/5 rounded-3xl flex flex-col gap-4">
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-300 border-b border-white/5 pb-3">Arşivlenmiş & Yayından Kalkanlar</h3>
                <div className="flex flex-col gap-3">
                  {reportsData.archived?.map((item: any) => (
                    <div key={item.id} className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl flex justify-between items-center">
                      <div>
                        <div className="text-xs font-bold text-white truncate max-w-[180px] uppercase">{item.title}</div>
                        <div className="text-[9px] text-slate-500 mt-0.5">Yayından Kalkma: {item.expiresAt ? format(new Date(item.expiresAt), "dd.MM.yyyy") : format(new Date(item.updatedAt), "dd.MM.yyyy")}</div>
                      </div>
                      <span className="px-2 py-0.5 bg-slate-500/10 text-slate-400 border border-white/5 rounded-md text-[8px] font-black uppercase">
                        {item.status === "ARCHIVED" ? "ARŞİV" : "SÜRESİ DOLDU"}
                      </span>
                    </div>
                  ))}
                  {(!reportsData.archived || reportsData.archived.length === 0) && (
                    <p className="text-xs text-slate-500 text-center py-6">Kayıtlı arşiv veya süresi dolan prosedür bulunmamaktadır.</p>
                  )}
                </div>
              </div>

              {/* Audit logs */}
              <div className="p-6 bg-white/[0.01] border border-white/5 rounded-3xl flex flex-col gap-4">
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-300 border-b border-white/5 pb-3">Sistem Denetim Logları (Audit Log)</h3>
                <div className="flex flex-col gap-3 max-h-72 overflow-y-auto pr-1">
                  {procedures.flatMap(p => p.logs || []).slice(0, 10).map((log: any) => (
                    <div key={log.id} className="p-3 bg-white/[0.01] border border-white/5 rounded-xl text-[10px] flex flex-col gap-1">
                      <div className="flex justify-between items-center text-slate-400">
                        <span className="font-bold text-indigo-400 uppercase">{log.action}</span>
                        <span>{format(new Date(log.createdAt), "dd.MM.yyyy HH:mm")}</span>
                      </div>
                      <div className="text-slate-300">{log.details ? JSON.parse(log.details).changeLog || 'İşlem detayları kaydedildi.' : 'İşlem yapıldı.'}</div>
                    </div>
                  ))}
                  {procedures.flatMap(p => p.logs || []).length === 0 && (
                    <p className="text-xs text-slate-500 text-center py-6">Kayıtlı log kaydı bulunmamaktadır.</p>
                  )}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* Tab 6: Yetki Matrisi */}
        {activeTab === "matrix" && isManager && (
          <div className="flex flex-col gap-6 bg-slate-900/40 border border-white/5 rounded-3xl p-6 overflow-hidden relative">
            
            {/* Toast Message Notification */}
            {toastMessage && (
              <div className="absolute top-4 right-4 bg-emerald-500/90 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-2 shadow-lg z-50 animate-bounce">
                <Check className="w-4 h-4" />
                {toastMessage}
              </div>
            )}

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-5">
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-300">Yetkilendirme Matrisi</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Çalışanların hangi prosedürlere erişim (Okuma/Yazma) yetkisi olduğunu matris üzerinde yönetin.
                </p>
              </div>

              </div>

            {loading ? (
              <div className="flex items-center justify-center py-16">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
              </div>
            ) : (
              <>
                {/* Scrollable table container */}
                <div className="w-full overflow-x-auto border border-white/5 rounded-2xl bg-slate-950/20 shadow-2xl">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-slate-900 border-b border-white/5 text-[10px] font-black uppercase text-slate-400 select-none">
                        {/* Sticky Left Column for Employees */}
                        <th
                          style={{
                            width: (columnWidths["employee"] || 220) + "px",
                            minWidth: (columnWidths["employee"] || 220) + "px",
                            maxWidth: (columnWidths["employee"] || 220) + "px",
                            position: "relative"
                          }}
                          className="p-4 text-left sticky left-0 bg-slate-900 z-10 border-r border-white/5 shadow-[2px_0_5px_rgba(0,0,0,0.3)] group"
                        >
                          <span className="text-[11px] font-bold text-slate-300">Çalışan / Rol</span>
                          {/* Resize Handle */}
                          <div
                            onMouseDown={(e) => handleResizeMouseDown("employee", e)}
                            className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-indigo-500/50 bg-transparent transition-colors z-20"
                            style={{ width: "4px" }}
                          />
                        </th>

                        {/* Procedure Columns */}
                        {procedures.map((proc) => {
                          const isSorted = matrixSort?.procId === proc.id;
                          const width = columnWidths[proc.id] || 160;
                          return (
                            <th
                              key={proc.id}
                              style={{
                                width: width + "px",
                                minWidth: width + "px",
                                maxWidth: width + "px",
                                position: "relative"
                              }}
                              className="p-3 text-center border-r border-white/5 align-top group hover:bg-white/[0.02]"
                            >
                              <div className="flex flex-col items-center justify-between h-full gap-2 select-none">
                                <button
                                  onClick={() => handleColumnSort(proc.id)}
                                  className="text-left w-full text-xs font-bold text-slate-300 hover:text-white flex items-start justify-between gap-1"
                                  title="Yetkiye göre sıralamak için tıklayın"
                                >
                                  <span
                                    className="line-clamp-3 overflow-hidden text-[9px] uppercase leading-tight font-black text-center w-full animate-fade-in"
                                    style={{
                                      display: "-webkit-box",
                                      WebkitLineClamp: 3,
                                      WebkitBoxOrient: "vertical",
                                      maxHeight: "3.3em"
                                    }}
                                  >
                                    {proc.title}
                                  </span>
                                  <span className="shrink-0 mt-0.5 text-slate-500">
                                    {isSorted ? (
                                      matrixSort?.order === "asc" ? (
                                        <TrendingUp className="w-3.5 h-3.5 text-indigo-400 rotate-180" />
                                      ) : (
                                        <TrendingUp className="w-3.5 h-3.5 text-indigo-400" />
                                      )
                                    ) : (
                                      <Filter className="w-3.5 h-3.5 text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    )}
                                  </span>
                                </button>
                              </div>
                              {/* Resize Handle */}
                              <div
                                onMouseDown={(e) => handleResizeMouseDown(proc.id, e)}
                                className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-indigo-500/50 bg-transparent transition-colors z-20"
                                style={{ width: "4px" }}
                              />
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {/* Sort employees based on matrixSort */}
                      {(() => {
                        const sortedUsers = [...allUsers];
                        if (matrixSort) {
                          const { procId, order } = matrixSort;
                          const targetProc = procedures.find((p) => p.id === procId);
                          if (targetProc) {
                            sortedUsers.sort((a, b) => {
                              const valA = getEmpPermissionValue(a, targetProc);
                              const valB = getEmpPermissionValue(b, targetProc);
                              return order === "asc" ? valA - valB : valB - valA;
                            });
                          }
                        }

                        return sortedUsers.map((emp) => {
                          const empUserId = emp.userId;
                          const empRole = emp.user?.role || "EMPLOYEE";
                          const empDept = emp.department || "";
                          const empTitle = emp.title || "";
                          const isSystemAdmin = empRole === "SUPER_ADMIN" || empRole === "COMPANY_ADMIN" || empRole === "HR_ADMIN";

                          return (
                            <tr key={emp.id} className="border-b border-white/5 hover:bg-white/[0.01] text-xs text-slate-300">
                              {/* Employee sticky column */}
                              <td
                                className="p-3 sticky left-0 bg-slate-950/90 z-10 border-r border-white/5 font-bold shadow-[2px_0_5px_rgba(0,0,0,0.3)]"
                                style={{
                                  width: (columnWidths["employee"] || 220) + "px",
                                  minWidth: (columnWidths["employee"] || 220) + "px",
                                  maxWidth: (columnWidths["employee"] || 220) + "px"
                                }}
                              >
                                <div className="flex flex-col">
                                  <span className="text-slate-200 uppercase text-[11px] font-bold">
                                    {emp.firstName} {emp.lastName}
                                  </span>
                                  <span className="text-[9px] text-slate-500 mt-0.5 font-bold uppercase tracking-wider truncate">
                                    {empDept || "DEPARTMAN YOK"} • {empTitle || "UNVAN YOK"}
                                  </span>
                                </div>
                              </td>

                              {/* Permission cells */}
                              {procedures.map((proc) => {
                                const isAuthor = proc.authorId === empUserId;
                                const canWrite = isSystemAdmin || isAuthor;
                                const canRead = checkEmployeeReadAccess(emp, proc);
                                const isCellSaving = savingPermission === emp.id + "_" + proc.id;
                                const width = columnWidths[proc.id] || 160;

                                return (
                                  <td
                                    key={proc.id}
                                    style={{
                                      width: width + "px",
                                      minWidth: width + "px",
                                      maxWidth: width + "px"
                                    }}
                                    className={"p-3 text-center border-r border-white/5 transition-all select-none " + (
                                      !canWrite ? "cursor-pointer hover:bg-white/[0.04] active:scale-[0.98]" : ""
                                    )}
                                    onClick={() => !canWrite && handleCellClick(emp, proc)}
                                    title={
                                      canWrite
                                        ? "Yazarlar ve yöneticiler her zaman okuma/yazma yetkisine sahiptir."
                                        : "Okuma yetkisini değiştirmek için tıklayın."
                                    }
                                  >
                                    {isCellSaving ? (
                                      <div className="inline-flex items-center justify-center">
                                        <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-indigo-400"></div>
                                      </div>
                                    ) : canWrite ? (
                                      <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-lg text-[9px] font-black uppercase tracking-wider">
                                        YAZAR
                                      </span>
                                    ) : canRead ? (
                                      <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg text-[9px] font-black uppercase tracking-wider hover:bg-emerald-500/20 transition-colors">
                                        OKUR
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-lg text-[9px] font-black uppercase tracking-wider hover:bg-rose-500/20 transition-colors">
                                        KISITLI
                                      </span>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        });
                      })()}
                      {allUsers.length === 0 && (
                        <tr>
                          <td colSpan={procedures.length + 1} className="p-8 text-center text-slate-500">
                            Çalışan listesi yüklenemedi. Yetki matrisini görüntülemek için personel tanımlanmış olmalıdır.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* Tab 7: Templates */}
        {activeTab === "templates" && (
          <div className="flex flex-col gap-6">
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-300 border-b border-white/5 pb-2">Hazır Kurumsal Prosedür Şablonları</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {templates.map((tpl) => (
                <div key={tpl.id} className="p-6 bg-white/[0.01] border border-white/5 rounded-3xl flex flex-col justify-between gap-4">
                  <div>
                    <span className="px-2 py-0.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-md text-[9px] font-black uppercase">
                      {tpl.category}
                    </span>
                    <h4 className="text-sm font-black text-white uppercase mt-3 leading-snug">{tpl.name}</h4>
                    <div 
                      className="text-xs text-slate-400 mt-3 p-3 bg-slate-900/50 rounded-xl max-h-32 overflow-hidden border border-white/5"
                      dangerouslySetInnerHTML={{ __html: tpl.content }}
                    ></div>
                  </div>
                  
                  <div className="border-t border-white/5 pt-4 flex justify-end">
                    <button
                      onClick={() => handleUseTemplate(tpl)}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all"
                    >
                      Şablonu Kullan
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
          </>
        )}
      </div>

      {/* Category Settings Modal */}
      {categoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-slate-950 border border-white/10 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="p-6 border-b border-white/5 flex justify-between items-center">
              <h3 className="text-sm font-black uppercase tracking-wider text-white">Kategori Yönetimi</h3>
              <button onClick={() => setCategoryModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleAddCategory} className="p-6 flex flex-col gap-4">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Yeni Kategori Adı</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Bilgi Güvenliği"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-900 border border-white/5 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500/50"
                />
              </div>
              <button type="submit" className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-indigo-600/20">
                Ekle
              </button>
            </form>

            <div className="p-6 border-t border-white/5 flex flex-col gap-3">
              <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Mevcut Kategoriler</h4>
              <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
                {categories.map((cat) => (
                  <div key={cat.id} className="p-3 bg-white/[0.01] border border-white/5 rounded-xl flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-300 uppercase">{cat.name}</span>
                    <button
                      onClick={() => handleDeleteCategory(cat.id)}
                      className="p-1 hover:bg-white/5 text-rose-500 hover:text-rose-400 rounded-lg transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Drawer: Create / Edit Form */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm transition-opacity">
          {/* Form container slides from right */}
          <div className="w-full max-w-2xl bg-slate-950 border-l border-white/10 shadow-2xl flex flex-col h-screen overflow-hidden animate-in slide-in-from-right duration-300">
            {/* Drawer Header */}
            <div className="p-6 border-b border-white/5 flex justify-between items-center shrink-0">
              <h2 className="text-sm font-black uppercase tracking-wider text-white">
                {editingProcedure ? "Prosedürü Düzenle" : "Yeni Prosedür Oluştur"}
              </h2>
              <button onClick={() => setDrawerOpen(false)} className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/5">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Form */}
            <form onSubmit={handleSaveProcedure} className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
              <div className="grid grid-cols-2 gap-4">
                {/* Title */}
                <div className="col-span-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Prosedür Başlığı</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: KVKK Kapsamında Veri İmha Prosedürü"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-900 border border-white/5 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500/50"
                  />
                </div>

                {/* Category */}
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Kategori</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-900 border border-white/5 rounded-xl text-xs text-slate-300 focus:outline-none"
                    required
                  >
                    <option value="" disabled>Seçiniz</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                {/* Department */}
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Departman (Opsiyonel)</label>
                  <input
                    type="text"
                    placeholder="Örn: Bilgi Teknolojileri"
                    value={formDepartment}
                    onChange={(e) => setFormDepartment(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-900 border border-white/5 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500/50"
                  />
                </div>
              </div>

              {/* PDF Document Upload */}
              <div className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl flex flex-col gap-3">
                <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest block">PDF / Doküman Dosyası (İsteğe Bağlı)</label>
                
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    placeholder="Doküman URL veya yolu"
                    value={formFileUrl}
                    onChange={(e) => setFormFileUrl(e.target.value)}
                    className="flex-1 px-4 py-3 bg-slate-900 border border-white/5 rounded-xl text-xs text-slate-200 focus:outline-none"
                  />
                  
                  <label className="px-4 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold uppercase cursor-pointer shrink-0 transition-all flex items-center gap-1.5">
                    <Upload className="w-4 h-4" /> 
                    {uploading ? "Yükleniyor..." : "Dosya Seç"}
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={handleFileUpload}
                      className="hidden"
                      disabled={uploading}
                    />
                  </label>
                </div>
                <p className="text-[9px] text-slate-500">Doğrudan bilgisayarınızdan PDF yükleyebilir veya bir dosya linki yapıştırabilirsiniz.</p>
              </div>

              {/* Text Editor Content */}
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Prosedür Metni / İçeriği</label>
                <textarea
                  placeholder="Prosedür maddelerini ve yönergeleri buraya yazabilirsiniz (HTML/Markdown destekler)..."
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  className="w-full h-64 px-4 py-3 bg-slate-900 border border-white/5 rounded-xl text-xs text-slate-200 focus:outline-none font-mono resize-y"
                ></textarea>
              </div>

              {/* Read Time & Auto Expiry */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Okuma Süresi Hedefi (Saniye)</label>
                  <input
                    type="number"
                    value={formReadTimeEstimate}
                    onChange={(e) => setFormReadTimeEstimate(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-900 border border-white/5 rounded-xl text-xs text-slate-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Otomatik Yayından Kalkma (Opsiyonel)</label>
                  <input
                    type="date"
                    value={formExpiresAt}
                    onChange={(e) => setFormExpiresAt(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-900 border border-white/5 rounded-xl text-xs text-slate-300 focus:outline-none"
                  />
                </div>
              </div>

              {/* Mandatory reading configuration */}
              <div className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-black text-white uppercase">🚨 Okunması Zorunlu Prosedür</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">Tüm kullanıcılara dashboard uyarısı ve mail ile görev atanır.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formIsMandatory}
                      onChange={(e) => setFormIsMandatory(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-800 rounded-full peer peer-focus:ring-2 peer-focus:ring-indigo-500 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                  </label>
                </div>

                {formIsMandatory && (
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Zorunlu Okuma Son Tarihi</label>
                    <input
                      type="date"
                      value={formMandatoryDeadline}
                      onChange={(e) => setFormMandatoryDeadline(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-900 border border-white/5 rounded-xl text-xs text-slate-300 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Dynamic Permissions Settings */}
              <div className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl flex flex-col gap-4">
                <div>
                  <h4 className="text-xs font-black text-white uppercase">🔒 Okuma Yetkileri</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Bu prosedürü kimlerin görüntüleyebileceğini sınırlandırın (Boş bırakılırsa tüm şirket okuyabilir).</p>
                </div>

                {/* Target input list */}
                <div className="flex gap-3">
                  <select
                    value={permType}
                    onChange={(e) => setPermType(e.target.value)}
                    className="px-3 py-2.5 bg-slate-900 border border-white/5 rounded-xl text-xs text-slate-300 focus:outline-none shrink-0"
                  >
                    <option value="DEPARTMENT">Departman Bazlı</option>
                    <option value="ROLE">Rol Bazlı</option>
                    <option value="USER">Kullanıcı Bazlı</option>
                  </select>

                  <input
                    type="text"
                    placeholder={permType === "USER" ? "Kullanıcı ID veya E-posta" : "Örn: Muhasebe veya Yönetici"}
                    value={permTarget}
                    onChange={(e) => setPermTarget(e.target.value)}
                    className="flex-1 px-4 py-2.5 bg-slate-900 border border-white/5 rounded-xl text-xs text-slate-200 focus:outline-none"
                  />

                  <button
                    type="button"
                    onClick={addPermission}
                    className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl text-xs font-black uppercase tracking-wider shrink-0 transition-all"
                  >
                    Ekle
                  </button>
                </div>

                {/* Active permissions list */}
                <div className="flex flex-wrap gap-2">
                  {formPermissions.map((perm, idx) => (
                    <div key={idx} className="flex items-center gap-1.5 px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-full text-[10px] font-bold">
                      <span className="uppercase text-[8px] opacity-75 font-black">{perm.type}:</span>
                      <span>{perm.targetId}</span>
                      <button type="button" onClick={() => removePermission(idx)} className="text-slate-400 hover:text-white ml-1">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Self-referential relations */}
              <div className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl flex flex-col gap-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">İlgili İlişkili Prosedürler (Linkler)</label>
                <div className="grid grid-cols-1 gap-2 max-h-36 overflow-y-auto pr-1 border border-white/5 p-2 rounded-xl bg-slate-900/30">
                  {procedures.filter(p => p.id !== editingProcedure?.id).map((p) => {
                    const isChecked = formRelations.includes(p.id);
                    return (
                      <label key={p.id} className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer p-1 rounded hover:bg-white/5">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFormRelations([...formRelations, p.id]);
                            } else {
                              setFormRelations(formRelations.filter(r => r !== p.id));
                            }
                          }}
                          className="rounded text-indigo-600 focus:ring-0 focus:ring-offset-0"
                        />
                        <span className="truncate uppercase">{p.title}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Status Select */}
              <div className="grid grid-cols-2 gap-4 border-t border-white/5 pt-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Durum</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-900 border border-white/5 rounded-xl text-xs text-slate-300 focus:outline-none"
                  >
                    <option value="DRAFT">Taslak</option>
                    <option value="PUBLISHED">Yayında</option>
                    {editingProcedure && <option value="REVISED">Revize Edildi</option>}
                  </select>
                </div>

                {editingProcedure && (
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Revizyon Notu (Change Log)</label>
                    <input
                      type="text"
                      placeholder="Değişiklik sebebi/özeti"
                      value={formChangeLog}
                      onChange={(e) => setFormChangeLog(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-900 border border-white/5 rounded-xl text-xs text-slate-200 focus:outline-none"
                    />
                  </div>
                )}
              </div>
            </form>

            {/* Drawer Footer Actions */}
            <div className="p-6 border-t border-white/5 bg-slate-950 flex justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="px-5 py-3.5 bg-white/5 hover:bg-white/10 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition-all"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={handleSaveProcedure}
                className="px-6 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-indigo-600/20"
              >
                {editingProcedure ? "Değişiklikleri Kaydet" : "Prosedürü Kaydet"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
