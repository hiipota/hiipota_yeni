"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import { FileText, Settings2, Zap } from "lucide-react";
import MailStudioScopeBar from "@/components/mail/MailStudioScopeBar";
import {
  mailStudioHref,
  MailStudioScopeProvider,
  useMailStudioScope,
} from "@/components/mail/mail-studio-scope";

const SECTION_TABS = [
  { href: "/panel/settings/mail-studio/templates", label: "Şablonlar", icon: FileText },
  { href: "/panel/settings/mail-studio/automation", label: "Otomasyon", icon: Zap },
  { href: "/panel/settings/mail-studio/settings", label: "Genel Ayarlar", icon: Settings2 },
] as const;

function MailStudioShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const scope = useMailStudioScope();
  const tenantId = scope?.effectiveTenantId;

  return (
    <div className="space-y-6">
      <MailStudioScopeBar />

      <div className="flex flex-wrap gap-2 p-1 bg-white border border-slate-200 rounded-xl shadow-sm">
        {SECTION_TABS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          const linkHref = mailStudioHref(href, tenantId);
          return (
            <Link
              key={href}
              href={linkHref}
              className={clsx(
                "flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all",
                active
                  ? "bg-indigo-600 text-white shadow-md"
                  : "text-slate-600 hover:bg-slate-50"
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          );
        })}
      </div>
      {children}
    </div>
  );
}

export default function MailStudioShell({ children }: { children: React.ReactNode }) {
  return (
    <MailStudioScopeProvider>
      <MailStudioShellInner>{children}</MailStudioShellInner>
    </MailStudioScopeProvider>
  );
}
