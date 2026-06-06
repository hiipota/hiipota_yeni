"use client";


import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Shield, MessageSquare, Mail, ShieldCheck, UserX, Settings, ChevronRight, Tag, CalendarDays, Timer } from "lucide-react";
import { clsx } from "clsx";
import { useEffect } from "react";

const subNav = [
  { href: "/panel/settings", label: "Genel Bakış", icon: Settings, exact: true },
  { href: "/panel/settings/tenants", label: "Şirketler (Tenants)", icon: Settings, superAdminOnly: true },
  { href: "/panel/settings/module-managers", label: "Modül Sorumluları", icon: ShieldCheck },
  { href: "/panel/settings/security", label: "Güvenlik", icon: Shield },
  { href: "/panel/settings/idle-timeout", label: "Oturum Süresi", icon: Timer },
  { href: "/panel/settings/two-factor", label: "2FA", icon: ShieldCheck },
  { href: "/panel/settings/sms", label: "SMS", icon: MessageSquare },
  { href: "/panel/settings/smtp", label: "E-posta", icon: Mail },
  { href: "/panel/settings/suggested-categories", label: "Önerilen Kategoriler", icon: Tag, superAdminOnly: true },
  { href: "/panel/settings/locked-users", label: "Kilitli Hesaplar", icon: UserX },
  { href: "/panel/settings/employee-fields", label: "Personel Alanları", icon: Settings },
  { href: "/panel/leave/settings", label: "İzin Ayarları", icon: CalendarDays },
  { href: "/panel/settings/version", label: "Sürüm Ayarları", icon: Tag, superAdminOnly: true },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const role = session?.user?.role ?? "";
  const isAdmin = role === "SUPER_ADMIN" || role === "COMPANY_ADMIN" || role === "HR_ADMIN";
  const isSuperAdmin = role === "SUPER_ADMIN";

  useEffect(() => {
    if (status === "authenticated" && !isAdmin) {
      router.push("/panel");
    }
  }, [status, isAdmin, router]);

  if (status === "loading") return null;
  if (!isAdmin) return null;

  const isTenantsPage = pathname.startsWith("/panel/settings/tenants");

  if (isTenantsPage) {
    return <>{children}</>;
  }

  return (
    <div className="flex gap-6">
      {/* Sol Navigasyon */}
      {isAdmin && (
        <aside className="w-48 shrink-0">
          <nav className="space-y-1 sticky top-0">
            {subNav.filter(item => !item.superAdminOnly || isSuperAdmin).map((item) => {
              const Icon = item.icon;
              const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href) && item.href !== "/panel/settings";
              const isExactActive = pathname === item.href;
              const active = item.exact ? isExactActive : isActive;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={clsx(
                    "flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all",
                    active
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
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
