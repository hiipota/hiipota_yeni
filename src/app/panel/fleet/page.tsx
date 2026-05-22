"use client";

import { useState, useEffect, Suspense } from "react";
import { 
  Car, ShieldAlert, ClipboardList, 
  Search, Clock, Loader2, Wallet, 
  Scale, ShieldCheck, Zap, FileSearch, Settings2
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";

// Components
import { ReportToggle, MiniReportItem } from "./components/FleetReportItems";
import { FleetVehicleItem } from "./components/FleetVehicleItem";
import { FleetComplianceChart } from "./components/FleetComplianceChart";
import { FleetTimeline } from "./components/FleetTimeline";

interface FleetStats {
  summary: {
    totalVehicles: number;
    criticalVehicles: number;
    totalRisk: number;
  };
  chartData: {
    pie: { name: string; value: number; color: string }[];
  };
  riskReport: {
    expiring: { plate: string; detail: string }[];
    missing: { plate: string; detail: string }[];
    financial: { plate: string; detail: string }[];
    smartRecommendation: string;
  };
  vehicles: any[];
}

function FleetDashboardContent() {
  const searchParams = useSearchParams();
  const tenantId = searchParams.get("tenantId");
  const [data, setData] = useState<FleetStats | null>(null);
  const [timeline, setTimeline] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeReport, setActiveReport] = useState("30day");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const query = tenantId ? `?tenantId=${tenantId}` : "";
    setLoading(true);
    
    Promise.all([
      fetch(`/api/fleet/stats${query}`).then(r => r.json()),
      fetch(`/api/fleet/timeline${query}`).then(r => r.json())
    ])
    .then(([statsData, timelineData]) => {
      setData(statsData.error ? null : statsData);
      setTimeline(Array.isArray(timelineData) ? timelineData : []);
      setLoading(false);
    })
    .catch(() => setLoading(false));
  }, [tenantId]);

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
      <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
      <p className="text-slate-400 font-black italic uppercase tracking-widest text-[10px]">Kurumsal Veriler Analiz Ediliyor...</p>
    </div>
  );

  const filteredVehicles = data?.vehicles?.filter(v => 
    v.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    v.vehicleDetail?.plate?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  return (
    <div className="space-y-4 animate-in fade-in duration-700">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="FİLO AI MERKEZİ"
          subtitle="Kurumsal araç filonuzu, finansal ve hukuki riskleri tek bir merkezden yapay zeka desteğiyle yönetin."
          icon={<Car className="w-6 h-6 text-indigo-500" />}
          rightContent={
            <div className="flex gap-2">
              <Link href="/panel/fleet/settings" className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition-all flex items-center gap-2 group">
                <Settings2 className="w-5 h-5 group-hover:rotate-45 transition-transform" />
              </Link>
              <Link href="/panel/fleet/analysis" className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-black uppercase italic shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-2 group">
                <Zap className="w-3 h-3 group-hover:rotate-90 transition-transform" />
                <span>Yeni Analiz Başlat</span>
              </Link>
            </div>
          }
        />
      </div>

      <div id="module-stats" className="-mt-4">
        <DashboardStats 
          isSuperAdmin={true}
          stats={[
            { id: 'fleet_assets', title: 'Toplam Varlık', value: data?.summary?.totalVehicles ?? 0, subtitle: 'Aktif Filo Kaydı', icon: <Car className="w-5 h-5" />, colorClass: 'bg-indigo-600', detailType: 'table' },
            { id: 'fleet_risk', title: 'Mali Risk', value: data?.summary ? `${(data.summary.totalRisk || 0).toLocaleString()} ₺` : "0 ₺", subtitle: 'Gecikmiş Ödemeler', icon: <Wallet className="w-5 h-5" />, colorClass: 'bg-amber-500', detailType: 'table' },
            { id: 'fleet_compliance', title: 'Yasal Uyum', value: data?.summary ? (data.summary.criticalVehicles === 0 ? "%100" : "%85") : "-", subtitle: 'Belge ve Muayene', icon: <Scale className="w-5 h-5" />, colorClass: 'bg-emerald-600', detailType: 'performance', perfValue: data?.summary?.criticalVehicles === 0 ? 100 : 85 },
            { id: 'fleet_threat', title: 'Kritik Tehdit', value: data?.summary?.criticalVehicles ?? 0, subtitle: 'Acil Müdahale', icon: <ShieldAlert className="w-5 h-5" />, colorClass: (data?.summary?.criticalVehicles ?? 0) > 0 ? 'bg-rose-600' : 'bg-slate-500', detailType: 'table' }
          ]}
        />
      </div>

      <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
          <div>
            <h3 className="text-xl font-black italic uppercase tracking-tighter text-slate-900 flex items-center gap-3">
              <ClipboardList className="w-6 h-6 text-indigo-600" /> Risk Denetim Raporu
            </h3>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic mt-1 ml-9">Otomatik Sınıflandırılmış 3 Kritik Analiz Maddesi</p>
          </div>
          <div className="flex gap-2 p-1.5 bg-slate-100 rounded-2xl">
             <ReportToggle active={activeReport === "30day"} onClick={() => setActiveReport("30day")} label="30 Gün Altı" />
             <ReportToggle active={activeReport === "missing"} onClick={() => setActiveReport("missing")} label="Eksik Belgeler" />
             <ReportToggle active={activeReport === "finance"} onClick={() => setActiveReport("finance")} label="Finansal Risk" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
           <div className={`p-8 rounded-[2.5rem] border transition-all duration-500 ${activeReport === "30day" ? "bg-amber-50 border-amber-200 scale-105" : "bg-slate-50/50 border-transparent"}`}>
              <div className="flex items-center gap-3 mb-6">
                 <div className="p-2 bg-amber-500 text-white rounded-xl shadow-lg shadow-amber-200"><Clock className="w-5 h-5" /></div>
                 <span className="text-[11px] font-black uppercase italic text-amber-700">Vadesi Yaklaşanlar</span>
              </div>
              <div className="space-y-4">
                 {data?.riskReport?.expiring?.map((item, idx) => <MiniReportItem key={idx} plate={item.plate} detail={item.detail} />)}
                 {(!data?.riskReport?.expiring || data.riskReport.expiring.length === 0) && <p className="text-[10px] text-slate-400 font-bold italic">Kritik kayıt bulunamadı.</p>}
              </div>
           </div>

           <div className={`p-8 rounded-[2.5rem] border transition-all duration-500 ${activeReport === "missing" ? "bg-rose-50 border-rose-200 scale-105" : "bg-slate-50/50 border-transparent"}`}>
              <div className="flex items-center gap-3 mb-6">
                 <div className="p-2 bg-rose-500 text-white rounded-xl shadow-lg shadow-rose-200"><FileSearch className="w-5 h-5" /></div>
                 <span className="text-[11px] font-black uppercase italic text-rose-700">Eksik Belgeler</span>
              </div>
              <div className="space-y-4">
                 {data?.riskReport?.missing?.map((item, idx) => <MiniReportItem key={idx} plate={item.plate} detail={item.detail} />)}
                 {(!data?.riskReport?.missing || data.riskReport.missing.length === 0) && <p className="text-[10px] text-slate-400 font-bold italic">Eksik belge bulunamadı.</p>}
              </div>
           </div>

           <div className={`p-8 rounded-[2.5rem] border transition-all duration-500 ${activeReport === "finance" ? "bg-indigo-50 border-indigo-200 scale-105" : "bg-slate-50/50 border-transparent"}`}>
              <div className="flex items-center gap-3 mb-6">
                 <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-lg shadow-indigo-200"><Wallet className="w-5 h-5" /></div>
                 <span className="text-[11px] font-black uppercase italic text-indigo-700">Finansal Riskler</span>
              </div>
              <div className="space-y-4">
                 {data?.riskReport?.financial?.map((item, idx) => <MiniReportItem key={idx} plate={item.plate} detail={item.detail} />)}
                 {(!data?.riskReport?.financial || data.riskReport.financial.length === 0) && <p className="text-[10px] text-slate-400 font-bold italic">Mali risk bulunamadı.</p>}
              </div>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-8">
          <FleetComplianceChart data={data?.chartData?.pie} />
          <FleetTimeline events={timeline} />
          <div className="bg-indigo-600 p-10 rounded-[3rem] text-white shadow-2xl relative overflow-hidden">
             <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
             <div className="flex items-center gap-3 mb-6">
                <ShieldCheck className="w-6 h-6 text-indigo-200" />
                <h3 className="text-sm font-black uppercase italic tracking-widest">Akıllı Öneriler</h3>
             </div>
             <p className="text-sm font-bold leading-relaxed italic opacity-90">
               "{data?.riskReport?.smartRecommendation || 'Filonuz analiz ediliyor, şu an için kritik bir uyarı bulunmuyor.'}"
             </p>
          </div>
        </div>

        <div className="lg:col-span-2">
           <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
                <div>
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Son Kayıtlı Araçlar</h3>
                  <p className="text-[9px] text-slate-300 font-bold uppercase mt-1 italic">Hızlı Arama ve Takip</p>
                </div>
                <div className="flex items-center gap-4 w-full md:w-auto">
                  <div className="relative flex-1 md:w-64">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                    <input type="text" placeholder="Plaka veya araç ara..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-11 pr-6 py-3 bg-slate-50 rounded-2xl border-none text-xs font-bold focus:ring-2 focus:ring-indigo-600 outline-none transition-all" />
                  </div>
                  <Link href="/panel/fleet/list" className="text-[10px] font-black text-indigo-600 uppercase hover:underline italic shrink-0">Tümünü Gör</Link>
                </div>
              </div>

              <div className="space-y-4">
                {filteredVehicles.map((v: any) => <FleetVehicleItem key={v.id} vehicle={v} />)}
                {filteredVehicles.length === 0 && <div className="text-center py-10"><p className="text-slate-400 font-black italic uppercase tracking-widest text-[10px]">Aradığınız kriterde araç bulunamadı.</p></div>}
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}

export default function FleetDashboard() {
  return (
    <Suspense fallback={<div className="flex flex-col items-center justify-center h-[60vh] gap-4"><Loader2 className="w-12 h-12 text-indigo-600 animate-spin" /><p className="text-slate-400 font-black italic uppercase tracking-widest text-[10px]">Kurumsal Veriler Analiz Ediliyor...</p></div>}>
      <FleetDashboardContent />
    </Suspense>
  );
}
