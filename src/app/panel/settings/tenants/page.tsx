import { Suspense } from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import TenantList from "./TenantList";
import TenantsPageTabs from "./TenantsPageTabs";
import { Building2, ShieldCheck, Zap } from "lucide-react";
import { clsx } from "clsx";

export default async function TenantsPage() {
  const session = await getServerSession(authOptions);

  if (session?.user?.role !== "SUPER_ADMIN") {
    redirect("/panel");
  }

  const tenantsRaw = await prisma.tenant.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { users: true },
      },
      employees: {
        select: { employmentStatus: true },
      },
      users: {
        where: { role: "COMPANY_ADMIN" },
        select: { email: true, username: true },
      },
    },
  });

  const tenants = tenantsRaw.map((t) => {
    const active = t.employees.filter((e) => e.employmentStatus === "ACTIVE").length;
    const passive = t.employees.filter((e) => e.employmentStatus !== "ACTIVE").length;
    return {
      ...t,
      _count: {
        ...t._count,
        activeEmployees: active,
        passiveEmployees: passive,
        totalEmployees: active + passive,
      },
      adminName: t.users?.[0]?.username || "Atanmadı",
      adminEmail: t.users?.[0]?.email || "Bilinmiyor",
    };
  });

  const totalEmployees = tenants.reduce((acc, t) => acc + t._count.activeEmployees, 0);
  const totalCapacity = tenants.reduce((acc, t) => acc + t.maxEmployees, 0);
  const avgUsage = totalCapacity > 0 ? Math.round((totalEmployees / totalCapacity) * 100) : 0;
  const expiringSoon = tenants.filter((t) => {
    if (!t.licenseEnd) return false;
    const diff = Math.ceil(
      (new Date(t.licenseEnd).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
    return diff < 30;
  }).length;

  const modulesPanel = (
    <div className="bg-white dark:bg-white/5 rounded-[2.5rem] shadow-sm border border-slate-100 dark:border-white/5 overflow-hidden">
      <TenantList initialTenants={tenants} />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-white/5 p-8 rounded-[2.5rem] border border-slate-100 dark:border-white/5 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-[0.03] pointer-events-none text-indigo-500">
          <Building2 size={160} />
        </div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-3xl bg-indigo-600 flex items-center justify-center text-white shadow-xl shadow-indigo-200">
              <Building2 className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                Şirket (Tenant) Yönetimi
              </h1>
              <div className="flex items-center gap-4 mt-1">
                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Süper Admin
                </span>
                <span className="w-1 h-1 rounded-full bg-slate-300" />
                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <Zap className="w-3.5 h-3.5 text-amber-500" /> {tenants.length} Şirket
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-10">
          <div className="bg-slate-50 dark:bg-white/5 p-4 rounded-2xl border border-slate-100 dark:border-white/5">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic mb-1">
              Toplam Şirket
            </p>
            <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter">
              {tenants.length}
            </p>
          </div>
          <div className="bg-slate-50 dark:bg-white/5 p-4 rounded-2xl border border-slate-100 dark:border-white/5">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic mb-1">
              Toplam Personel
            </p>
            <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter">
              {totalEmployees}{" "}
              <span className="text-xs text-slate-400 font-bold">/ {totalCapacity}</span>
            </p>
          </div>
          <div className="bg-slate-50 dark:bg-white/5 p-4 rounded-2xl border border-slate-100 dark:border-white/5">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic mb-1">
              Kapasite
            </p>
            <p className="text-2xl font-black text-indigo-600 tracking-tighter">%{avgUsage}</p>
          </div>
          <div className="bg-slate-50 dark:bg-white/5 p-4 rounded-2xl border border-slate-100 dark:border-white/5">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic mb-1">
              Kritik Sözleşme
            </p>
            <p
              className={clsx(
                "text-2xl font-black tracking-tighter",
                expiringSoon > 0 ? "text-rose-500 animate-pulse" : "text-emerald-500"
              )}
            >
              {expiringSoon}
            </p>
          </div>
        </div>
      </div>

      <Suspense fallback={<div className="h-24 animate-pulse bg-slate-100 rounded-2xl" />}>
        <TenantsPageTabs modulesPanel={modulesPanel} />
      </Suspense>
    </div>
  );
}
