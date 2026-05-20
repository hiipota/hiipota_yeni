"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { 
  LayoutDashboard, Users, Settings, PieChart, Megaphone,
  CreditCard, Briefcase, Wallet, Bug, ClipboardList,
  ClipboardCheck, BarChart3, CalendarDays, Clock,
  Activity, ShieldCheck, Shield, ChevronDown, ChevronRight,
  Database, Users2, Coins, BarChart, Car, Zap, Building2, Kanban
} from "lucide-react";
import { clsx } from "clsx";

import { useState, useEffect, memo, useMemo, useCallback } from "react";
import { ChevronLeft } from "lucide-react";
import { useMenuOrder } from "@/context/MenuOrderContext";

import Image from "next/image";
import { MENU_DEFINITIONS, TOGGLEABLE_MODULES } from "@/lib/menu-definitions";

function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const { menuOrder, activeModules } = useMenuOrder();


  const [collapsed, setCollapsed] = useState(false);
  const [expandedMenus, setExpandedMenus] = useState<string[]>(["reports", "settings", "hr", "ops"]);
  const [isMounted, setIsMounted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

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
  const isEmployee = (session?.user as any)?.role === "EMPLOYEE" || (session?.user as any)?.isAlsoEmployee;
  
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
    
    if (session?.user?.id && isEmployee) {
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
  }, [activeTenantId, session, isEmployee]);

  const authorizedModules = (session?.user as any)?.authorizedModules || [];
  const userPermissions = (session?.user as any)?.permissions ? JSON.parse((session?.user as any).permissions) : [];
  const hasPermission = (p: string, moduleId?: string) => 
    isSuperAdmin || 
    isCompanyAdmin || 
    userPermissions.includes(p) || 
    (moduleId && authorizedModules.includes(moduleId));

  const getModule = (id: string) => {
    const def = MENU_DEFINITIONS[id];
    if (!def) return null;
    
    if (isSuperAdmin) return { ...def, id };

    if (!def.isCore && !activeModules.includes(id)) return null;
    
    const permissionMap: Record<string, string> = {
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
      crm: "crm.view"
    };

    if (isEmployee && !isCompanyAdmin) {
       if (id === "employees") return { ...def, id };
       if (id === "onboarding_tracking") {
          return onboardingStatus.isComplete ? null : { ...def, id };
       }
       if (id === "onboarding_settings") return null;
       return { ...def, id };
    } else {
       if (permissionMap[id] && !hasPermission(permissionMap[id], id)) return null;
    }

    if (id === "approvals" && isEmployee && movementStatus.taskCount === 0) return null;
    
    return { ...def, id };
  };

  // ✅ useMemo: groups sadece gerçekten değişen bağımlılıklarda yeniden hesaplanır
  const groups = useMemo(() => {
    const rawGroups = [
      {
        id: "hr",
        name: "İK Yönetimi",
        icon: Users2,
        items: ["employees", "movements", "onboarding_tracking", "leave", "performance", "performance360", "overtime", "surveys"].map(getModule).filter(Boolean)
      },
      {
        id: "projects",
        name: "Proje Yönetimi",
        icon: Kanban,
        items: ["projects"].map(getModule).filter(Boolean)
      },
      {
        id: "ops",
        name: "Operasyon & Finans",
        icon: Coins,
        items: ["crm", "expense", "assets", "fleet", "bank", "compliance", "visitors", "announcements"].map(getModule).filter(Boolean)
      },
      {
        id: "tickets",
        name: "Talep Sistemi",
        icon: ClipboardList,
        items: [
          getModule("tickets"),
          ...(isSuperAdmin || isCompanyAdmin ? [{ name: "Şablon Yönetimi", href: "/panel/admin/tickets/templates", icon: Settings }] : [])
        ].filter(Boolean)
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
          ...(isSuperAdmin ? [{ name: "Şirket Yönetimi", href: "/panel/admin/tenants", icon: Building2 }] : []),
          ...(isSuperAdmin ? [{ name: "Hata Ayıklama", href: "/panel/debug", icon: Bug }] : []),
        ].filter(Boolean)
      }] : [])
    ];

    return rawGroups.filter(g => g.items && g.items.length > 0);
  }, [isSuperAdmin, isCompanyAdmin, isEmployee, activeModules, movementStatus, onboardingStatus, (session?.user as any)?.role, userPermissions, authorizedModules]);

  if (!isMounted) return null;

  const currentPath = pathname;

  return (
    <>
      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden transition-all duration-300"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside className={clsx(
        "bg-slate-950 dark:bg-black border-r border-white/5 dark:border-white/10 text-slate-300 flex flex-col h-screen transition-all duration-500 z-50 md:z-30",
        // Desktop positioning
        "md:sticky md:top-0 md:flex",
        collapsed ? "md:w-20" : "md:w-72",
        // Mobile positioning (drawer)
        "fixed top-0 bottom-0 left-0 w-72 transform shadow-2xl md:transform-none md:shadow-none",
        mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
        "flex"
      )}>
      {/* Glossy Overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/5 to-transparent pointer-events-none" />
      
      <div className={clsx("h-20 flex items-center shrink-0 relative", collapsed ? "justify-center" : "px-8")}>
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

      <nav className="flex-1 overflow-y-auto px-4 py-8 space-y-6 scrollbar-hide relative">
        {/* Dashboard */}
        <Link 
          href="/panel"
          onClick={() => {
            if (currentPath === "/panel") {
              window.dispatchEvent(new CustomEvent('resetDashboard'));
            }
          }}
          className={clsx(
            "flex items-center gap-4 py-3.5 px-5 rounded-[1.25rem] transition-all duration-300 group font-bold text-sm cursor-pointer relative overflow-hidden",
            currentPath === "/panel" 
              ? "bg-indigo-600 text-white shadow-xl shadow-indigo-600/30 sidebar-item-active luminous-border-container" 
              : "text-slate-400 hover:text-white hover:bg-white/5"
          )}
        >
          <LayoutDashboard className={clsx("w-5 h-5 shrink-0 transition-colors", currentPath === "/panel" ? "text-white" : "text-indigo-400/80 group-hover:text-indigo-400")} />
          {!collapsed && <span className="truncate tracking-wide">DASHBOARD</span>}
          {currentPath === "/panel" && (
            <div className="absolute right-0 top-0 bottom-0 w-1 bg-white/20" />
          )}
        </Link>

        {/* Onay Bekleyenler (Root Level) */}
        {/* Onay Bekleyenler (Root Level) */}
        {getModule("approvals") && (
          <Link 
            href={currentPath.startsWith("/panel/approvals") ? "/panel" : "/panel/approvals"}
            className={clsx(
              "flex items-center gap-4 py-3.5 px-5 rounded-[1.25rem] transition-all duration-300 group font-bold text-sm cursor-pointer relative overflow-hidden",
              currentPath.startsWith("/panel/approvals") 
                ? "bg-indigo-600 text-white shadow-xl shadow-indigo-600/30 sidebar-item-active" 
                : "text-slate-400 hover:text-white hover:bg-white/5"
            )}
          >
            <Clock className={clsx("w-5 h-5 shrink-0 transition-colors", currentPath.startsWith("/panel/approvals") ? "text-white" : "text-rose-400/80 group-hover:text-rose-400")} />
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
        {groups.map((group) => group.items.length > 0 && (
          <div key={group.id} className="space-y-2">
            
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setExpandedMenus(prev => 
                  prev.includes(group.id) ? prev.filter(m => m !== group.id) : [...prev, group.id]
                );
              }}
              className={clsx(
                "w-full flex items-center justify-between py-3.5 px-5 rounded-[1.25rem] transition-all duration-300 group font-bold text-[13px] relative",
                expandedMenus.includes(group.id) || group.items.some((sub: any) => currentPath === sub.href) 
                  ? "text-white bg-white/5 shadow-inner" 
                  : "text-slate-400 hover:text-white hover:bg-white/5",
                collapsed && "justify-center"
              )}
            >
              <div className="flex items-center gap-4">
                <group.icon className={clsx("w-5 h-5 shrink-0 transition-colors", 
                  expandedMenus.includes(group.id) || group.items.some((sub: any) => currentPath === sub.href) 
                    ? "text-indigo-400" 
                    : "text-slate-500 group-hover:text-slate-300"
                )} />
                {!collapsed && <span className="uppercase tracking-wide">{group.name}</span>}
              </div>
              {!collapsed && (
                <div className="transition-transform duration-300 transform" style={{ transform: expandedMenus.includes(group.id) ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                  <ChevronDown className="w-4 h-4 opacity-50" />
                </div>
              )}
            </button>

            {expandedMenus.includes(group.id) && !collapsed && (
              <div className="mt-2 space-y-1 animate-in slide-in-from-top-2 fade-in duration-300 ml-9 pl-4 border-l border-white/5">
                {group.items.map((sub: any, subIdx: number) => {
                  const isSubActive = currentPath === sub.href;
                  return (
                    <Link
                      key={sub.href}
                      href={isSubActive ? "/panel" : sub.href}
                      style={{ animationDelay: `${subIdx * 50}ms` }}
                      className={clsx(
                        "flex items-center gap-4 py-3 pl-5 pr-4 rounded-2xl transition-all duration-200 font-bold text-sm cursor-pointer group/item animate-stagger-item",
                        isSubActive 
                          ? "text-indigo-400 bg-indigo-500/10 font-black shadow-inner" 
                          : "text-slate-500 hover:text-white hover:bg-white/5"
                      )}
                    >
                      <sub.icon className={clsx("w-4 h-4 shrink-0 transition-colors", isSubActive ? "text-indigo-400" : "text-slate-600 group-hover/item:text-slate-400")} />
                      <span className="tracking-tight">{sub.name}</span>
                      {isSubActive && (
                        <div className="ml-auto w-1.5 h-1.5 rounded-full bg-indigo-400 shadow-lg shadow-indigo-400/50" />
                      )}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        ))}

        <div className="space-y-2 pt-6 border-t border-white/5">
           {(isSuperAdmin || isCompanyAdmin) && (
              <Link 
                href={currentPath.startsWith("/panel/billing") ? "/panel" : "/panel/billing"}
                className={clsx(
                  "flex items-center gap-4 py-3.5 px-5 rounded-[1.25rem] transition-all duration-300 group font-bold text-sm cursor-pointer overflow-hidden", 
                  currentPath.startsWith("/panel/billing") 
                    ? "bg-indigo-600 text-white shadow-xl shadow-indigo-600/30 sidebar-item-active" 
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                )}
              >
                <CreditCard className={clsx("w-5 h-5 shrink-0 transition-colors", currentPath.startsWith("/panel/billing") ? "text-white" : "text-emerald-400/80 group-hover:text-emerald-400")} />
                {!collapsed && <span className="truncate uppercase tracking-wide">Abonelik ve Ödeme</span>}
              </Link>
           )}
        </div>
      </nav>

      {/* Footer Section */}
      <div className="p-6 border-t border-white/5 flex flex-col gap-6 relative">
        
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
    </aside>
    </>

  );
}export default memo(Sidebar);
