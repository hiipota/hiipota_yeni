import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import { Suspense } from "react";
import { MenuOrderProvider } from "@/context/MenuOrderContext";
import LocationGuard from "@/components/LocationGuard";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { AIInsightWidget, GlobalSearch, UserActivityTracker, VersionDisplay, RouteAlarmTracker, GlobalWidgetModals, AnomalyPopup, ModuleDisabledToast, LastChangeStamp } from "@/components/ClientWidgets";

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  const anomalies = session?.user?.role === "SUPER_ADMIN" && (prisma as any).anomaly
    ? await (prisma as any).anomaly.findMany({ where: { isRead: false }, orderBy: { createdAt: 'desc' } }) 
    : [];

  return (
    <MenuOrderProvider>
      <LocationGuard>
        <UserActivityTracker />
        <Suspense fallback={null}>
          <ModuleDisabledToast />
        </Suspense>
        {anomalies.length > 0 && <AnomalyPopup initialAnomalies={anomalies} />}
        <div className="flex bg-background min-h-screen transition-colors duration-500 overflow-hidden">
          <Sidebar />
          <div className="flex-1 flex flex-col min-w-0 h-screen">
            <Header />
            <main className="flex-1 p-6 lg:p-10 overflow-y-auto scroll-smooth">
              <div className="max-w-[1600px] mx-auto space-y-8 pb-20">
                {children}
              </div>
            </main>
          </div>
          <GlobalSearch />
          <AIInsightWidget />

          {/* Fixed Version Widget (Shifted left to not overlap with MascotGaze) */}
          <div className="fixed bottom-9 right-24 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md py-1.5 px-3 rounded-xl border border-gray-100 dark:border-white/5 shadow-lg animate-in slide-in-from-right-4 duration-500 hover:scale-105 transition-transform">
            <VersionDisplay />
          </div>
          <LastChangeStamp />
        </div>
      </LocationGuard>
    </MenuOrderProvider>
  );
}

