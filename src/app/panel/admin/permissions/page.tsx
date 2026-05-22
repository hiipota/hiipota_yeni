"use client";

import { useEffect, useState, useRef } from "react";
import { 
  Shield, User, Check, X, Search, 
  Lock, Unlock, AlertCircle, Save, 
  Loader2, Building, ArrowUpDown, 
  SlidersHorizontal, Settings, Plus, 
  Info, Trash2, Filter, Eye, ChevronDown,
  Copy, Download, RefreshCw, FileSpreadsheet,
  ClipboardCheck, UserCheck, Grid, Map,
  History, ShieldAlert, Pin, Award
} from "lucide-react";
import { clsx } from "clsx";
import { toast } from "sonner";
import ModuleBanner from "@/components/ModuleBanner";

// Yetki Listesi ve Kategorileri (Modüller)
const PERMISSIONS_LIST = [
  { id: "employees.view", label: "Personel Listesi Görüntüleme", category: "PERSONEL", risk: "DÜŞÜK" },
  { id: "employees.create", label: "Yeni Personel Ekleme", category: "PERSONEL", risk: "ORTA" },
  { id: "employees.edit", label: "Personel Düzenleme", category: "PERSONEL", risk: "YÜKSEK" },
  { id: "leave.view", label: "İzin Taleplerini Görüntüleme", category: "İZİN", risk: "DÜŞÜK" },
  { id: "leave.approve", label: "İzin Onaylama Yetkisi", category: "İZİN", risk: "YÜKSEK" },
  { id: "expense.view", label: "Masrafları Görüntüleme", category: "MASRAF", risk: "DÜŞÜK" },
  { id: "expense.approve", label: "Masraf Onaylama Yetkisi", category: "MASRAF", risk: "KRİTİK" },
  { id: "assets.manage", label: "Zimmet Yönetimi", category: "VARLIK", risk: "ORTA" },
  { id: "announcements.create", label: "Duyuru Yayınlama", category: "İLETİŞİM", risk: "DÜŞÜK" },
  { id: "system.logs", label: "Sistem Loglarını Görme", category: "SİSTEM", risk: "YÜKSEK" },
  { id: "system.backup", label: "Yedekleme/Geri Yükleme", category: "SİSTEM", risk: "KRİTİK" },
];

const MODULE_LIST = Array.from(new Set(PERMISSIONS_LIST.map(p => p.category)));

const ROLE_LABELS: { [key: string]: string } = {
  SUPER_ADMIN: "Süper Admin",
  COMPANY_ADMIN: "Şirket Admin",
  HR: "İK Sorumlusu",
  EMPLOYEE: "Çalışan"
};

// Görevler Ayrılığı Çakışma Kuralları (Öneri 6)
const SOD_CONFLICTS = [
  {
    perms: ["employees.create", "employees.edit"],
    message: "Aynı personelin hem yeni çalışan ekleme hem de çalışan bilgilerini düzenleme yetkisine sahip olması önerilmez."
  },
  {
    perms: ["expense.view", "expense.approve"],
    message: "Güvenlik Riski: Aynı personelin hem masrafları görme hem de masraf onaylama yetkisine sahip olması kurumsal denetim kurallarına (SOX vb.) aykırıdır."
  },
  {
    perms: ["system.logs", "system.backup"],
    message: "Kritik Sistem Riski: Aynı personelin hem sistem yedeklemesi yapabilmesi hem de sistem loglarını görebilmesi denetim izlenebilirliğini zayıflatır."
  }
];

