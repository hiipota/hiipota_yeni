import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  Users, Briefcase, Megaphone, Clock, FileWarning, Package, Activity, LayoutDashboard
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import * as Widgets from "@/components/DashboardWidgets";
import CombinedWeatherTrafficBox from "@/components/CombinedWeatherTrafficBox";
import TenantSelectorNavigation from "@/components/TenantSelectorNavigation";
import { getOnboardingTracking } from "@/lib/onboarding";
import { MENU_DEFINITIONS } from "@/lib/menu-definitions";
import DashboardStats from "@/components/DashboardStats";
import LastLoginsMiniWidget from "@/components/LastLoginsMiniWidget";
import ModuleBanner from "@/components/ModuleBanner";

// Components
import { CelebrationList } from "./dashboard/components/CelebrationList";
import { QuickActions } from "./dashboard/components/QuickActions";
import { ActivityFeed } from "./dashboard/components/ActivityFeed";
import { ActionRequired } from "./dashboard/components/ActionRequired";

export const dynamic = "force-dynamic";

export default async function DashboardPage(props: { searchParams: Promise<{ tenantId?: string }> }) {
  const searchParams = await props.searchParams;
  const session = await getServerSession(authOptions);
  if (!session || !session.user) return null;

  const isSuperAdmin = session.user?.role === "SUPER_ADMIN";
  const isAdmin = session.user?.role === "COMPANY_ADMIN" || session.user?.role === "ADMIN";
  const isEmployee = session.user?.role === "EMPLOYEE";

  const selectedTenantId = isSuperAdmin ? searchParams.tenantId : null;
  const tenantId = (selectedTenantId || (session.user as any)?.tenantId) as string;

  const tenantFilter = (isSuperAdmin && !selectedTenantId) ? {} : { tenantId: tenantId };
  const userFilter = isEmployee ? { employee: { email: session.user?.email! } } : {};

  const [
    empCount,
    activeCount,
    passiveCount,
    assetCount,
    activitiesCount,
    unreadAnns,
    tenantsCount,
    allTenants,
    pendingLeaves,
    pendingExpenses,
    onboardingTracking,
    latestEmployees,
    latestAssets,
    latestAnnouncements,
    latestReviews,
    activityData,
    activeUsersCount
  ] = await Promise.all([
    prisma.employee.count({
      where: {
        ...tenantFilter,
        NOT: {
          user: {
            role: "SUPER_ADMIN"
          }
        }
      }
    }),
    prisma.employee.count({
      where: {
        ...tenantFilter,
        employmentStatus: "ACTIVE",
        NOT: {
          user: {
            role: "SUPER_ADMIN"
          }
        }
      }
    }),
    prisma.employee.count({
      where: {
        ...tenantFilter,
        employmentStatus: "PASSIVE",
        NOT: {
          user: {
            role: "SUPER_ADMIN"
          }
        }
      }
    }),
    prisma.asset.count({ where: { ...tenantFilter, ...userFilter } }),
    prisma.activity.count({ where: tenantFilter }),
    prisma.announcement.count({ where: { ...tenantFilter, status: "PUBLISHED", logs: { none: { userId: session.user?.id } } } }),
    prisma.tenant.count(),
    isSuperAdmin ? prisma.tenant.findMany({ select: { id: true, name: true } }) : [],
    prisma.leaveRequest.count({ where: { ...tenantFilter, status: "PENDING" } }),
    prisma.expense.count({ where: { ...tenantFilter, status: "PENDING" } }),
    getOnboardingTracking(tenantId!),
    prisma.employee.findMany({
      where: {
        ...tenantFilter,
        NOT: {
          user: {
            role: "SUPER_ADMIN"
          }
        }
      },
      include: {
        tenant: {
          select: {
            name: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      },
      take: 5
    }),
    prisma.asset.findMany({ where: { ...tenantFilter, ...userFilter }, include: { tenant: { select: { name: true } }, employee: { select: { firstName: true, lastName: true } } }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.announcement.findMany({ where: tenantFilter, include: { tenant: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.performanceReview.findMany({ where: { ...tenantFilter, ...userFilter }, include: { tenant: { select: { name: true } }, employee: { select: { firstName: true, lastName: true } } }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.activity.findMany({ where: { ...tenantFilter, type: "LOGIN", ...(isEmployee ? { userId: session.user?.id } : {}) }, orderBy: { createdAt: "desc" }, take: 20 }),
    (isSuperAdmin || (session.user as any)?.role === "ADMIN") && (prisma as any).sessionLog ? (prisma as any).sessionLog.count({ where: { status: "ACTIVE", lastSeenAt: { gte: new Date(Date.now() - 5 * 60 * 1000) }, ...(isSuperAdmin ? {} : { tenantId: tenantId! }) } }) : Promise.resolve(0)
  ]);

  const myOnboarding = isEmployee ? (Array.isArray(onboardingTracking) ? onboardingTracking.find((e: any) => e.email === session.user?.email) : null) : null;
  const missingDocsCount = myOnboarding ? (myOnboarding.totalDocs - myOnboarding.completedDocs) : 0;

  let perf = 0;
  const allReviews = await prisma.performanceReview.findMany({ where: tenantFilter });
  if (allReviews.length > 0) {
    const rawPerf = (allReviews.reduce((s: number, r: any) => s + (r.overallScore || 0), 0) / allReviews.length / 5) * 100;
    perf = isNaN(rawPerf) ? 0 : Math.round(rawPerf);
  }

  const activeModules = JSON.parse((session.user as any)?.activeModules || "[]");
  const hasModule = (id: string) => {
    if (isSuperAdmin) return true;
    const def = MENU_DEFINITIONS[id];
    if (def?.isCore) return true;
    return activeModules.includes(id);
  };

  return (
    <div className="space-y-8 relative">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          variant="dashboard"
          title={isSuperAdmin && !selectedTenantId ? "SİSTEM ÖZETİ" : `MERHABA, ${(session.user as any)?.name || session.user?.email}`}
          subtitle={isSuperAdmin && !selectedTenantId ? `${tenantsCount} Şirket genelinde ${empCount} personel yönetiliyor.` : "Bugün her şey kontrol altında. İşletmenizin nabzını buradan takip edebilirsiniz."}
          icon={<LayoutDashboard className="w-6 h-6 text-indigo-500" />}
          dashboardSelector={isSuperAdmin && !selectedTenantId && <div className="absolute top-0 left-1/2 -translate-x-1/2 no-print shrink-0"><TenantSelectorNavigation tenants={allTenants} currentTenantId={selectedTenantId} /></div>}
          dashboardStats={
            <div className="bg-white/5 backdrop-blur-xl rounded-xl p-2.5 border border-white/10 min-w-[140px] flex flex-col justify-center">
               <div className="flex items-center gap-2 text-[8px] font-black uppercase tracking-widest text-indigo-400 mb-1 italic">
                  <Clock className="w-2.5 h-2.5" /> {isSuperAdmin && !selectedTenantId ? "Genel Durum" : "Son Oturumlar"}
               </div>
               {isSuperAdmin && !selectedTenantId ? (
                  <div className="flex justify-between items-center text-[10px] font-bold italic gap-2"><span className="text-white/50 uppercase whitespace-nowrap">Şirket/Personel</span><span className="text-white">{tenantsCount} / {empCount}</span></div>
               ) : (
                  <LastLoginsMiniWidget initialLogins={(activityData || []).map((l: any) => ({ id: l.id, createdAt: l.createdAt.toISOString() }))} />
               )}
            </div>
          }
        />
      </div>

      <div id="dashboard-content" className="-mt-10" />
      <DashboardStats
        key="dashboard-stats-main"
        isSuperAdmin={isSuperAdmin}
        stats={[
          isEmployee ? { id: 'onboarding', title: "Eksik Evraklar�m", value: missingDocsCount, subtitle: missingDocsCount > 0 ? "Tamamlanmalı�" : "Hepsi Tamam", icon: <FileWarning className="w-6 h-6" />, colorClass: "bg-rose-500", detailType: 'table', detailPageUrl: "/panel/onboarding/tracking", data: myOnboarding?.files || [] } 
          : { id: 'employees', title: "Personel", value: empCount, subtitle: `${activeCount} Aktif, ${passiveCount} Pasif`, icon: <Users className="w-6 h-6" />, colorClass: "bg-indigo-600", detailType: 'table', apiEndpoint: "/api/employees", detailPageUrl: "/panel/employees", data: latestEmployees.map((e: any) => ({ id: e.id, name: `${e.firstName} ${e.lastName}`, title: e.title, dept: e.department, company: e.tenant.name })) },
          { id: "assets", title: "Zimmet Yönetimi", value: assetCount, subtitle: "TOPLAM VARLIK", icon: <Package className="w-6 h-6" />, colorClass: "bg-purple-600", detailType: 'table', apiEndpoint: "/api/assets", detailPageUrl: "/panel/assets", data: latestAssets.map((a: any) => ({ id: a.id, name: a.name, type: a.type, company: a.tenant.name, employee: a.employee ? `${a.employee.firstName} ${a.employee.lastName}` : 'Boşta' })) },
          (isSuperAdmin || isAdmin) ? { id: 'activeUsers', title: "Sistemdekiler", value: activeUsersCount, subtitle: isSuperAdmin ? "Anlık Aktif Kullanıcı" : "Şirketinizdeki Aktifler", icon: <Users className="w-6 h-6" />, colorClass: "bg-emerald-500", detailType: 'custom', detailPageUrl: "/panel/admin/active-sessions" } 
          : { id: 'performance', title: "Performans", value: `%${perf}`, subtitle: "Genel Başarı", icon: <Activity className="w-6 h-6" />, colorClass: "bg-emerald-500", detailType: 'performance', perfValue: perf, detailPageUrl: "/panel/performance", data: latestReviews.map((r: any) => ({ id: r.id, employee: r.employee ? `${r.employee.firstName} ${r.employee.lastName}` : "N/A", score: r.overallScore, period: r.period, company: r.tenant.name })) },
          { id: 'announcements', title: "Duyurular", value: unreadAnns, subtitle: "Okunmamış Mesaj", icon: <Megaphone className="w-6 h-6" />, colorClass: "bg-amber-500", detailType: 'table', apiEndpoint: "/api/announcements", detailPageUrl: "/panel/announcements", data: latestAnnouncements.map(a => ({ id: a.id, title: a.title, priority: a.priority, status: a.status, company: a.tenant.name })) }
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <ActionRequired isEmployee={isEmployee} pendingLeaves={pendingLeaves} pendingExpenses={pendingExpenses} unreadAnns={unreadAnns} missingDocsCount={missingDocsCount} />
        <ActivityFeed activityData={activityData} />
        {hasModule("employees") && <CelebrationList tenantId={tenantId} />}
        <QuickActions />
      </div>

      <div className="mt-12">
        <CombinedWeatherTrafficBox />
      </div>
    </div>
  );
}

