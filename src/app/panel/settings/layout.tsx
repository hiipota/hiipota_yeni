"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { clsx } from "clsx";
import { useEffect } from "react";
import { useMenuOrder } from "@/context/MenuOrderContext";
import { SETTINGS_CATALOG, filterSettingsCatalog } from "@/lib/settings-catalog";
import { SETTINGS_ICON_MAP } from "./settings-icons";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const role = session?.user?.role ?? "";
  const isAdmin = role === "SUPER_ADMIN" || role === "COMPANY_ADMIN" || role === "HR_ADMIN";
  const isSuperAdmin = role === "SUPER_ADMIN";
  const { activeModules } = useMenuOrder();

  useEffect(() => {
    if (status === "authenticated" && !isAdmin) {
      router.push("/panel");
    }
  }, [status, isAdmin, router]);

  if (status === "loading") return null;
  if (!isAdmin) return null;

  if (pathname.startsWith("/panel/settings/tenants")) {
    return <>{children}</>;
  }

  const visibleNav = filterSettingsCatalog(
    SETTINGS_CATALOG,
    role,
    activeModules,
    isSuperAdmin,
    { navOnly: true }
  );

  return (
    <div className="flex gap-6">
      {isAdmin && (
        <aside className="w-52 shrink-0">
          <nav className="space-y-1 sticky top-0 max-h-[calc(100vh-6rem)] overflow-y-auto custom-scrollbar pr-1">
            {visibleNav.map((item) => {
              const Icon = SETTINGS_ICON_MAP[item.iconKey] ?? SETTINGS_ICON_MAP.settings;
              const isActive = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href) && item.href !== "/panel/settings";
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={clsx(
                    "flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-all",
                    isActive
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.navLabel ?? item.title}</span>
                </Link>
              );
            })}
          </nav>
        </aside>
      )}
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}
