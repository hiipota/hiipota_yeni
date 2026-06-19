"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { clsx } from "clsx";
import { Building2, History } from "lucide-react";
import TenantBackupsPanel from "./TenantBackupsPanel";

export default function TenantsPageTabs({ modulesPanel }: { modulesPanel: React.ReactNode }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tab = searchParams.get("tab") === "backups" ? "backups" : "modules";

  const setTab = (next: "modules" | "backups") => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "backups") params.set("tab", "backups");
    else params.delete("tab");
    const q = params.toString();
    router.replace(`/panel/settings/tenants${q ? `?${q}` : ""}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 border-b border-slate-100 pb-2">
        <button
          type="button"
          onClick={() => setTab("modules")}
          className={clsx(
            "px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all",
            tab === "modules"
              ? "bg-indigo-600 text-white shadow-md"
              : "text-slate-500 hover:bg-slate-50"
          )}
        >
          <Building2 className="w-4 h-4" />
          Modüller & Lisans
        </button>
        <button
          type="button"
          onClick={() => setTab("backups")}
          className={clsx(
            "px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all",
            tab === "backups"
              ? "bg-indigo-600 text-white shadow-md"
              : "text-slate-500 hover:bg-slate-50"
          )}
        >
          <History className="w-4 h-4" />
          Yedekler & İmha
        </button>
      </div>

      {tab === "modules" ? modulesPanel : <TenantBackupsPanel />}
    </div>
  );
}
