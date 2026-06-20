"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { 
  LayoutDashboard, Users, Settings, PieChart, Megaphone,
  CreditCard, Briefcase, Wallet, Bug, ClipboardList,
  ClipboardCheck, BarChart3, CalendarDays, Clock,
  Activity, ShieldCheck, Shield, ChevronDown, ChevronRight,
  Database, Users2, Coins, BarChart, Car, Zap, Building2
} from "lucide-react";
import { clsx } from "clsx";

import { useState, useEffect, memo, useMemo, useCallback } from "react";
import { ChevronLeft, Search, Sparkles, X } from "lucide-react";
import { useMenuOrder } from "@/context/MenuOrderContext";

import Image from "next/image";
import { MENU_DEFINITIONS, TOGGLEABLE_MODULES } from "@/lib/menu-definitions";

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/panel") return pathname === "/panel";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const { menuOrder, activeModules } = useMenuOrder();

  const [collapsed, setCollapsed] = useState(false);
  const [expandedMenus, setExpandedMenus] = useState<string[]>(["reports", "settings", "hr", "ops"]);
  const [isMounted, setIsMounted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [pinnedHrefs, setPinnedHrefs] = useState<string[]>([]);

  // 1. Resizable sidebar states
  const [sidebarWidth, setSidebarWidth] = useState(288);
  const [isResizing, setIsResizing] = useState(false);

  // 2. High contrast mode state
  const [highContrast, setHighContrast] = useState(false);

  // Load saved width and high contrast on mount
  useEffect(() => {
    const savedWidth = localStorage.getItem("sidebar_width");
    if (savedWidth) {
      setSidebarWidth(parseInt(savedWidth, 10));
    }
    const savedContrast = localStorage.getItem("sidebar_high_contrast");
    if (savedContrast === "true") {
      setHighContrast(true);
    }
  }, []);

  const startResizing = useCallback((mouseDownEvent: React.MouseEvent) => {
    mouseDownEvent.preventDefault();
    setIsResizing(true);
  }, []);

  const stopResizing = useCallback(() => {
    setIsResizing(false);
  }, []);

  const resize = useCallback((mouseMoveEvent: MouseEvent) => {
    if (isResizing) {
      const newWidth = Math.max(200, Math.min(450, mouseMoveEvent.clientX));
      setSidebarWidth(newWidth);
      localStorage.setItem("sidebar_width", newWidth.toString());
    }
  }, [isResizing]);

  useEffect(() => {
    if (!isResizing) return;
    window.addEventListener("mousemove", resize);
    window.addEventListener("mouseup", stopResizing);
    return () => {
      window.removeEventListener("mousemove", resize);
      window.removeEventListener("mouseup", stopResizing);
    };
  }, [isResizing, resize, stopResizing]);

  const toggleHighContrast = () => {
    const nextVal = !highContrast;
    setHighContrast(nextVal);
    localStorage.setItem("sidebar_high_contrast", nextVal.toString());
  };

  const textClass = highContrast 
    ? "text-white font-bold" 
    : "text-slate-300 hover:text-white";
  const iconClass = highContrast 
    ? "text-white" 
    : "text-slate-400 group-hover:text-white";
  const bgHoverClass = highContrast 
    ? "hover:bg-white/20" 
    : "hover:bg-white/5";

  useEffect(() => {
    const saved = localStorage.getItem("pinned_menus");
    if (saved) {
      try {
        setPinnedHrefs(JSON.parse(saved));
      } catch (e) {}
    }
  }, []);

  const togglePin = (href: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const updated = pinnedHrefs.includes(href) 
      ? pinnedHrefs.filter(h => h !== href) 
      : [...pinnedHrefs, href];
    setPinnedHrefs(updated);
    localStorage.setItem("pinned_menus", JSON.stringify(updated));
  };

  useEffect(() => {
    const handleToggle = () => setMobileOpen(prev => !prev);
    window.addEventListener("toggle-mobile-sidebar", handleToggle);
    return () => window.removeEventListener("toggle-mobile-sidebar", handleToggle);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const savedCollapsed = localStorage.getItem("sidebar_collapsed");
    const savedExpanded = localStorage.getItem("sidebar_expanded");
    if (savedCollapsed !== null) setCollapsed(savedCollapsed === "true");
    if (savedExpanded !== null) {
      try { setExpandedMenus(JSON.parse(savedExpanded)); } catch(e) {}
    }
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isMounted) {
      localStorage.setItem("sidebar_collapsed", collapsed.toString());
      localStorage.setItem("sidebar_expanded", JSON.stringify(expandedMenus));
    }
  }, [collapsed, expandedMenus, isMounted]);

  const isSuperAdmin = (session?.user as any)?.role === "SUPER_ADMIN";
  const isCompanyAdmin = (session?.user as any)?.role === "COMPANY_ADMIN";
  const isHRAdmin = (session?.user as any)?.role === "HR_ADMIN";
  const isPlainEmployee = (session?.user as any)?.role === "EMPLOYEE";
  
  const searchParams = useSearchParams();
  const [tenantData, setTenantData] = useState<any>(null);
  const [movementStatus, setMovementStatus] = useState<any>({ taskCount: 0 });
  const [onboardingStatus, setOnboardingStatus] = useState<any>({ isComplete: false }); 

  const activeTenantId = isSuperAdmin ? searchParams.get("tenantId") : (session?.user as any)?.tenantId;

  const fetchTenantData = useCallback(() => {
    if (activeTenantId) {
      fetch(`/api/admin/tenants?id=${activeTenantId}`)
        .then(res => res.ok ? res.json() : { tenants: [] })
        .then(data => {
          if (data.tenants && data.tenants.length > 0) {
            setTenantData(data.tenants[0]);
          } else {
            setTenantData(null);
          }
        })
        .catch(err => console.error(err));
    } else {
      setTenantData(null);
    }
  }, [activeTenantId]);

  useEffect(() => {
    fetchTenantData();
    
    const handleUpdate = () => fetchTenantData();
    window.addEventListener("tenantUpdated", handleUpdate);
    
    if (session?.user?.id && (isPlainEmployee || (session?.user as any)?.isAlsoEmployee)) {
      fetch("/api/movements/my-status")
        .then(r => r.ok ? r.json() : { taskCount: 0 })
        .then(d => setMovementStatus(d))
        .catch(e => {});
      
      fetch("/api/onboarding/tracking")
        .then(r => r.ok ? r.json() : [])
        .then(data => {
           if (Array.isArray(data)) {
            const myData = data.find((e: any) => e.email === session.user?.email);
            if (myData) {
               setOnboardingStatus({ isComplete: myData.progress === 100, progress: myData.progress });
            }
         }
      })
      .catch(e => {});
    }

    return () => window.removeEventListener("tenantUpdated", handleUpdate);
  }, [activeTenantId, session, isPlainEmployee]);

  const authorizedModules = Array.isArray((session?.user as any)?.authorizedModules)
    ? (session?.user as any).authorizedModules
    : [];
  const userPermissions = (session?.user as any)?.permissions ? JSON.parse((session?.user as any).permissions) : [];
  const hasPermission = (p: string, moduleId?: string) => 
    isSuperAdmin || 
    isCompanyAdmin || 
    isHRAdmin ||
    userPermissions.includes(p) || 
    (moduleId && authorizedModules.includes(moduleId));

  const EMPLOYEE_CORE_MODULES = new Set([
    "dashboard",
    "leave",
    "tickets",
    "onboarding_tracking",
    "approvals",
  ]);

  const EMPLOYEE_ADMIN_ONLY_MODULES = new Set([
    "discipline",
    "security",
    "visitors",
    "reports",
  ]);

  const getModule = (id: string) => {
    const def = MENU_DEFINITIONS[id];
    if (!def) return null;
    
    if (isSuperAdmin) return { ...def, id };

    if (id === "exams") {
      const hasExamsPerm = (session?.user as any)?.hasExamsPermission;
      if (!isSuperAdmin && !isCompanyAdmin && !hasExamsPerm) {
        return null;
      }
    }

    if (!def.isCore && !activeModules.includes(id)) return null;
    
    const permissionMap: Record<string, string> = {
      exams: "exams.view",
      employees: "employees.view",
      leave: "leave.view",
      expense: "expense.view",
      assets: "assets.view",
      performance: "performance.view",
      performance360: "performance.view",
      fleet: "fleet.view",
      movements: "movements.view",
      tickets: "tickets.view",
      overtime: "overtime.view",
      projects: "projects.view",
      bank: "bank.view",
      reports: "reports.view",
      visitors: "visitors.view",
      surveys: "surveys.view",
      CMA: "cma.view",
      crm: "crm.view",
      marketplace: "marketplace.view"
    };

    if (isPlainEmployee && !isCompanyAdmin && !isHRAdmin) {
       if (id === "onboarding_settings") return null;
       if (id === "exams") {
          return (session?.user as any)?.hasExamsPermission ? { ...def, id } : null;
       }
       if (EMPLOYEE_ADMIN_ONLY_MODULES.has(id)) return null;
       if (EMPLOYEE_CORE_MODULES.has(id)) return { ...def, id };
       if (permissionMap[id] && hasPermission(permissionMap[id], id)) return { ...def, id };
       if (authorizedModules.includes(id)) return { ...def, id };
       return null;
    } else {
       if (permissionMap[id] && !hasPermission(permissionMap[id], id)) return null;
    }

    if (id === "approvals" && isPlainEmployee && movementStatus.taskCount === 0) return null;
    
    return { ...def, id };
  };

  const groups = useMemo(() => {
    const rawGroups = [
      {
        id: "hr",
        name: "İK YÖNETİMİ MENÜSÜ",
        icon: Users2,
        items: ["employees", "movements", "onboarding_tracking", "leave", "performance", "performance360", "overtime", "surveys", "exams", "discipline", "training-needs", "game", "cma"].map(getModule).filter(Boolean)
      },
      {
        id: "ops",
        name: "OPERASYON MENÜSÜ",
        icon: Coins,
        items: ["crm", "expense", "tickets", "assets", "fleet", "bank", "compliance", "visitors", "projects", "announcements", "marketplace", "meetings", "procedures", "workflows", "security"].map(getModule).filter(Boolean)
      },
      {
        id: "reports",
        name: "Raporlar",
        icon: BarChart,
        items: [
          ...(isSuperAdmin || isCompanyAdmin ? [{ name: "Genel Raporlar", href: "/panel/reports", icon: PieChart }] : []),
          ...(isSuperAdmin || isCompanyAdmin || hasPermission("system.logs") ? [{ name: "Şirket Logları", href: "/panel/logs", icon: ClipboardList }] : []),
          ...(isSuperAdmin ? [{ name: "Denetim Kayıtları", href: "/panel/logs/audit", icon: ShieldCheck }] : []),
          ...(isSuperAdmin ? [{ name: "Sistem Sağlığı", href: "/panel/admin/user-diagnostics", icon: Activity }] : []),
        ].filter(Boolean)
      },
      ...(isSuperAdmin || isCompanyAdmin || isHRAdmin ? [{
        id: "settings",
        name: "Ayarlar",
        icon: Settings,
        items: [
          ...(isSuperAdmin || isCompanyAdmin || isHRAdmin ? [{ name: "Genel Ayarlar", href: "/panel/settings", icon: Settings }] : []),
          ...(isSuperAdmin || isCompanyAdmin || isHRAdmin ? [{ name: "Personel Alanları", href: "/panel/settings/employee-fields", icon: Users }] : []),
          ...(isSuperAdmin ? [{ name: "Süper Admin Bilgileri", href: "/panel/admin/profile", icon: ShieldCheck }] : []),
          ...(isSuperAdmin || isCompanyAdmin ? [{ name: "Şirket Ayarları", href: "/panel/settings/company", icon: Building2 }] : []),
          ...(isSuperAdmin ? [{ name: "Yetki & İzin", href: "/panel/admin/permissions", icon: Shield }] : []),
          ...(isSuperAdmin ? [{ name: "Şirket Yönetimi", href: "/panel/settings/tenants", icon: Building2 }] : []),
          ...(isSuperAdmin ? [{ name: "Hata Ayıklama", href: "/panel/debug", icon: Bug }] : []),
        ].filter(Boolean)
      }] : [])
    ];

    return rawGroups.filter(g => g.items && g.items.length > 0);
  }, [isSuperAdmin, isCompanyAdmin, isPlainEmployee, activeModules, movementStatus, onboardingStatus, (session?.user as any)?.role, userPermissions, authorizedModules]);

  const filteredGroups = useMemo(() => {
    if (!searchQuery.trim()) return groups;
    const query = searchQuery.toLowerCase();

    return groups.map(group => {
      const matchedItems = group.items.filter((item: any) => 
        item.name.toLowerCase().includes(query)
      );
      if (matchedItems.length > 0) {
        return {
          ...group,
          items: matchedItems,
          isExpanded: true
        };
      }
      return null;
    }).filter(Boolean) as typeof groups;
  }, [groups, searchQuery]);

  // Aktif modülün grubu kapalıysa otomatik aç
  useEffect(() => {
    if (!isMounted) return;
    const activeGroupIds = groups
      .filter((g) =>
        g.items.some((sub: any) => isRouteActive(pathname, sub.href))
      )
      .map((g) => g.id);
    if (!activeGroupIds.length) return;
    setExpandedMenus((prev) => {
      const next = new Set([...prev, ...activeGroupIds]);
      if (next.size === prev.length && activeGroupIds.every((id) => prev.includes(id))) {
        return prev;
      }
      return [...next];
    });
  }, [pathname, groups, isMounted]);

  if (!isMounted) return null;

  const currentPath = pathname;

  const highlightMatch = (text: string, query: string) => {
    if (!query.trim()) return <span>{text}</span>;
    const index = text.toLowerCase().indexOf(query.toLowerCase());
    if (index === -1) return <span>{text}</span>;
    const before = text.substring(0, index);
    const match = text.substring(index, index + query.length);
    const after = text.substring(index + query.length);
    return (
      <span>
        {before}
        <span className="text-indigo-400 font-extrabold">{match}</span>
        {after}
      </span>
    );
  };

  return (
    <>
      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden transition-all duration-300"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside 
        style={!collapsed ? { width: `${sidebarWidth}px` } : undefined}
        className={clsx(
          "bg-gradient-to-b from-indigo-900 via-indigo-950 to-indigo-900 border-r border-white/5 text-slate-300 flex flex-col h-screen z-50 md:z-30",
          // Desktop positioning
          "md:sticky md:top-0 md:flex",
          collapsed ? "md:w-20" : "",
          // Mobile positioning (drawer)
          "fixed top-0 bottom-0 left-0 w-72 transform shadow-2xl md:transform-none md:shadow-none",
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
          "flex",
          isResizing ? "select-none" : "transition-all duration-500"
        )}
      >
      {/* Glossy Overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/5 to-transparent pointer-events-none" />
      
      <div className={clsx("h-20 flex items-center shrink-0 relative", collapsed ? "justify-center" : "pl-5 pr-8")}>
        <div className="flex items-center gap-4 overflow-hidden">
          {tenantData && !isSuperAdmin ? (
            <div className="flex items-center gap-4">
              {tenantData.logoUrl ? (
                <div className="w-11 h-11 rounded-2xl overflow-hidden bg-white shrink-0 border-2 border-white/10 shadow-2xl">
                  <Image src={tenantData.logoUrl} alt="" width={44} height={44} className="w-full h-full object-contain p-1" />
                </div>
              ) : (
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-white shadow-xl shadow-indigo-500/20 font-black uppercase italic text-lg">
                  {tenantData.name?.charAt(0) || "H"}
                </div>
              )}
              {!collapsed && (
                <div className="flex flex-col">
                  <span className="text-sm font-black text-white tracking-tight truncate max-w-[160px] uppercase italic leading-tight">
                    {tenantData.name}
                  </span>
                  {isSuperAdmin && (
                    <span className="text-[9px] font-black text-indigo-400 uppercase tracking-[0.2em] mt-1 opacity-80">Süper Admin</span>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-white shadow-2xl shadow-indigo-600/40 font-black italic text-xl transform hover:rotate-3 transition-transform cursor-pointer">H</div>
              {!collapsed && (
                <span className="text-2xl font-black text-white tracking-tighter italic bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60">
                  Hiipota
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto pl-0.5 pr-2 py-5 space-y-3 scrollbar-hide relative">
        {/* Search Bar */}
        {!collapsed && (
          <div className="px-1 mb-2 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input 
              type="text" 
              placeholder="Menülerde ara..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-white/5 border border-white/5 rounded-xl text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500/50 placeholder-slate-500 transition-all"
            />
          </div>
        )}

        {/* Pinned / Favorites Section */}
        {pinnedHrefs.length > 0 && !collapsed && (
          <div className="space-y-1 mb-3 pb-3 border-b border-white/10">
            <div className="flex items-center gap-2 pl-1 pr-4 py-1">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Hızlı Erişim</span>
            </div>
            {groups.flatMap(g => g.items).filter((item: any) => pinnedHrefs.includes(item.href)).map((sub: any) => {
              const isSubActive = isRouteActive(currentPath, sub.href);
              return (
                <div key={sub.href} className="relative group/fav flex items-center w-full relative group/tooltip">
                  <Link
                    href={sub.href}
                    prefetch={true}
                    onClick={() => setMobileOpen(false)}
                    className={clsx(
                      "flex-1 flex items-center gap-3 py-1 pl-2 pr-8 transition-all duration-200 font-semibold text-[15px] cursor-pointer",
                      isSubActive 
                        ? "text-indigo-400 bg-indigo-500/10 font-black shadow-[inset_0_0_12px_rgba(99,102,241,0.15),0_0_12px_rgba(99,102,241,0.1)] border-l-2 border-indigo-400 rounded-r-lg rounded-l-none" 
                        : `${textClass} ${bgHoverClass} border-l-2 border-transparent rounded-lg`
                    )}
                  >
                    <sub.icon className={clsx("w-4 h-4 shrink-0 transition-colors", isSubActive ? "text-indigo-400" : iconClass)} />
                    <span className="tracking-tight">{highlightMatch(sub.name, searchQuery)}</span>
                  </Link>
                  <button 
                    onClick={(e) => togglePin(sub.href, e)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover/fav:opacity-100 transition-opacity p-1 text-slate-500 hover:text-rose-400"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
        
        {/* Dashboard */}
        <Link 
          href="/panel"
          prefetch={true}
          onClick={() => {
            setMobileOpen(false);
            if (currentPath === "/panel") {
              window.dispatchEvent(new CustomEvent('resetDashboard'));
            }
          }}
          className={clsx(
            "flex items-center gap-3 py-2.5 px-4 rounded-xl transition-all duration-300 group font-bold text-sm cursor-pointer relative overflow-hidden",
            currentPath === "/panel" 
              ? "bg-indigo-600 text-white shadow-xl shadow-indigo-600/30 sidebar-item-active luminous-border-container" 
              : `${textClass} ${bgHoverClass}`
          )}
        >
          <LayoutDashboard className={clsx("w-5 h-5 shrink-0 transition-colors", currentPath === "/panel" ? "text-white" : "text-indigo-400/80 group-hover:text-indigo-400")} />
          {!collapsed && <span className="truncate tracking-wide">DASHBOARD</span>}
          {currentPath === "/panel" && (
            <div className="absolute right-0 top-0 bottom-0 w-1 bg-white/20" />
          )}
        </Link>

        {/* Onay Bekleyenler (Root Level) */}
        {getModule("approvals") && (
          <Link 
            href="/panel/approvals"
            prefetch={true}
            onClick={() => setMobileOpen(false)}
            className={clsx(
              "flex items-center gap-3 py-2.5 px-4 rounded-xl transition-all duration-300 group font-bold text-sm cursor-pointer relative overflow-hidden relative group/tooltip",
              isRouteActive(currentPath, "/panel/approvals") 
                ? "bg-indigo-600 text-white shadow-xl shadow-indigo-600/30 sidebar-item-active" 
                : `${textClass} ${bgHoverClass}`
            )}
          >
            <Clock className={clsx("w-5 h-5 shrink-0 transition-colors", isRouteActive(currentPath, "/panel/approvals") ? "text-white" : "text-rose-400/80 group-hover:text-rose-400")} />
            {!collapsed && (
              <div className="relative">
                <span className="truncate uppercase tracking-wide">Onay Bekleyenler</span>
                {movementStatus?.taskCount > 0 && (
                  <span className="absolute -top-2 -right-4 bg-rose-500 text-white text-[9px] w-4 h-4 flex items-center justify-center rounded-full font-black shadow-lg shadow-rose-500/40 animate-pulse border border-white/20">
                    {movementStatus.taskCount}
                  </span>
                )}
              </div>
            )}
            {collapsed && movementStatus?.taskCount > 0 && (
              <span className="absolute top-1 right-1 bg-rose-500 text-white text-[9px] w-4 h-4 flex items-center justify-center rounded-full font-black shadow-lg shadow-rose-500/40 border border-white/20">
                {movementStatus.taskCount}
              </span>
            )}
          </Link>
        )}

        {/* Groups */}
        {filteredGroups.map((group) => {
          const isExpanded = expandedMenus.includes(group.id) || !!searchQuery.trim();
          const isChildActive = group.items.some((sub: any) => isRouteActive(currentPath, sub.href));
          return (
            <div 
              key={group.id} 
              className={clsx(
                "space-y-1 transition-all duration-300 rounded-[1.25rem] p-1 border",
                isExpanded && !collapsed
                  ? "bg-white/[0.01] border-white/5 shadow-inner" 
                  : "border-transparent"
              )}
            >
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setExpandedMenus(prev => 
                    prev.includes(group.id) ? prev.filter(m => m !== group.id) : [...prev, group.id]
                  );
                }}
                className={clsx(
                  "w-full flex items-center justify-between py-2.5 pl-1 pr-4 rounded-xl transition-all duration-300 group font-bold text-[13px] relative group/tooltip",
                  isExpanded || isChildActive
                    ? "text-white bg-white/5 shadow-inner" 
                    : `${textClass} ${bgHoverClass}`,
                  collapsed && "justify-center"
                )}
              >
                <div className="flex items-center gap-3">
                  <group.icon className={clsx("w-5 h-5 shrink-0 transition-colors", 
                    isExpanded || isChildActive 
                      ? "text-white" 
                      : iconClass
                  )} />
                  {!collapsed && <span className="uppercase tracking-wide">{group.name}</span>}
                </div>
                {!collapsed && (
                  <div className="transition-transform duration-300 transform" style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                    <ChevronDown className="w-4 h-4 opacity-50" />
                  </div>
                )}
                {collapsed && (
                  <div className="absolute left-full ml-3 px-3 py-2 bg-slate-900 border border-white/10 text-white rounded-xl shadow-2xl opacity-0 scale-95 pointer-events-none group-hover/tooltip:opacity-100 group-hover/tooltip:scale-100 transition-all duration-200 z-50 min-w-[180px] text-left">
                    <div className="font-bold text-xs border-b border-white/10 pb-1 mb-1 text-orange-200 uppercase tracking-wider">
                      {group.name}
                    </div>
                    <div className="space-y-1">
                      {group.items.map((sub: any) => (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          prefetch={true}
                          onClick={() => setMobileOpen(false)}
                          className="text-[11px] text-slate-300 hover:text-white flex items-center gap-1.5 py-1 px-1 rounded-md hover:bg-white/5"
                        >
                          <sub.icon className="w-3.5 h-3.5 opacity-70" />
                          <span>{sub.name}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </button>

              {isExpanded && !collapsed && (
                <div className="mt-1 space-y-0.5 animate-in slide-in-from-top-2 fade-in duration-300">
                  {group.items.map((sub: any, subIdx: number) => {
                    const isSubActive = isRouteActive(currentPath, sub.href);
                    const isPinned = pinnedHrefs.includes(sub.href);
                    return (
                      <div key={sub.href} className="relative group/item flex items-center w-full">
                        <Link
                          href={sub.href}
                          prefetch={true}
                          onClick={() => setMobileOpen(false)}
                          className={clsx(
                            "flex-1 flex items-center gap-3 py-1.5 pl-2 pr-8 transition-colors duration-150 font-semibold text-[15px] cursor-pointer",
                            isSubActive 
                              ? "text-indigo-400 bg-indigo-500/10 font-black shadow-[inset_0_0_12px_rgba(99,102,241,0.15),0_0_12px_rgba(99,102,241,0.1)] border-l-2 border-indigo-400 rounded-r-lg rounded-l-none" 
                              : `${textClass} ${bgHoverClass} border-l-2 border-transparent rounded-lg`
                          )}
                        >
                          <sub.icon className={clsx("w-4 h-4 shrink-0 transition-colors", isSubActive ? "text-indigo-400" : iconClass)} />
                          <span className="tracking-tight">{highlightMatch(sub.name, searchQuery)}</span>
                          {sub.href === "/panel/movements" && movementStatus?.taskCount > 0 && (
                            <span className="ml-2 bg-rose-500 text-white text-[9px] px-1.5 py-0.5 rounded-full font-black animate-pulse shadow-sm">
                              {movementStatus.taskCount}
                            </span>
                          )}
                          {sub.href === "/panel/onboarding/tracking" && onboardingStatus?.progress > 0 && onboardingStatus.progress < 100 && (
                            <span className="ml-2 bg-indigo-500 text-white text-[9px] px-1.5 py-0.5 rounded-full font-black">
                              %{onboardingStatus.progress}
                            </span>
                          )}
                          {isSubActive && (
                            <div className="ml-auto w-1.5 h-1.5 rounded-full bg-indigo-400 shadow-lg shadow-indigo-400/50" />
                          )}
                        </Link>
                        {!isSubActive && (
                          <button 
                            type="button"
                            onClick={(e) => togglePin(sub.href, e)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover/item:opacity-100 transition-all p-1 text-slate-500 hover:text-indigo-400 pointer-events-none group-hover/item:pointer-events-auto"
                          >
                            <Sparkles className={clsx("w-3 h-3", isPinned ? "text-indigo-400 fill-indigo-400" : "")} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        <div className="space-y-1.5 pt-4 border-t border-white/5">
           {(isSuperAdmin || isCompanyAdmin) && (
              <Link 
                href="/panel/billing"
                className={clsx(
                  "flex items-center gap-3 py-2.5 pl-1 pr-4 rounded-xl transition-all duration-300 group font-bold text-sm cursor-pointer overflow-hidden relative group/tooltip", 
                  isRouteActive(currentPath, "/panel/billing") 
                    ? "bg-indigo-600 text-white shadow-xl shadow-indigo-600/30 sidebar-item-active" 
                    : `${textClass} ${bgHoverClass}`
                )}
              >
                <CreditCard className={clsx("w-5 h-5 shrink-0 transition-colors", isRouteActive(currentPath, "/panel/billing") ? "text-white" : iconClass)} />
                {!collapsed && <span className="truncate uppercase tracking-wide">Abonelik ve Ödeme</span>}
              </Link>
           )}
        </div>
      </nav>

      {/* Footer Section */}
      <div className="p-6 border-t border-white/5 flex flex-col gap-4 relative">
        <button 
          onClick={toggleHighContrast}
          className={clsx(
            "w-full h-10 rounded-2xl bg-white/5 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all border border-white/5 shadow-md group/contrast",
            collapsed ? "px-0" : "px-4 gap-2"
          )}
          title={highContrast ? "Normal Kontrast" : "Yüksek Kontrast"}
        >
          {highContrast ? (
            <Sparkles className="w-4 h-4 shrink-0 fill-white text-white" />
          ) : (
            <Zap className="w-4 h-4 shrink-0 text-slate-500 group-hover/contrast:text-slate-300" />
          )}
          {!collapsed && (
            <span className="text-[11px] font-black uppercase tracking-wider">
              {highContrast ? "Normal Kontrast" : "Yüksek Kontrast"}
            </span>
          )}
        </button>

        <button 
          onClick={() => setCollapsed(!collapsed)} 
          className="w-full h-12 rounded-2xl bg-white/5 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all border border-white/5 shadow-xl group/collapse"
        >
          {collapsed ? (
            <ChevronRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
          ) : (
            <div className="flex items-center gap-2">
              <ChevronLeft className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform" />
              <span className="text-xs font-black uppercase tracking-widest">Daralt</span>
            </div>
          )}
        </button>
      </div>

      {/* Resize Handle */}
      {!collapsed && (
        <div 
          onMouseDown={startResizing}
          className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-white/20 active:bg-white/40 transition-colors z-50"
        />
      )}
    </aside>
    </>
  );
}

export default memo(Sidebar);
