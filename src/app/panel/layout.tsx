import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import { MenuOrderProvider } from "@/context/MenuOrderContext";
import LocationGuard from "@/components/LocationGuard";
import AIInsightWidget from "@/components/AIInsightWidget";
import GlobalSearch from "@/components/GlobalSearch";
import UserActivityTracker from "@/components/UserActivityTracker";
import VersionDisplay from "@/components/VersionDisplay";
import AnomalyPopup from "@/components/AnomalyPopup";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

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

          {/* Fixed Version & Mascot Widget */}
          <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-2 pl-4 rounded-2xl border border-gray-100 dark:border-white/5 shadow-2xl animate-in slide-in-from-right-4 duration-500 group hover:scale-105 transition-transform">
            <VersionDisplay />
            <div className="w-10 h-10 bg-indigo-50 dark:bg-indigo-500/10 rounded-xl flex items-center justify-center border border-indigo-100 dark:border-indigo-500/20 overflow-hidden relative">
               <img 
                src="/assets/hiipota-mascot.png" 
                alt="Mascot" 
                className="w-8 h-8 object-contain animate-float"
              />
            </div>
          </div>
        </div>
      </LocationGuard>
    </MenuOrderProvider>
  );
}