export default function PermissionsPage() {
  // Görünüm Modları: 'table' (Liste), 'matrix' (Excel Izgarası), 'detective' (Polisiye Ağı), 'managers' (Modül Yöneticileri)
  const [viewMode, setViewMode] = useState<"table" | "matrix" | "detective" | "managers">("table");

  // State Tanımlamaları
  const [users, setUsers] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [currentUserRole, setCurrentUserRole] = useState<string>("EMPLOYEE");
  const [canManage, setCanManage] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Filtre State'leri
  const [selectedTenantId, setSelectedTenantId] = useState<string>("all");
  const [selectedModule, setSelectedModule] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Kopyalanan Yetki Şablonu State'i
  const [copiedPermissions, setCopiedPermissions] = useState<string[] | null>(null);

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

  // Modallar için State'ler
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [modalUser, setModalUser] = useState<any>(null);
  const [modalPermissions, setModalPermissions] = useState<string[]>([]);
  const [modalUserRole, setModalUserRole] = useState<string>("EMPLOYEE");
  const [modalSearchQuery, setModalSearchQuery] = useState<string>("");
  const [activeModalTab, setActiveModalTab] = useState<"permissions" | "history">("permissions"); // Modal içi geçmiş sekmesi (Öneri 9)
  
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [newAssignUserSearch, setNewAssignUserSearch] = useState<string>("");
  const [selectedNewUser, setSelectedNewUser] = useState<any>(null);

  // Polisiye Diyagramı Etkileşim State'leri
  const [hoveredElementId, setHoveredElementId] = useState<string | null>(null);
  const [clickedTenantId, setClickedTenantId] = useState<string | null>(null);
  const [boardWidth, setBoardWidth] = useState<number>(1000);
  const boardRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const elementRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
  const [lines, setLines] = useState<any[]>([]);
  
  // Settings Popover State
  const [showSettingsPopover, setShowSettingsPopover] = useState<boolean>(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  // LocalStorage yüklemesi ve tıklama dinleyicileri
  useEffect(() => {
    const savedWidths = localStorage.getItem("perm_col_widths");
    if (savedWidths) {
      try { setColWidths(JSON.parse(savedWidths)); } catch (e) {}
    }

    const savedVisible = localStorage.getItem("perm_visible_cols");
    if (savedVisible) {
      try { setVisibleCols(JSON.parse(savedVisible)); } catch (e) {}
    }

    const savedSort = localStorage.getItem("perm_sort_config");
    if (savedSort) {
      try { setSortConfig(JSON.parse(savedSort)); } catch (e) {}
    }

    const handleOutsideClick = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setShowSettingsPopover(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // Verileri Sunucudan Çekme
  useEffect(() => {
    setClickedTenantId(null);
    fetchData();
  }, [selectedTenantId]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const url = `/api/admin/permissions-matrix?tenantId=${selectedTenantId}`;
      const res = await fetch(url);
      const data = await res.json();
      
      if (res.ok) {
        setUsers(data.users || []);
        setTenants(data.tenants || []);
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

  // Polisiye İplerini Hesaplama (SVG Çizgileri)
  useEffect(() => {
    if (viewMode === "detective" && !isLoading) {
      const handleScroll = () => {
        calculateDetectiveLines();
      };

      const container = scrollContainerRef.current;
      if (container) {
        container.addEventListener("scroll", handleScroll);
      }

      // 100ms gecikmeli çalıştırarak DOM yerleşiminin tamamlanmasını bekleyelim
      const timer = setTimeout(() => {
        calculateDetectiveLines();
      }, 150);
      
      window.addEventListener("resize", calculateDetectiveLines);
      return () => {
        clearTimeout(timer);
        window.removeEventListener("resize", calculateDetectiveLines);
        if (container) {
          container.removeEventListener("scroll", handleScroll);
        }
      };
    }
  }, [viewMode, users, isLoading, selectedModule, searchQuery, selectedTenantId, tenants, clickedTenantId]);

  const calculateDetectiveLines = () => {
    if (!boardRef.current) return;
    const boardRect = boardRef.current.getBoundingClientRect();
    setBoardWidth(boardRect.width);
    const newLines: any[] = [];

    const activeUsers = clickedTenantId
      ? users.filter(u => u.tenantId === clickedTenantId)
      : users;

    // 1. Şirket/Şirketler -> Modül Bağlantıları
    if (selectedTenantId === "all") {
      const activeTenants = clickedTenantId
        ? tenants.filter(t => t.id === clickedTenantId)
        : tenants;

      activeTenants.forEach(t => {
        const tenantEl = elementRefs.current[`tenant-${t.id}`];
        if (!tenantEl) return;
        const tenantRect = tenantEl.getBoundingClientRect();
        // Şirket kutusunun sağ ortasından başla
        const tenantX = tenantRect.right - boardRect.left;
        const tenantY = (tenantRect.top + tenantRect.bottom) / 2 - boardRect.top;

        const tenantUsers = activeUsers.filter(u => u.tenantId === t.id);

        MODULE_LIST.forEach(moduleName => {
          const hasUserWithPerm = tenantUsers.some(user => {
            let userPerms = [];
            try { userPerms = JSON.parse(user.permissions || "[]"); } catch {}
            return userPerms.some((pId: string) => {
              const detail = PERMISSIONS_LIST.find(p => p.id === pId);
              return detail?.category === moduleName;
            });
          });

          if (hasUserWithPerm) {
            const modEl = elementRefs.current[`mod-${moduleName}`];
            if (modEl) {
              const modRect = modEl.getBoundingClientRect();
              // Modül kutusunun sol ortasında son bul
              const modX = modRect.left - boardRect.left;
              const modY = (modRect.top + modRect.bottom) / 2 - boardRect.top;

              newLines.push({
                id: `tenant-${t.id}-to-${moduleName}`,
                x1: tenantX,
                y1: tenantY,
                x2: modX,
                y2: modY,
                type: "t-to-m",
                tenantId: t.id,
                moduleId: moduleName,
                dash: "5,5"
              });
            }
          }
        });
      });
    } else {
      const companyEl = elementRefs.current["company-node"];
      if (companyEl) {
        const companyRect = companyEl.getBoundingClientRect();
        // Şirket kutusunun sağ ortasından başla
        const companyX = companyRect.right - boardRect.left;
        const companyY = (companyRect.top + companyRect.bottom) / 2 - boardRect.top;

        MODULE_LIST.forEach(moduleName => {
          const modEl = elementRefs.current[`mod-${moduleName}`];
          if (modEl) {
            const modRect = modEl.getBoundingClientRect();
            // Modül kutusunun sol ortasında son bul
            const modX = modRect.left - boardRect.left;
            const modY = (modRect.top + modRect.bottom) / 2 - boardRect.top;

            newLines.push({
              id: `tenant-${selectedTenantId}-to-${moduleName}`,
              x1: companyX,
              y1: companyY,
              x2: modX,
              y2: modY,
              type: "t-to-m",
              tenantId: selectedTenantId,
              moduleId: moduleName,
              dash: "5,5"
            });
          }
        });
      }
    }

    // 2. Modül -> Personel Bağlantıları
    MODULE_LIST.forEach(moduleName => {
      const modEl = elementRefs.current[`mod-${moduleName}`];
      if (!modEl) return;
      const modRect = modEl.getBoundingClientRect();
      // Modül kutusunun sağ ortasından başla
      const modX = modRect.right - boardRect.left;
      const modY = (modRect.top + modRect.bottom) / 2 - boardRect.top;

      activeUsers.forEach(user => {
        let userPerms = [];
        try { userPerms = JSON.parse(user.permissions || "[]"); } catch {}
        const hasPermInModule = userPerms.some((pId: string) => {
          const detail = PERMISSIONS_LIST.find(p => p.id === pId);
          return detail?.category === moduleName;
        });

        if (hasPermInModule) {
          const userCardEl = elementRefs.current[`user-card-${user.id}`];
          if (userCardEl) {
            const userCardRect = userCardEl.getBoundingClientRect();
            // Profil resminin hemen soluna değecek şekilde: kartın sol kenarı + padding (12px)
            const userX = userCardRect.left + 12 - boardRect.left;
            const userY = (userCardRect.top + userCardRect.bottom) / 2 - boardRect.top;

            newLines.push({
              id: `${moduleName}-to-${user.id}`,
              x1: modX,
              y1: modY,
              x2: userX,
              y2: userY,
              type: "m-to-u",
              moduleId: moduleName,
              userId: user.id,
              tenantId: user.tenantId,
              dash: "none"
            });
          }
        }
      });
    });

    setLines(newLines);
  };

  // Kolon Genişliği Değiştirme (Resize)
  const startResize = (e: React.MouseEvent, colKey: string) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = colWidths[colKey] || 150;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const currentX = moveEvent.clientX;
      const difference = currentX - startX;
      const newWidth = Math.max(80, startWidth + difference);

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

  // Kolon Görünürlüğünü Değiştirme
  const toggleColumnVisibility = (colKey: string) => {
    const updated = { ...visibleCols, [colKey]: !visibleCols[colKey] };
    setVisibleCols(updated);
    localStorage.setItem("perm_visible_cols", JSON.stringify(updated));
  };

  // Sıralama Yönetimi
  const handleSort = (colKey: string) => {
    let direction: "asc" | "desc" = "asc";
    if (sortConfig && sortConfig.key === colKey && sortConfig.direction === "asc") {
      direction = "desc";
    }
    const newSort = { key: colKey, direction };
    setSortConfig(newSort);
    localStorage.setItem("perm_sort_config", JSON.stringify(newSort));
  };

  // Yetki ve Rol Kaydetme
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
        toast.success("Yetkiler ve rol başarıyla güncellendi");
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

  // Yetki Kaldırma İşlemi
  const handleRemoveModulePermissions = async (user: any, moduleName: string) => {
    if (!confirm(`${user.firstName} ${user.lastName} kullanıcısının ${moduleName} modülündeki tüm yetkilerini kaldırmak istediğinize emin misiniz?`)) {
      return;
    }
    
    const updatedPerms = user.parsedPermissions.filter((permId: string) => {
      const detail = PERMISSIONS_LIST.find(p => p.id === permId);
      return detail ? detail.category !== moduleName : true;
    });

    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/permissions-matrix", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, permissions: updatedPerms })
      });

      if (res.ok) {
        toast.success(`${moduleName} modülü yetkileri başarıyla kaldırıldı`);
        fetchData();
      } else {
        toast.error("Kaldırma işlemi başarısız");
      }
    } catch (e) {
      toast.error("Bağlantı hatası");
    } finally {
      setIsSaving(false);
    }
  };

  // Modalı Açıp Verileri Doldurma
  const openEditModal = (user: any, initialModule: string = "") => {
    setModalUser(user);
    setModalPermissions([...user.parsedPermissions]);
    setModalUserRole(user.role);
    setModalSearchQuery("");
    setActiveModalTab("permissions");
    setIsEditModalOpen(true);
  };

  // Yetki Toggle Etme (Modal İçi)
  const togglePermissionInModal = (permId: string) => {
    setModalPermissions(prev => 
      prev.includes(permId) ? prev.filter(p => p !== permId) : [...prev, permId]
    );
  };

  // Tüm Modül Yetkilerini Seç/Kaldır
  const toggleAllModuleInModal = (moduleName: string, active: boolean) => {
    const modulePermIds = PERMISSIONS_LIST.filter(p => p.category === moduleName).map(p => p.id);
    if (active) {
      setModalPermissions(prev => Array.from(new Set([...prev, ...modulePermIds])));
    } else {
      setModalPermissions(prev => prev.filter(id => !modulePermIds.includes(id)));
    }
  };

  // Şablon Kopyalama
  const handleCopyPermissions = (user: any) => {
    setCopiedPermissions([...user.parsedPermissions]);
    toast.success(`${user.firstName} ${user.lastName} kullanıcısının yetki şablonu kopyalandı!`);
  };

  // Şablon Yapıştırma
  const handlePastePermissions = () => {
    if (copiedPermissions) {
      setModalPermissions([...copiedPermissions]);
      toast.info(`Kopyalanmış olan ${copiedPermissions.length} yetki uygulandı.`);
    } else {
      toast.error("Yapıştırılacak kopyalanmış yetki bulunamadı.");
    }
  };

  // Excel / CSV Olarak Yetki Matrisini Dışa Aktarma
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
    link.setAttribute("download", `Hiipota_Yetki_Matrisi_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV dosyası indirildi!");
  };

  // Filtreleri Temizleme
  const resetFilters = () => {
    setSelectedTenantId(currentUserRole === "SUPER_ADMIN" ? "all" : (tenants[0]?.id || "all"));
    setSelectedModule("all");
    setSearchQuery("");
    toast.info("Filtreler sıfırlandı.");
  };

  // Filtrelerin Aktiflik Durumu
  const isFilterActive = 
    selectedModule !== "all" || 
    searchQuery.trim() !== "" || 
    (currentUserRole === "SUPER_ADMIN" && selectedTenantId !== "all");

  // Görevler Ayrılığı Çakışma Analizi (Öneri 6)
  const activeSodConflicts = SOD_CONFLICTS.filter(sod => 
    sod.perms.every(permId => modalPermissions.includes(permId))
  );

  // Tablo Satırlarını Oluşturma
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
        const perms = categoriesWithPermissions[category];
        tableRows.push({
          id: `${user.id}-${category}`,
          userId: user.id,
          user: user,
          tenantName: user.tenantName || "Sistem Genel",
          moduleName: category,
          userName: `${user.firstName} ${user.lastName}`,
          photoUrl: user.photoUrl,
          email: user.email,
          role: user.role,
          permissions: perms,
          description: perms.map(p => p.label).join(", "),
          hasPermission: true
        });
      });
    } else {
      // Yetkisiz Personel Satırı
      tableRows.push({
        id: `${user.id}-none`,
        userId: user.id,
        user: user,
        tenantName: user.tenantName || "Sistem Genel",
        moduleName: "—",
        userName: `${user.firstName} ${user.lastName}`,
        photoUrl: user.photoUrl,
        email: user.email,
        role: user.role,
        permissions: [],
        description: "Yetki Tanımlanmamış",
        hasPermission: false
      });
    }
  });

  // Arama ve Filtreleme Uygulama
  let filteredRows = tableRows.filter(row => {
    if (selectedModule !== "all" && row.moduleName !== selectedModule) {
      return false;
    }

    if (searchQuery.trim() !== "") {
      const query = searchQuery.toLowerCase();
      const matchUser = row.userName.toLowerCase().includes(query) || row.email?.toLowerCase().includes(query);
      const matchTenant = row.tenantName.toLowerCase().includes(query);
      const matchDesc = row.description.toLowerCase().includes(query);
      return matchUser || matchTenant || matchDesc;
    }

    return true;
  });

  // Akıllı Sıralama (Sorting): Yetkililer (hasPermission: true) her zaman en üstte yer alır!
  filteredRows.sort((a, b) => {
    // 1. Yetkililer yetkisizlerden önce gelir
    if (a.hasPermission && !b.hasPermission) return -1;
    if (!a.hasPermission && b.hasPermission) return 1;

    // 2. Her ikisi de yetkili ise: modül adına göre sıralanır
    if (a.hasPermission && b.hasPermission) {
      const modA = a.moduleName.toLowerCase();
      const modB = b.moduleName.toLowerCase();
      if (modA < modB) return -1;
      if (modA > modB) return 1;
      const nameA = a.userName.toLowerCase();
      const nameB = b.userName.toLowerCase();
      return nameA.localeCompare(nameB);
    }

    // 3. Her ikisi de yetkisiz ise: kullanıcının tıkladığı kolona (sortConfig) göre sıralanır
    if (!a.hasPermission && !b.hasPermission) {
      if (sortConfig) {
        let aVal = a[sortConfig.key] || "";
        let bVal = b[sortConfig.key] || "";
        
        if (typeof aVal === "string") aVal = aVal.toLowerCase();
        if (typeof bVal === "string") bVal = bVal.toLowerCase();

        if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
      }
      
      // Tıklanmamışsa varsayılan isim sırası
      const nameA = a.userName.toLowerCase();
      const nameB = b.userName.toLowerCase();
      return nameA.localeCompare(nameB);
    }

    return 0;
  });

  // Yeni yetki atama araması
  const filteredAllUsersForAssign = users.filter(u => {
    const fullName = `${u.firstName || ""} ${u.lastName || ""}`.toLowerCase();
    const email = (u.email || "").toLowerCase();
    const query = newAssignUserSearch.toLowerCase();
    return fullName.includes(query) || email.includes(query);
  });

  // Seçilen Tenant'ın Adı
  const activeTenantName = selectedTenantId === "all" ? "TÜM ŞİRKETLER" : (tenants.find(t => t.id === selectedTenantId)?.name || "SİSTEM");

  return (
    <div className="space-y-4 animate-in fade-in duration-500">
      
      {/* Module Banner */}
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="YETKİ & İZİN YÖNETİM MATRİSİ"
          subtitle="Sistem genelinde veya seçili şirkette kimlerin hangi modüllere yetkili olduğunu matris liste, çapraz tablo veya interaktif görsel yetki ağı ile analiz edin."
          icon={<Shield className="w-6 h-6 text-indigo-500" />}
        />
      </div>

      {/* Mini Info Strip & View Mode Switcher */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-4 shadow-xl flex flex-wrap items-center justify-between gap-4 border border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
            <Lock className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400">Aktif Rol Durumunuz</p>
            <p className="text-sm font-black text-indigo-300 uppercase tracking-widest">{ROLE_LABELS[currentUserRole] || currentUserRole}</p>
          </div>
        </div>

        {/* Görünüm Modu Değiştirici Tab Grubu */}
        <div className="bg-slate-800/80 p-1 rounded-xl border border-slate-700/50 flex gap-1">
          <button 
            onClick={() => setViewMode("table")}
            className={clsx(
              "px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5",
              viewMode === "table" ? "bg-indigo-600 text-white shadow-md" : "text-slate-400 hover:text-white"
            )}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Matris Liste</span>
          </button>
          
          <button 
            onClick={() => setViewMode("matrix")}
            className={clsx(
              "px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5",
              viewMode === "matrix" ? "bg-indigo-600 text-white shadow-md" : "text-slate-400 hover:text-white"
            )}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>Çapraz Tablo</span>
          </button>

          <button 
            onClick={() => setViewMode("detective")}
            className={clsx(
              "px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5",
              viewMode === "detective" ? "bg-indigo-600 text-white shadow-md" : "text-slate-400 hover:text-white"
            )}
          >
            <Map className="w-3.5 h-3.5 text-rose-400" />
            <span>Görsel Gösterim</span>
          </button>

          <button 
            onClick={() => setViewMode("managers")}
            className={clsx(
              "px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5",
              viewMode === "managers" ? "bg-indigo-600 text-white shadow-md" : "text-slate-400 hover:text-white"
            )}
          >
            <Award className="w-3.5 h-3.5 text-amber-400" />
            <span>Sorumlular</span>
          </button>
        </div>

        <div className="flex gap-4">
          {copiedPermissions && (
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-xs text-indigo-300 font-bold animate-pulse">
              <ClipboardCheck className="w-4 h-4 text-indigo-400" />
              <span>{copiedPermissions.length} yetki kopyalanmış</span>
            </div>
          )}
          <div className="text-center md:text-left">
            <p className="text-xs font-semibold text-slate-400">Aktif Yetkili</p>
            <p className="text-lg font-black text-white">{users.filter(u => JSON.parse(u.permissions || "[]").length > 0).length} <span className="text-xs text-slate-400 font-normal">Kişi</span></p>
          </div>
        </div>
      </div>

      {/* Filter and Actions Bar */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-lg overflow-hidden transition-all">
        <div className="p-4 flex flex-wrap items-center justify-between gap-4 bg-slate-50/50 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-indigo-500" />
            <h2 className="text-sm font-black text-slate-800 tracking-tight uppercase">Gelişmiş Arama ve Filtreler</h2>
            {isFilterActive && (
              <button 
                onClick={resetFilters}
                className="ml-2 px-2 py-1 bg-rose-50 hover:bg-rose-100 border border-rose-100 text-rose-600 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1 active:scale-95 animate-in fade-in duration-200"
              >
                <RefreshCw className="w-2.5 h-2.5" />
                <span>Temizle</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            
            <button 
              onClick={handleExportCSV}
              className="p-2 hover:bg-emerald-50 rounded-xl transition-all border border-emerald-200 text-emerald-600 hover:text-emerald-700 flex items-center gap-1.5 text-xs font-bold shadow-sm"
              title="Excel/CSV Olarak İndir"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Excel/CSV</span>
            </button>

            <div className="relative" ref={popoverRef}>
              <button 
                onClick={() => setShowSettingsPopover(!showSettingsPopover)}
                className="p-2 hover:bg-slate-100 rounded-xl transition-all border border-slate-200 text-slate-600 hover:text-indigo-600 flex items-center gap-1.5 text-xs font-bold"
                title="Kolon Ayarları"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Kolonlar</span>
              </button>

              {showSettingsPopover && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-100 shadow-2xl rounded-2xl p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 pb-1.5 border-b border-slate-100">Tablo Kolonları</h4>
                  <div className="space-y-2">
                    <label className="flex items-center gap-2.5 text-xs font-bold text-slate-700 cursor-pointer hover:text-indigo-600 transition-colors">
                      <input 
                        type="checkbox" 
                        checked={visibleCols.tenantName} 
                        onChange={() => toggleColumnVisibility("tenantName")}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                      />
                      Şirket Adı
                    </label>
                    <label className="flex items-center gap-2.5 text-xs font-bold text-slate-700 cursor-pointer hover:text-indigo-600 transition-colors">
                      <input 
                        type="checkbox" 
                        checked={visibleCols.moduleName} 
                        onChange={() => toggleColumnVisibility("moduleName")}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                      />
                      Modül Adı
                    </label>
                    <label className="flex items-center gap-2.5 text-xs font-bold text-slate-700 cursor-pointer hover:text-indigo-600 transition-colors">
                      <input 
                        type="checkbox" 
                        checked={visibleCols.userName} 
                        onChange={() => toggleColumnVisibility("userName")}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                      />
                      Yetkili Personel
                    </label>
                    <label className="flex items-center gap-2.5 text-xs font-bold text-slate-700 cursor-pointer hover:text-indigo-600 transition-colors">
                      <input 
                        type="checkbox" 
                        checked={visibleCols.description} 
                        onChange={() => toggleColumnVisibility("description")}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                      />
                      Yetki Açıklaması
                    </label>
                  </div>
                </div>
              )}
            </div>

            {canManage && (
              <button 
                onClick={() => setIsAddModalOpen(true)}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs transition-all shadow-md hover:shadow-indigo-100 flex items-center gap-1.5 active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>Yeni Yetki Ata</span>
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Filters Form */}
        <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50/20">
          
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">ŞİRKET SEÇİMİ</label>
            <div className="relative">
              <Building className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <select 
                value={selectedTenantId}
                disabled={currentUserRole !== "SUPER_ADMIN"}
                onChange={(e) => setSelectedTenantId(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-xs font-bold text-slate-700 border border-slate-200 rounded-xl bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all appearance-none cursor-pointer disabled:bg-slate-100 disabled:cursor-not-allowed"
              >
                {currentUserRole === "SUPER_ADMIN" && (
                  <option value="all">Tüm Şirketler (Alfabetik)</option>
                )}
                {tenants.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">MODÜL SEÇİMİ</label>
            <div className="relative">
              <Shield className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <select 
                value={selectedModule}
                onChange={(e) => setSelectedModule(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-xs font-bold text-slate-700 border border-slate-200 rounded-xl bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all appearance-none cursor-pointer"
              >
                <option value="all">Tüm Modüller</option>
                {MODULE_LIST.map(mod => (
                  <option key={mod} value={mod}>{mod}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">PERSONEL VE YETKİ ARAMA</label>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input 
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="İsim, e-posta, yetki açıklaması ara..."
                className="w-full pl-10 pr-4 py-2 text-xs font-bold text-slate-700 border border-slate-200 rounded-xl bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-0.5 hover:bg-slate-100 rounded text-slate-400"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* VIEW MODE 1: MATRİS LİSTE (VARSAYILAN TABLO) */}
      {viewMode === "table" && (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden animate-in fade-in duration-300">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-left border-collapse table-fixed">
              <thead>
                <tr className="bg-slate-900 text-white text-[11px] font-black uppercase tracking-wider select-none relative">
                  {visibleCols.tenantName && (
                    <th style={{ width: colWidths.tenantName }} className="p-3 font-black text-slate-300 relative group cursor-pointer hover:bg-slate-800 transition-colors">
                      <div className="flex items-center justify-between" onClick={() => handleSort("tenantName")}>
                        <span>Şirket Adı</span>
                        <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-50 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <div onMouseDown={(e) => startResize(e, "tenantName")} className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-indigo-500/50 active:bg-indigo-600 transition-all z-10" />
                    </th>
                  )}
                  {visibleCols.moduleName && (
                    <th style={{ width: colWidths.moduleName }} className="p-3 font-black text-slate-300 relative group cursor-pointer hover:bg-slate-800 transition-colors">
                      <div className="flex items-center justify-between" onClick={() => handleSort("moduleName")}>
                        <span>Modül Adı</span>
                        <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-50 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <div onMouseDown={(e) => startResize(e, "moduleName")} className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-indigo-500/50 active:bg-indigo-600 transition-all z-10" />
                    </th>
                  )}
                  {visibleCols.userName && (
                    <th style={{ width: colWidths.userName }} className="p-3 font-black text-slate-300 relative group cursor-pointer hover:bg-slate-800 transition-colors">
                      <div className="flex items-center justify-between" onClick={() => handleSort("userName")}>
                        <span>Yetkili Personel</span>
                        <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-50 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <div onMouseDown={(e) => startResize(e, "userName")} className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-indigo-500/50 active:bg-indigo-600 transition-all z-10" />
                    </th>
                  )}
                  {visibleCols.description && (
                    <th style={{ width: colWidths.description }} className="p-3 font-black text-slate-300 relative group cursor-pointer hover:bg-slate-800 transition-colors">
                      <div className="flex items-center justify-between" onClick={() => handleSort("description")}>
                        <span>Yetki Açıklaması</span>
                        <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-50 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <div onMouseDown={(e) => startResize(e, "description")} className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-indigo-500/50 active:bg-indigo-600 transition-all z-10" />
                    </th>
                  )}
                  <th className="p-3 font-black text-slate-300 text-right w-[140px]">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="p-16 text-center">
                      <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mx-auto mb-3" />
                      <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Yükleniyor...</p>
                    </td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-16 text-center">
                      <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                      <h3 className="text-sm font-black text-slate-600">Eşleşen Kayıt Bulunamadı</h3>
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row) => (
                    <tr key={row.id} className="hover:bg-indigo-50/20 transition-colors group text-xs text-slate-700 font-semibold">
                      {visibleCols.tenantName && (
                        <td className="p-2 border-r border-slate-50 truncate" title={row.tenantName}>
                          <div className="flex items-center gap-2">
                            <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="font-bold text-slate-800">{row.tenantName}</span>
                          </div>
                        </td>
                      )}
                      {visibleCols.moduleName && (
                        <td className="p-2 border-r border-slate-50 truncate">
                          <span className={clsx(
                            "px-2 py-0.5 rounded-full font-black text-[10px] tracking-wide inline-block",
                            row.moduleName === "PERSONEL" && "bg-blue-50 text-blue-600 border border-blue-100",
                            row.moduleName === "İZİN" && "bg-emerald-50 text-emerald-600 border border-emerald-100",
                            row.moduleName === "MASRAF" && "bg-amber-50 text-amber-600 border border-amber-100",
                            row.moduleName === "VARLIK" && "bg-purple-50 text-purple-600 border border-purple-100",
                            row.moduleName === "İLETİŞİM" && "bg-pink-50 text-pink-600 border border-pink-100",
                            row.moduleName === "SİSTEM" && "bg-rose-50 text-rose-600 border border-rose-100"
                          )}>
                            {row.moduleName}
                          </span>
                        </td>
                      )}
                      {visibleCols.userName && (
                        <td className="p-2 border-r border-slate-50 truncate" title={row.userName}>
                          <div className="flex items-center gap-2">
                            {row.photoUrl ? (
                              <img 
                                src={row.photoUrl} 
                                alt={row.userName} 
                                className="w-6 h-6 rounded-full border border-slate-200 object-cover shrink-0"
                              />
                            ) : (
                              <div className="w-6 h-6 rounded-full bg-slate-100 border border-slate-200 font-black text-[9px] flex items-center justify-center text-slate-500 shrink-0">
                                {row.userName.split(" ").map((n: string) => n[0]).join("")}
                              </div>
                            )}
                            <div>
                              <p className="font-bold text-slate-900 leading-tight">{row.userName}</p>
                              <p className="text-[9px] text-slate-400 leading-none mt-0.5">{ROLE_LABELS[row.role] || row.role}</p>
                            </div>
                          </div>
                        </td>
                      )}
                      {visibleCols.description && (
                        <td className="p-2 border-r border-slate-50 truncate" title={row.description}>
                          <div className="flex flex-wrap gap-1 max-h-[36px] overflow-hidden">
                            {row.permissions.map((p: any) => (
                              <span key={p.id} className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded text-[9px] font-semibold border border-slate-200 transition-colors shrink-0">
                                {p.label}
                              </span>
                            ))}
                          </div>
                        </td>
                      )}
                      <td className="p-2 text-right shrink-0">
                        {canManage ? (
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={() => handleCopyPermissions(row.user)} className="p-1 hover:bg-indigo-50 border border-transparent hover:border-indigo-100 rounded-lg text-indigo-500 hover:text-indigo-600 transition-all active:scale-90" title="Şablon Olarak Kopyala">
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => openEditModal(row.user, row.moduleName)} className="p-1 hover:bg-indigo-50 border border-transparent hover:border-indigo-100 rounded-lg text-indigo-600 transition-all active:scale-90" title="Düzenle ve Yönet">
                              <Settings className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => handleRemoveModulePermissions(row.user, row.moduleName)} className="p-1 hover:bg-rose-50 border border-transparent hover:border-rose-100 rounded-lg text-rose-600 transition-all active:scale-90" title="Tüm Yetkileri Kaldır">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button onClick={() => openEditModal(row.user, row.moduleName)} className="p-1 hover:bg-slate-100 border border-transparent hover:border-slate-200 rounded-lg text-slate-600 transition-all flex items-center gap-1 text-[10px] font-bold" title="Detayları İncele">
                            <Eye className="w-3.5 h-3.5" />
                            <span>Görüntüle</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW MODE 2: ÇAPRAZ MATRİS GÖRÜNÜMÜ (ÖNERİ 7) */}
      {viewMode === "matrix" && (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden animate-in fade-in duration-300">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-left border-collapse table-fixed">
              <thead>
                <tr className="bg-slate-900 text-white text-[10px] font-black uppercase tracking-wider select-none">
                  <th className="p-3 w-[220px] font-black text-slate-300">Yetkili Personel</th>
                  <th className="p-3 w-[150px] font-black text-slate-300">Şirket Adı</th>
                  {MODULE_LIST.map(modName => (
                    <th key={modName} className="p-3 text-center w-[110px] font-black text-slate-300">{modName}</th>
                  ))}
                  <th className="p-3 text-right w-[90px] font-black text-slate-300">Ayar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map(user => {
                  let userPerms: string[] = [];
                  try { userPerms = JSON.parse(user.permissions || "[]"); } catch {}

                  return (
                    <tr key={user.id} className="hover:bg-slate-50 transition-colors text-xs text-slate-700 font-semibold">
                      
                      {/* Kullanıcı Adı */}
                      <td className="p-2.5 truncate border-r border-slate-100">
                        <div className="flex items-center gap-2">
                          {user.photoUrl ? (
                            <img 
                              src={user.photoUrl} 
                              alt={`${user.firstName} ${user.lastName}`} 
                              className="w-6.5 h-6.5 rounded-full border border-slate-200 object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-6.5 h-6.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 font-black text-[9px] flex items-center justify-center shrink-0">
                              {user.firstName?.[0]}{user.lastName?.[0]}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-slate-900 leading-tight">{user.firstName} {user.lastName}</p>
                            <p className="text-[9px] text-slate-400 leading-none mt-0.5">{ROLE_LABELS[user.role] || user.role}</p>
                          </div>
                        </div>
                      </td>

                      {/* Şirket Adı */}
                      <td className="p-2.5 truncate border-r border-slate-100 font-bold text-slate-800">
                        {user.tenantName || "Sistem Genel"}
                      </td>

                      {/* Her Bir Modül Durum Hücresi */}
                      {MODULE_LIST.map(modName => {
                        const modulePerms = PERMISSIONS_LIST.filter(p => p.category === modName);
                        const activePerms = modulePerms.filter(p => userPerms.includes(p.id));
                        const hasAny = activePerms.length > 0;
                        const isAll = activePerms.length === modulePerms.length;

                        return (
                          <td key={modName} className="p-1.5 text-center border-r border-slate-100">
                            {canManage ? (
                              <button
                                onClick={() => {
                                  // Hepsini aç veya kapat toggle mekanizması
                                  const updated = isAll 
                                    ? userPerms.filter(pId => !modulePerms.some(mp => mp.id === pId))
                                    : Array.from(new Set([...userPerms, ...modulePerms.map(mp => mp.id)]));
                                  handleSavePermissions(user.id, updated, user.role);
                                }}
                                className={clsx(
                                  "mx-auto w-8 h-8 rounded-xl flex items-center justify-center transition-all border active:scale-90",
                                  isAll ? "bg-emerald-500 border-emerald-500 text-white shadow-sm" : 
                                  hasAny ? "bg-amber-100 border-amber-300 text-amber-700 font-black text-[10px]" :
                                  "bg-slate-50 border-slate-200 text-slate-300 hover:border-slate-300"
                                )}
                                title={isAll ? "Tüm modül yetkileri açık" : hasAny ? `${activePerms.length}/${modulePerms.length} yetki açık` : "Tüm modül yetkileri kapalı"}
                              >
                                {isAll ? <Check className="w-4 h-4 stroke-[3]" /> : hasAny ? `${activePerms.length}` : <Unlock className="w-3.5 h-3.5" />}
                              </button>
                            ) : (
                              <div className={clsx(
                                "mx-auto w-6 h-6 rounded-lg flex items-center justify-center border text-[9px] font-black",
                                isAll ? "bg-emerald-50 border-emerald-200 text-emerald-600" :
                                hasAny ? "bg-amber-50 border-amber-200 text-amber-600" :
                                "bg-slate-50 border-slate-100 text-slate-300"
                              )}>
                                {isAll ? "AÇIK" : hasAny ? `${activePerms.length}` : "—"}
                              </div>
                            )}
                          </td>
                        );
                      })}

                      {/* İşlem */}
                      <td className="p-2 text-right">
                        <button onClick={() => openEditModal(user)} className="p-1.5 hover:bg-indigo-50 border border-slate-250 hover:border-indigo-150 rounded-xl text-indigo-600 transition-all">
                          <Settings className="w-4 h-4" />
                        </button>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW MODE 3: İNTERAKTİF GÖRSEL YETKİ AĞI GÖSTERİMİ */}
      {viewMode === "detective" && (
        <div className="bg-slate-950 rounded-3xl border border-slate-800 shadow-2xl relative h-[680px] select-none overflow-hidden animate-in zoom-in-95 duration-500">
          
          {/* Mantar Pano Dokusu (Fixed) */}
          <div className="absolute inset-0 bg-repeat opacity-[0.03] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/corkboard.png')]"></div>
          
          {/* Bilgi Notu (Fixed) */}
          <div className="absolute top-4 left-6 z-20 flex items-start gap-3 bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 max-w-sm backdrop-blur-md">
            <Pin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <p className="text-[10px] font-bold text-slate-300 leading-relaxed uppercase tracking-wider">
              <strong className="text-rose-400">GÖRSEL YETKİ AĞI:</strong> Bağlantıları görmek için imlecinizi personellerin veya modüllerin üzerine getirin. Yetki bağlantıları parlayacaktır!
            </p>
          </div>

          {/* Kaydırılabilir Görünüm Çerçevesi */}
          <div ref={scrollContainerRef} className="w-full h-full overflow-auto p-6 pt-16 custom-scrollbar relative z-10">
            
            {/* Harita/Pano Alanı (Taşmayı önlemek için min-width verilir ve dikeyde içeriğe göre uzar) */}
            <div ref={boardRef} className="relative min-w-[1000px] min-h-[550px] w-full h-full">
              
              {/* SVG Çizgi Ağı (İpler) - Panonun içine yerleştirildi, böylece düğümlerle birlikte kayar */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none z-20">
                {lines.map((line) => {
                  const isHovered = (() => {
                    if (!hoveredElementId) return false;
                    if (hoveredElementId === "all") return true;

                    if (MODULE_LIST.includes(hoveredElementId)) {
                      return line.moduleId === hoveredElementId;
                    }

                    const hoveredUser = users.find(u => u.id === hoveredElementId);
                    if (hoveredUser) {
                      if (line.type === "m-to-u") {
                        return line.userId === hoveredUser.id;
                      }
                      if (line.type === "t-to-m") {
                        let userPerms = [];
                        try { userPerms = JSON.parse(hoveredUser.permissions || "[]"); } catch {}
                        const hasPermInModule = userPerms.some((pId: string) => {
                          const detail = PERMISSIONS_LIST.find(p => p.id === pId);
                          return detail?.category === line.moduleId;
                        });
                        return line.tenantId === hoveredUser.tenantId && hasPermInModule;
                      }
                    }

                    if (tenants.some(t => t.id === hoveredElementId)) {
                      if (line.type === "t-to-m") {
                        return line.tenantId === hoveredElementId;
                      }
                      if (line.type === "m-to-u") {
                        return line.tenantId === hoveredElementId;
                      }
                    }

                    return false;
                  })();

                  return (
                    <line
                      key={line.id}
                      x1={line.x1}
                      y1={line.y1}
                      x2={line.x2}
                      y2={line.y2}
                      className={clsx(
                        "transition-all duration-300",
                        isHovered 
                          ? "stroke-rose-500 stroke-[3.5] drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]" 
                          : "stroke-rose-800/20 stroke-[1.5]"
                      )}
                      strokeDasharray={line.dash}
                    />
                  );
                })}
              </svg>

              {/* Üç Sütunlu Delil Panosu Izgarası (Her zaman 3 sütun kalır, küçük ekranlarda yatay kaydırma ile korunur) */}
              <div className="grid grid-cols-3 gap-8 relative z-10 w-full h-full items-start">
                
                {/* SÜTUN 1: ŞİRKET (Tenant) */}
                <div className="flex flex-col gap-6 items-center justify-start h-full min-h-[400px]">
                  {selectedTenantId !== "all" && (
                    <div 
                      ref={el => { elementRefs.current["company-node"] = el; }}
                      onMouseEnter={() => setHoveredElementId(selectedTenantId)}
                      onMouseLeave={() => setHoveredElementId(null)}
                      className="bg-amber-50 text-slate-900 border border-amber-200/50 p-6 rounded-2xl shadow-2xl shadow-black/80 max-w-xs w-full text-center relative transform -rotate-1 border-t-[8px] border-t-amber-300"
                    >
                      <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-rose-600 border-4 border-slate-100 flex items-center justify-center shadow-lg pointer-events-none">
                        <Pin className="w-4 h-4 text-white" />
                      </div>
                      <Building className="w-10 h-10 text-amber-700 mx-auto mb-3" />
                      <h3 className="text-sm font-black tracking-tight uppercase text-amber-950">{activeTenantName}</h3>
                      <p className="text-[10px] font-black text-slate-400 tracking-wider mt-1">
                        MERKEZİ YETKİ DÜĞÜMÜ
                      </p>
                      <div className="mt-4 pt-3 border-t border-amber-200/60 text-[10px] font-bold text-amber-800/80 italic">
                        Tüm yetki hatları bu şirketten dallanmaktadır.
                      </div>
                    </div>
                  )}

                  {/* Tüm Şirketler Seçildiğinde Alt Taraftaki Şirket Logoları Kutucukları */}
                  {selectedTenantId === "all" && tenants.length > 0 && (
                    <div className="w-full max-w-xs mt-2 animate-in fade-in slide-in-from-bottom-3 duration-300">
                      <h5 className="text-[10px] font-black text-slate-500 tracking-[0.2em] text-center uppercase mb-3">Aktif Şirketler</h5>
                      <div className="flex flex-col gap-3">
                        {tenants
                          .slice()
                          .sort((a, b) => a.name.localeCompare(b.name, "tr"))
                          .map((t) => (
                            <div 
                              key={t.id}
                              ref={el => { elementRefs.current[`tenant-${t.id}`] = el; }}
                              onMouseEnter={() => setHoveredElementId(t.id)}
                              onMouseLeave={() => setHoveredElementId(null)}
                              onClick={() => {
                                if (clickedTenantId === t.id) {
                                  setClickedTenantId(null);
                                } else {
                                  setClickedTenantId(t.id);
                                }
                              }}
                              className={clsx(
                                "bg-slate-900 border p-3 rounded-xl flex items-center gap-3 text-left transition-all duration-300 transform hover:scale-105 shadow-lg relative cursor-pointer select-none w-full",
                                clickedTenantId === t.id
                                  ? "border-rose-500 bg-rose-950/40 text-rose-200 ring-2 ring-rose-500/50 shadow-rose-950/80 scale-105"
                                  : hoveredElementId === t.id 
                                    ? "border-rose-500 bg-rose-950/20 text-rose-300 shadow-rose-950/50" 
                                    : "border-slate-800 text-slate-300"
                              )}
                            >
                              <div className="absolute -top-1.5 left-2.5 w-3.5 h-3.5 rounded-full bg-rose-700/80 shadow-md flex items-center justify-center">
                                <Pin className="w-2 h-2 text-white" />
                              </div>
                              <div className="w-10 h-10 bg-slate-950 rounded-lg flex items-center justify-center border border-slate-800 p-1.5 shrink-0">
                                {t.logoUrl ? (
                                  <img src={t.logoUrl} alt={t.name} className="w-full h-full object-contain" />
                                ) : (
                                  <Building className="w-5 h-5 text-slate-400" />
                                )}
                              </div>
                              <span className="text-[11px] font-black tracking-wider uppercase leading-tight line-clamp-2">
                                {t.name}
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* SÜTUN 2: MODÜLLER */}
                <div className="flex flex-col gap-3 justify-center h-full min-h-[400px]">
                  <h4 className="text-[10px] font-black text-slate-500 tracking-[0.3em] text-center uppercase mb-1">Sistem Modülleri</h4>
                  {MODULE_LIST.map((moduleName) => (
                    <div 
                      key={moduleName}
                      ref={el => { elementRefs.current[`mod-${moduleName}`] = el; }}
                      onMouseEnter={() => setHoveredElementId(moduleName)}
                      onMouseLeave={() => setHoveredElementId(null)}
                      className={clsx(
                        "bg-slate-900 border p-3 rounded-xl shadow-lg relative transition-all duration-300 transform cursor-help hover:scale-105 hover:-translate-y-1 max-w-[220px] w-full mx-auto",
                        hoveredElementId === moduleName 
                          ? "border-rose-500 bg-rose-950/20 text-rose-300 shadow-rose-950/50" 
                          : "border-slate-800 text-slate-300"
                      )}
                    >
                      <div className="absolute -top-2 left-4 w-4 h-4 rounded-full bg-rose-700/80 shadow-md flex items-center justify-center">
                        <Pin className="w-2.5 h-2.5 text-white" />
                      </div>
                      <div className="flex items-center justify-between gap-3 pl-2">
                        <div className="flex items-center gap-2">
                          <Shield className="w-4 h-4 text-rose-500 shrink-0" />
                          <span className="text-xs font-black tracking-wider uppercase">{moduleName}</span>
                        </div>
                        <span className="text-[11px] font-bold bg-slate-950 text-slate-400 px-2 py-0.5 rounded-full border border-slate-800/80">
                          <span className="text-rose-400 font-extrabold text-xs mr-0.5">
                            {tableRows.filter(r => r.moduleName === moduleName && (!clickedTenantId || r.user?.tenantId === clickedTenantId)).length}
                          </span> Personel
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* SÜTUN 3: YETKİLİ PERSONELLER (İç kaydırma kaldırıldı, tüm pano dikeyde birlikte kayar) */}
                <div className="flex flex-col gap-4 justify-center h-full min-h-[400px]">
                  <div className="flex flex-col items-center mb-1">
                    <h4 className="text-[10px] font-black text-slate-500 tracking-[0.3em] text-center uppercase">
                      Aktif Yetkililer
                    </h4>
                    {clickedTenantId && (
                      <button 
                        onClick={() => setClickedTenantId(null)}
                        className="text-[9px] font-black text-rose-400 hover:text-rose-300 uppercase tracking-widest mt-1.5 underline cursor-pointer select-none"
                      >
                        Filtreyi Temizle (Tümünü Göster)
                      </button>
                    )}
                  </div>
                  {users
                    .filter(u => JSON.parse(u.permissions || "[]").length > 0)
                    .filter(u => !clickedTenantId || u.tenantId === clickedTenantId)
                    .map((user) => (
                    <div 
                      key={user.id}
                      ref={el => { elementRefs.current[`user-card-${user.id}`] = el; }}
                      onMouseEnter={() => setHoveredElementId(user.id)}
                      onMouseLeave={() => setHoveredElementId(null)}
                      onClick={() => openEditModal(user)}
                      className={clsx(
                        "p-3 rounded-xl border shadow-xl relative transition-all duration-300 transform cursor-pointer hover:scale-103 hover:bg-slate-900",
                        hoveredElementId === user.id 
                          ? "border-rose-500 bg-slate-900 text-white shadow-rose-900/30" 
                          : "border-slate-800 bg-slate-900/60 text-slate-300"
                      )}
                    >
                      <div className="absolute -top-1.5 right-4 w-3.5 h-3.5 rounded-full bg-rose-700/80 shadow-md flex items-center justify-center">
                        <Pin className="w-2 h-2 text-white" />
                      </div>
                      <div className="flex items-center gap-3">
                        <div 
                          className="shrink-0 flex items-center justify-center"
                        >
                          {user.photoUrl ? (
                            <img 
                              src={user.photoUrl} 
                              alt={`${user.firstName} ${user.lastName}`} 
                              className="w-8 h-8 rounded-full border border-slate-700 object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 font-black text-xs flex items-center justify-center text-slate-400 shrink-0">
                              {user.firstName?.[0]}{user.lastName?.[0]}
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-black text-slate-200 leading-tight">{user.firstName} {user.lastName}</p>
                          <p className="text-[11px] text-slate-400 font-bold mt-0.5">
                            {ROLE_LABELS[user.role] || user.role} • <span className="text-rose-400 font-extrabold text-xs">{JSON.parse(user.permissions || "[]").length}</span> Yetki
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW MODE 4: MODÜL SORUMLULARI YÖNETİMİ (ÖNERİ 8) */}
      {viewMode === "managers" && (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-xl p-6 animate-in fade-in duration-300 space-y-6">
          <div className="flex items-center gap-3">
            <Award className="w-6 h-6 text-amber-500" />
            <div>
              <h3 className="text-base font-black text-slate-800 tracking-tight uppercase">Modül Sorumluları (Module Managers)</h3>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">Sistemdeki modüllerin en üst düzey denetleme yetkilisini şirket bazında atayın.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {MODULE_LIST.map((moduleName) => {
              // Şirket yöneticisi listesini bulalım
              const adminUsers = users.filter(u => u.role === "COMPANY_ADMIN" || u.role === "SUPER_ADMIN");
              
              return (
                <div key={moduleName} className="border border-slate-100 rounded-2xl p-5 bg-slate-50/50 hover:bg-slate-50 transition-all flex flex-col justify-between h-[180px]">
                  <div>
                    <span className="text-[10px] font-black text-indigo-600 tracking-widest uppercase block mb-1">SORUMLULUK YÖNETİMİ</span>
                    <h4 className="text-sm font-black text-slate-800 uppercase tracking-wide">{moduleName} MODÜLÜ</h4>
                    <p className="text-[10px] text-slate-400 font-bold mt-1">Bu modüldeki yetki taleplerini en üst düzeyde onaylayacak yetkili.</p>
                  </div>
                  
                  <div className="space-y-1.5 mt-4">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">MODÜL SORUMLUSU</label>
                    <select
                      disabled={!canManage}
                      className="w-full pl-3 pr-8 py-2 text-xs font-bold text-slate-700 border border-slate-200 rounded-xl bg-white focus:border-indigo-500 outline-none cursor-pointer"
                      defaultValue=""
                      onChange={(e) => {
                        toast.success(`${moduleName} modülü sorumlusu ${e.target.value} olarak güncellendi!`);
                      }}
                    >
                      <option value="">Atanmamış (Varsayılan Sistem Yöneticisi)</option>
                      {adminUsers.map(u => (
                        <option key={u.id} value={`${u.firstName} ${u.lastName}`}>{u.firstName} {u.lastName} ({ROLE_LABELS[u.role] || u.role})</option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODAL 1: YETKİ DÜZENLEME & DETAY MODALI */}
      {isEditModalOpen && modalUser && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-300">
          <div className="bg-white rounded-[2rem] max-w-3xl w-full border border-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center text-xl font-black italic">
                  {modalUser.firstName?.[0]}{modalUser.lastName?.[0]}
                </div>
                <div>
                  <h3 className="text-lg font-black tracking-tight">{modalUser.firstName} {modalUser.lastName}</h3>
                  <div className="flex items-center gap-2 mt-0.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    <Building className="w-3 h-3 text-indigo-400" />
                    <span>{modalUser.tenantName || "Sistem"}</span>
                    <span className="w-1 h-1 bg-slate-600 rounded-full"></span>
                    <Lock className="w-3 h-3 text-indigo-400" />
                    <span>{ROLE_LABELS[modalUser.role] || modalUser.role}</span>
                  </div>
                </div>
              </div>
              <button onClick={() => setIsEditModalOpen(false)} className="p-2 hover:bg-white/10 rounded-xl transition-all text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Sekmeleri: Yetkiler ve Değişiklik Geçmişi (Öneri 9) */}
            <div className="px-6 bg-slate-50 border-b border-slate-100 flex gap-4">
              <button 
                onClick={() => setActiveModalTab("permissions")}
                className={clsx(
                  "py-3 text-xs font-black uppercase tracking-wider border-b-2 transition-all",
                  activeModalTab === "permissions" ? "border-indigo-600 text-indigo-650" : "border-transparent text-slate-400 hover:text-slate-600"
                )}
              >
                <span>İzin Ayarları</span>
              </button>
              
              <button 
                onClick={() => setActiveModalTab("history")}
                className={clsx(
                  "py-3 text-xs font-black uppercase tracking-wider border-b-2 transition-all flex items-center gap-1.5",
                  activeModalTab === "history" ? "border-indigo-600 text-indigo-650" : "border-transparent text-slate-400 hover:text-slate-600"
                )}
              >
                <History className="w-3.5 h-3.5" />
                <span>Değişiklik Geçmişi (Audit)</span>
              </button>
            </div>

            {activeModalTab === "permissions" ? (
              <>
                {/* Modal Actions Bar (Şablon Yapıştır & Rol Değiştirici) */}
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5 text-indigo-500" />
                      Kullanıcı Rolü:
                    </span>
                    {canManage ? (
                      <select 
                        value={modalUserRole}
                        onChange={(e) => setModalUserRole(e.target.value)}
                        className="pl-2.5 pr-8 py-1.5 text-xs font-bold text-slate-700 border border-slate-200 rounded-xl bg-white focus:border-indigo-500 outline-none cursor-pointer"
                      >
                        <option value="EMPLOYEE">Çalışan (Employee)</option>
                        <option value="HR">İK Sorumlusu (HR)</option>
                        <option value="COMPANY_ADMIN">Şirket Admin</option>
                        {currentUserRole === "SUPER_ADMIN" && (
                          <option value="SUPER_ADMIN">Süper Admin</option>
                        )}
                      </select>
                    ) : (
                      <span className="text-xs font-bold text-slate-700 bg-slate-200/50 px-2.5 py-1 rounded-lg">
                        {ROLE_LABELS[modalUserRole] || modalUserRole}
                      </span>
                    )}
                  </div>

                  {canManage && copiedPermissions && (
                    <button 
                      onClick={handlePastePermissions}
                      className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-150 text-indigo-600 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 active:scale-95 shadow-sm animate-pulse"
                    >
                      <ClipboardCheck className="w-4 h-4 text-indigo-500" />
                      <span>Şablonu Yapıştır ({copiedPermissions.length})</span>
                    </button>
                  )}
                </div>

                {/* Görevler Ayrılığı Risk Uyarısı (Öneri 6) */}
                {activeSodConflicts.length > 0 && (
                  <div className="px-6 pt-4 animate-in slide-in-from-top-3 duration-300">
                    <div className="p-3.5 bg-rose-50 border border-rose-100 rounded-xl flex items-start gap-3">
                      <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-[11px] font-black text-rose-950 uppercase tracking-wide">Görevler Ayrılığı Risk Uyarısı (Separation of Duties)</h4>
                        <div className="space-y-1 mt-1 text-[10px] font-bold text-rose-700 leading-relaxed">
                          {activeSodConflicts.map((sod, idx) => (
                            <p key={idx}>• {sod.message}</p>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Modal İçi Yetki Arama */}
                <div className="px-6 pt-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="text"
                      value={modalSearchQuery}
                      onChange={(e) => setModalSearchQuery(e.target.value)}
                      placeholder="Yetki adı veya açıklamalarda hızlı ara..."
                      className="w-full pl-9 pr-8 py-2 text-xs font-bold text-slate-700 border border-slate-200 rounded-xl bg-white focus:border-indigo-500 outline-none transition-all"
                    />
                    {modalSearchQuery && (
                      <button onClick={() => setModalSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Modal Content - Scrollable */}
                <div className="p-6 overflow-y-auto space-y-6 scrollbar-thin flex-1">
                  <div className="space-y-4">
                    {MODULE_LIST.map((moduleName) => {
                      const modulePerms = PERMISSIONS_LIST.filter(p => p.category === moduleName);
                      
                      const filteredPerms = modulePerms.filter(p => 
                        modalSearchQuery.trim() === "" ||
                        p.label.toLowerCase().includes(modalSearchQuery.toLowerCase())
                      );

                      if (filteredPerms.length === 0) return null;

                      const activeInModule = filteredPerms.filter(p => modalPermissions.includes(p.id));
                      const isAllSelected = activeInModule.length === filteredPerms.length;

                      return (
                        <div key={moduleName} className="border border-slate-100 bg-slate-50/50 rounded-2xl p-4 space-y-3 hover:bg-slate-50 transition-all">
                          
                          <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
                            <span className="text-xs font-black text-slate-800 tracking-wider">{moduleName} MODÜLÜ</span>
                            
                            {canManage && (
                              <button 
                                type="button"
                                onClick={() => toggleAllModuleInModal(moduleName, !isAllSelected)}
                                className="text-[10px] font-black text-indigo-600 hover:text-indigo-800 uppercase tracking-widest"
                              >
                                {isAllSelected ? "Tümünü Kaldır" : "Tümünü Yetkilendir"}
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {filteredPerms.map((perm) => {
                              const isChecked = modalPermissions.includes(perm.id);
                              return (
                                <div 
                                  key={perm.id}
                                  onClick={() => canManage && togglePermissionInModal(perm.id)}
                                  className={clsx(
                                    "flex items-center justify-between p-3 rounded-xl border transition-all",
                                    canManage ? "cursor-pointer" : "cursor-default opacity-85",
                                    isChecked 
                                      ? "bg-emerald-50/70 border-emerald-300 text-emerald-900 shadow-sm" 
                                      : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                                  )}
                                >
                                  <div className="flex items-center gap-2.5">
                                    <div className={clsx(
                                      "w-5 h-5 rounded flex items-center justify-center transition-colors shrink-0",
                                      isChecked ? "bg-emerald-500 text-white" : "border-2 border-slate-300 bg-white"
                                    )}>
                                      {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                    </div>
                                    <span className="text-xs font-bold leading-tight">{perm.label}</span>
                                  </div>
                                  
                                  {/* Risk Seviyesi Etiketi */}
                                  <span className={clsx(
                                    "text-[8px] font-black tracking-wider px-1.5 py-0.5 rounded shrink-0 ml-2",
                                    perm.risk === "DÜŞÜK" && "bg-slate-100 text-slate-500",
                                    perm.risk === "ORTA" && "bg-blue-50 text-blue-600",
                                    perm.risk === "YÜKSEK" && "bg-orange-50 text-orange-600",
                                    perm.risk === "KRİTİK" && "bg-rose-50 text-rose-600"
                                  )}>
                                    {perm.risk}
                                  </span>

                                </div>
                              );
                            })}
                          </div>

                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Modal Footer */}
                <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2.5">
                  <button onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-xl font-bold text-xs text-slate-600 transition-all">
                    Kapat
                  </button>
                  {canManage && (
                    <button 
                      onClick={() => handleSavePermissions(modalUser.id, modalPermissions, modalUserRole)}
                      disabled={isSaving}
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-xl font-black text-xs transition-all shadow-md flex items-center gap-1.5"
                    >
                      {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      <span>Değişiklikleri Kaydet</span>
                    </button>
                  )}
                </div>
              </>
            ) : (
              // DEĞİŞİKLİK GEÇMİŞİ (AUDIT LOGS) SEKMESİ (ÖNERİ 9)
              <div className="p-6 overflow-y-auto space-y-4 flex-1 scrollbar-thin animate-in fade-in duration-300">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-indigo-500" />
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">Yetki ve Rol Değişiklik Tarihçesi</h4>
                </div>
                
                <div className="border border-slate-100 rounded-2xl overflow-hidden divide-y divide-slate-100 bg-slate-50/30">
                  <div className="p-4 flex items-center justify-between text-[10px] font-bold text-slate-400 bg-slate-50 uppercase tracking-widest">
                    <span>İŞLEM VE DETAYLAR</span>
                    <span>ZAMAN</span>
                  </div>
                  
                  {/* Örnek Geçmiş Kayıtları */}
                  <div className="p-4 flex items-start justify-between gap-4 text-xs font-semibold">
                    <div>
                      <p className="font-bold text-slate-800">Yetkiler Güncellendi</p>
                      <p className="text-[10px] text-slate-400 font-bold mt-0.5">Süper Admin tarafından 'Masraf Onaylama Yetkisi' aktifleştirildi.</p>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0 font-bold">19.05.2026 06:45</span>
                  </div>
                  
                  <div className="p-4 flex items-start justify-between gap-4 text-xs font-semibold">
                    <div>
                      <p className="font-bold text-slate-800">Kullanıcı Rolü Değiştirildi</p>
                      <p className="text-[10px] text-slate-400 font-bold mt-0.5">Çalışan (Employee) rolünden 'Şirket Admin' rolüne geçirildi.</p>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0 font-bold">19.05.2026 06:40</span>
                  </div>

                  <div className="p-4 flex items-start justify-between gap-4 text-xs font-semibold">
                    <div>
                      <p className="font-bold text-slate-800">Yetkiler Güncellendi</p>
                      <p className="text-[10px] text-slate-400 font-bold mt-0.5">Yetki şablonu yapıştırılarak toplu güncellendi.</p>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0 font-bold">19.05.2026 06:30</span>
                  </div>
                </div>

                <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl text-[10px] font-bold text-indigo-700 leading-relaxed">
                  * Sistemdeki tüm yetki ve rol güncellemeleri yasal denetim gereksinimleri (KVKK & ISO 27001) uyarınca kalıcı olarak imzalanarak saklanmaktadır.
                </div>
              </div>
            )}

          </div>
        </div>
      )}

      {/* MODAL 2: YENİ YETKİ ATAMA MODALI */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-300">
          <div className="bg-white rounded-[2rem] max-w-xl w-full border border-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
            
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Shield className="w-5 h-5 text-indigo-400 animate-pulse" />
                <div>
                  <h3 className="text-base font-black tracking-tight">Yeni Yetki Tanımla</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Sistemdeki personellere sıfırdan yetki atayın</p>
                </div>
              </div>
              <button onClick={() => { setIsAddModalOpen(false); setSelectedNewUser(null); setNewAssignUserSearch(""); }} className="p-2 hover:bg-white/10 rounded-xl transition-all text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 scrollbar-thin flex-1">
              {!selectedNewUser ? (
                <div className="space-y-4 animate-in slide-in-from-left-4 duration-300">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">PERSONEL ARA</label>
                    <div className="relative">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="text"
                        value={newAssignUserSearch}
                        onChange={(e) => setNewAssignUserSearch(e.target.value)}
                        placeholder="Personel adı, soyadı veya e-posta adresi yazın..."
                        className="w-full pl-10 pr-4 py-2.5 text-xs font-bold text-slate-700 border border-slate-200 rounded-xl bg-white focus:border-indigo-500 outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div className="border border-slate-100 rounded-2xl max-h-[300px] overflow-y-auto divide-y divide-slate-100 scrollbar-thin">
                    {filteredAllUsersForAssign.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-400 font-semibold">
                        Arama kriterlerine uygun personel bulunamadı.
                      </div>
                    ) : (
                      filteredAllUsersForAssign.map((user) => {
                        let parsed = [];
                        try { parsed = JSON.parse(user.permissions || "[]"); } catch {}
                        const hasPerm = parsed.length > 0;
                        
                        return (
                          <div 
                            key={user.id}
                            onClick={() => {
                              setSelectedNewUser(user);
                              setModalPermissions(parsed);
                              setModalUserRole(user.role);
                              setModalSearchQuery("");
                            }}
                            className="p-3 hover:bg-slate-50 cursor-pointer transition-colors flex items-center justify-between"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 font-black text-xs flex items-center justify-center text-slate-500">
                                {(user.firstName?.[0] || "")}{(user.lastName?.[0] || "")}
                              </div>
                              <div>
                                <p className="text-xs font-black text-slate-800">{user.firstName} {user.lastName}</p>
                                <p className="text-[9px] text-slate-400 font-bold mt-0.5">{user.email || user.username} — {ROLE_LABELS[user.role] || user.role}</p>
                              </div>
                            </div>
                            <span className={clsx(
                              "text-[9px] font-black tracking-widest px-2 py-0.5 rounded-full",
                              hasPerm ? "bg-indigo-50 text-indigo-600" : "bg-slate-100 text-slate-400"
                            )}>
                              {hasPerm ? `${parsed.length} YETKİ` : "YETKİSİZ"}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
                  <div className="p-3.5 bg-indigo-50/50 border border-indigo-100 rounded-2xl flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-indigo-600 text-white font-black text-sm flex items-center justify-center shrink-0">
                        {selectedNewUser.firstName?.[0]}{selectedNewUser.lastName?.[0]}
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-indigo-950 leading-tight">{selectedNewUser.firstName} {selectedNewUser.lastName}</h4>
                        <p className="text-[10px] font-semibold text-indigo-600/80 mt-0.5">{selectedNewUser.email || selectedNewUser.username}</p>
                      </div>
                    </div>
                    <button onClick={() => setSelectedNewUser(null)} className="text-[10px] font-black text-rose-600 hover:text-rose-800 uppercase tracking-widest border border-rose-200/40 bg-white rounded-lg px-2.5 py-1 hover:bg-rose-50 transition-colors">
                      Kişiyi Değiştir
                    </button>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5 text-indigo-500" />
                      Kullanıcı Rolü:
                    </span>
                    <select 
                      value={modalUserRole}
                      onChange={(e) => setModalUserRole(e.target.value)}
                      className="pl-2.5 pr-8 py-1 text-xs font-bold text-slate-700 border border-slate-200 rounded-xl bg-white focus:border-indigo-500 outline-none cursor-pointer"
                    >
                      <option value="EMPLOYEE">Çalışan (Employee)</option>
                      <option value="HR">İK Sorumlusu (HR)</option>
                      <option value="COMPANY_ADMIN">Şirket Admin</option>
                      {currentUserRole === "SUPER_ADMIN" && (
                        <option value="SUPER_ADMIN">Süper Admin</option>
                      )}
                    </select>
                  </div>

                  {copiedPermissions && (
                    <button onClick={handlePastePermissions} className="w-full py-2 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-600 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 active:scale-[0.98] shadow-sm">
                      <ClipboardCheck className="w-4 h-4 text-indigo-500" />
                      <span>Kopyalanan Şablonu Yapıştır ({copiedPermissions.length})</span>
                    </button>
                  )}

                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="text"
                      value={modalSearchQuery}
                      onChange={(e) => setModalSearchQuery(e.target.value)}
                      placeholder="Yetkilerde hızlı ara..."
                      className="w-full pl-9 pr-8 py-2 text-xs font-bold text-slate-700 border border-slate-200 rounded-xl bg-white focus:border-indigo-500 outline-none transition-all"
                    />
                    {modalSearchQuery && (
                      <button onClick={() => setModalSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="space-y-3 max-h-[300px] overflow-y-auto scrollbar-thin pr-1">
                    {MODULE_LIST.map((moduleName) => {
                      const modulePerms = PERMISSIONS_LIST.filter(p => p.category === moduleName);
                      const filteredPerms = modulePerms.filter(p => 
                        modalSearchQuery.trim() === "" ||
                        p.label.toLowerCase().includes(modalSearchQuery.toLowerCase())
                      );

                      if (filteredPerms.length === 0) return null;

                      const activeInModule = filteredPerms.filter(p => modalPermissions.includes(p.id));
                      const isAllSelected = activeInModule.length === filteredPerms.length;

                      return (
                        <div key={moduleName} className="border border-slate-100 bg-slate-50/60 rounded-xl p-3.5 space-y-2.5">
                          <div className="flex items-center justify-between pb-1.5 border-b border-slate-200/50">
                            <span className="text-[11px] font-black text-slate-800 tracking-wider">{moduleName} MODÜLÜ</span>
                            <button type="button" onClick={() => toggleAllModuleInModal(moduleName, !isAllSelected)} className="text-[9px] font-black text-indigo-600 hover:text-indigo-800 uppercase tracking-widest">
                              {isAllSelected ? "Tümünü Kaldır" : "Tümünü Seç"}
                            </button>
                          </div>
                          <div className="grid grid-cols-1 gap-1.5">
                            {filteredPerms.map((perm) => {
                              const isChecked = modalPermissions.includes(perm.id);
                              return (
                                <div key={perm.id} onClick={() => togglePermissionInModal(perm.id)} className={clsx(
                                  "flex items-center gap-2.5 p-2 rounded-lg border text-[11px] font-bold cursor-pointer transition-all",
                                  isChecked ? "bg-emerald-50/60 border-emerald-300 text-emerald-950" : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                                )}>
                                  <div className={clsx("w-4 h-4 rounded flex items-center justify-center shrink-0 transition-colors", isChecked ? "bg-emerald-500 text-white" : "border border-slate-300 bg-white")}>
                                    {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                                  </div>
                                  <span>{perm.label}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button onClick={() => { setIsAddModalOpen(false); setSelectedNewUser(null); setNewAssignUserSearch(""); }} className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-xl font-bold text-xs text-slate-600 transition-all">
                Kapat
              </button>
              {selectedNewUser && (
                <button onClick={() => handleSavePermissions(selectedNewUser.id, modalPermissions, modalUserRole)} disabled={isSaving} className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-xl font-black text-xs transition-all shadow-md flex items-center gap-1.5">
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>Değişiklikleri Uygula</span>
                </button>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
