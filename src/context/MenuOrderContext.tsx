"use client";

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { useSession } from "next-auth/react";
import { SESSION_MODULES_REFRESHED } from "@/lib/client/session-refresh";

export const DEFAULT_MENU_ORDER = [
  "dashboard",
  "employees",
  "onboarding_settings",
  "onboarding_tracking",
  "leave",
  "performance",
  "performance360",
  "assets",
  "announcements",
  "expense",
  "bank",
  "compliance",
  "approvals",
  "movements",
  "overtime",
  "fleet",
  "tickets",
  "projects",
  "visitors",
  "reports",
  "surveys",
  "marketplace",
  "crm",
  "meetings",
  "exams",
  "training-needs",
  "procedures"
];

interface MenuOrderContextValue {
  menuOrder: string[];
  activeModules: string[];
  refresh: () => void;
}

const MenuOrderContext = createContext<MenuOrderContextValue>({
  menuOrder: DEFAULT_MENU_ORDER,
  activeModules: [],
  refresh: () => {},
});

export function MenuOrderProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const [menuOrder, setMenuOrder] = useState<string[]>(DEFAULT_MENU_ORDER);
  const [activeModules, setActiveModules] = useState<string[]>([]);

  // ✅ Primitive değerleri çıkar: session nesnesi değişse bile
  // sadece bu değerler değiştiğinde refresh tetiklenir
  const tenantId = session?.user?.tenantId;
  const userRole = session?.user?.role;
  const sessionActiveModules = (session?.user as any)?.activeModules;

  const refresh = useCallback(() => {
    const isSuperAdmin = userRole === "SUPER_ADMIN";

    // Session'dan anlık modülleri al (fallback)
    let initialModules: string[] = [];
    try {
      initialModules = JSON.parse(sessionActiveModules || "[]");
    } catch(e) {}
    setActiveModules(initialModules);

    if (!tenantId && !isSuperAdmin) {
      setMenuOrder(DEFAULT_MENU_ORDER);
      return;
    }
    const url = tenantId ? `/api/admin/menu-order?tenantId=${tenantId}` : `/api/admin/menu-order`;
    fetch(url)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.menuOrder)) setMenuOrder(d.menuOrder);
        if (Array.isArray(d.activeModules)) setActiveModules(d.activeModules);
      })
      .catch(() => {
        // Already set initialModules as fallback
      });
  // ✅ Sadece gerçekten önemli primitive değerlere bağımlı
  }, [tenantId, userRole, sessionActiveModules]);

  useEffect(() => {
    if (status === "authenticated") refresh();
  }, [status, refresh]);

  useEffect(() => {
    const onModulesRefreshed = () => refresh();
    window.addEventListener(SESSION_MODULES_REFRESHED, onModulesRefreshed);
    return () => window.removeEventListener(SESSION_MODULES_REFRESHED, onModulesRefreshed);
  }, [refresh]);

  return (
    <MenuOrderContext.Provider value={{ menuOrder, activeModules, refresh }}>
      {children}
    </MenuOrderContext.Provider>
  );
}

export function useMenuOrder() {
  return useContext(MenuOrderContext);
}
