"use client";

import { useEffect, useState } from "react";
import { 
  Receipt, Plus, Clock, Wallet, CheckCircle2,
  PieChart as PieChartIcon, Map as MapIcon, ChevronRight, Activity,
  Settings
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { clsx } from "clsx";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";

// Sub-components
import ExpensesListView from "./components/ExpensesListView";
import ExpensesMapView from "./components/ExpensesMapView";
import ExpenseFilters from "./components/ExpenseFilters";

const CATEGORIES = [
  { id: "YEMEK", label: "Yemek & İkram" },
  { id: "ULASIM", label: "Ulaşım & Taksi" },
  { id: "KONAKLAMA", label: "Konaklama" },
  { id: "OFIS", label: "Ofis Malzemesi" },
  { id: "DIGER", label: "Diğer" },
];

const leafletStyles = `
  .custom-div-icon { background: transparent !important; border: none !important; }
  .leaflet-popup-content-wrapper { border-radius: 2rem !important; padding: 0 !important; overflow: hidden !important; box-shadow: 0 25px 50px -12px rgb(0 0 0 / 0.25) !important; }
  .leaflet-popup-content { margin: 0 !important; width: 250px !important; }
  .leaflet-container { font-family: inherit !important; }
`;

export default function ExpensesPage() {
  const { data: session } = useSession();
  const [expenses, setExpenses] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [status, setStatus] = useState("ALL");

  // Filters
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [category, setCategory] = useState("ALL");
  const [employeeId, setEmployeeId] = useState("ALL");
  const [employeesList, setEmployeesList] = useState<any[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(30);
  const [totalCount, setTotalCount] = useState(0);

  // Admin Actions
  const [actingExpenseId, setActingExpenseId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const isAdmin = session?.user?.role === "COMPANY_ADMIN" || session?.user?.role === "SUPER_ADMIN";
  const [isResponsible, setIsResponsible] = useState(false);
  const [tenantSettings, setTenantSettings] = useState<any>(null);
  
  // Map Specific Filters
  const [mapStatusFilter, setMapStatusFilter] = useState("ALL");
  const [mapDaysFilter, setMapDaysFilter] = useState("30");
  const [mapFitTrigger, setMapFitTrigger] = useState(0);

  useEffect(() => {
    if (session?.user?.tenantId) {
      fetchTenantSettings();
    }
  }, [session?.user?.tenantId]);

  const fetchTenantSettings = async () => {
    try {
      const res = await fetch('/api/admin/tenant-settings');
      if (res.ok) {
        const data = await res.json();
        setTenantSettings(data);
        const managers = JSON.parse(data.moduleManagers || "{}");
        const expenseManagers = managers.expense;
        if (Array.isArray(expenseManagers)) {
          if (expenseManagers.includes(session?.user?.id)) setIsResponsible(true);
        } else if (typeof expenseManagers === "string" && expenseManagers === session?.user?.id) {
          setIsResponsible(true);
        }
      }
    } catch (e) {}
  };

  const canSeeMap = isAdmin || isResponsible;

  useEffect(() => {
    fetchExpenses();
  }, [startDate, endDate, category, status, page, pageSize, employeeId]);

  useEffect(() => {
    fetchStats();
    if (isAdmin || isResponsible) {
      fetchEmployees();
    }
  }, [isAdmin, isResponsible]);

  const fetchEmployees = async () => {
    try {
      const res = await fetch("/api/employees?minimal=true");
      if (res.ok) {
        const data = await res.json();
        setEmployeesList(data.employees || []);
      }
    } catch (e) {}
  };

  const fetchExpenses = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);
      if (category !== "ALL") params.append("category", category);
      if (status !== "ALL") params.append("status", status);
      if (employeeId !== "ALL") params.append("employeeId", employeeId);
      params.append("page", page.toString());
      params.append("pageSize", pageSize.toString());

      const res = await fetch(`/api/expenses?${params.toString()}`);
      const data = await res.json();
      setExpenses(data.data || []);
      setTotalCount(data.total || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await fetch("/api/expenses/stats");
      const data = await res.json();
      setStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAction = async (id: string, actionStatus: string) => {
    const mapReason = (window as any).lastMapActionReason;
    if (actionStatus === 'REJECTED' && !rejectionReason && !mapReason) return;
    
    setIsProcessing(true);
    const finalReason = mapReason || (actionStatus === 'REJECTED' ? rejectionReason : null);

    try {
      const res = await fetch(`/api/expenses/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: actionStatus, rejectionReason: finalReason })
      });
      
      if (res.ok) {
        setActingExpenseId(null);
        setRejectionReason("");
        (window as any).lastMapActionReason = null;
        await Promise.all([fetchExpenses(), fetchStats()]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsProcessing(false);
    }
  };

  const getApproverNames = () => {
    if (!tenantSettings) return "Yönetici";
    try {
      const managers = JSON.parse(tenantSettings.moduleManagers || "{}");
      const expenseManagers = managers.expense;
      if (!expenseManagers) return "Yönetici";

      const managerIds = Array.isArray(expenseManagers) ? expenseManagers : [expenseManagers];
      const names = managerIds.map(id => {
        const emp = employeesList.find(e => e.id === id || e.userId === id);
        return emp ? `${emp.firstName} ${emp.lastName}` : null;
      }).filter(Boolean);

      return names.length > 0 ? names.join(", ") : "Yönetici";
    } catch (e) {
      return "Yönetici";
    }
  };

  const toggleExpenseMap = (id: string) => {
    setExpenses(prev => prev.map(e => e.id === id ? { ...e, showMap: !e.showMap } : e));
  };

  return (
    <div className="space-y-4">
      <style>{leafletStyles}</style>
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="MASRAF YÖNETİMİ"
          subtitle={isAdmin 
            ? "Şirket genelindeki harcamaları izleyin, analiz edin ve onay süreçlerini yönetin." 
            : "Kişisel harcamalarınızı dijitalleştirin ve onay durumlarını anlık takip edin."}
          icon={<Receipt className="w-6 h-6 text-emerald-500" />}
          onSearch={(q) => console.log("Search expenses:", q)}
          searchPlaceholder="Başlık, kategori veya personel ara..."
          rightContent={
            <div className="flex items-center gap-3">
              <Link 
                href="/panel/expense/settings" 
                className="flex items-center gap-2 px-4 py-3 bg-white/5 border border-white/10 hover:bg-white/10 text-white/60 hover:text-white rounded-2xl font-black text-[9px] uppercase italic transition-all"
              >
                <Settings className="w-3.5 h-3.5" />
                Ayarlar
              </Link>
              <Link 
                href="/panel/expense/reports" 
                className="flex items-center gap-2 px-4 py-3 bg-white/5 border border-white/10 hover:bg-white/10 text-white/60 hover:text-white rounded-2xl font-black text-[9px] uppercase italic transition-all"
              >
                <PieChartIcon className="w-3.5 h-3.5" />
                Raporlar
              </Link>
              <Link 
                href="/panel/expense/new" 
                className="flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-black text-[10px] uppercase italic shadow-lg shadow-emerald-600/20 transition-all group"
              >
                <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
                <span>Yeni Masraf</span>
              </Link>
            </div>
          }
        />
      </div>

      {stats && (
        <div id="module-stats" className="-mt-4">
          <DashboardStats 
            isSuperAdmin={isAdmin}
            stats={[
              {
                id: 'this_month_total',
                title: 'Bu Ay Toplam',
                value: `₺${(stats.thisMonthTotal || 0).toLocaleString('tr-TR')}`,
                subtitle: 'Onaylanan Harcama',
                icon: <Wallet className="w-5 h-5" />,
                colorClass: 'bg-emerald-600',
                detailType: 'performance',
                perfValue: 85
              },
              {
                id: 'pending_expenses',
                title: 'Bekleyen Talepler',
                value: (stats.summary || []).find((s:any) => s.status === 'PENDING')?._count || 0,
                subtitle: 'Aksiyon Bekleyen',
                icon: <Clock className="w-5 h-5" />,
                colorClass: 'bg-slate-900',
                detailType: 'table'
              },
              {
                id: 'avg_expense',
                title: 'Ortalama Masraf',
                value: '₺1,240',
                subtitle: 'İşlem Başına',
                icon: <Activity className="w-5 h-5" />,
                colorClass: 'bg-indigo-600',
                detailType: 'table'
              },
              {
                id: 'approval_rate',
                title: 'Onay Oranı',
                value: '%92',
                subtitle: 'Hızlı Geri Dönüş',
                icon: <CheckCircle2 className="w-5 h-5" />,
                colorClass: 'bg-blue-500',
                detailType: 'table'
              }
            ]}
          />
        </div>
      )}

      {/* Strategic Recommendation: Harcama Trend Analizi */}
      <div className="bg-gradient-to-br from-slate-900 to-indigo-950 p-10 rounded-[3.5rem] text-white shadow-2xl relative overflow-hidden group">
        <Activity className="absolute top-10 right-10 w-24 h-24 text-white/5 group-hover:scale-110 transition-transform duration-700" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-500/20 rounded-xl border border-indigo-500/30">
                <Activity className="w-5 h-5 text-indigo-400" />
              </div>
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-indigo-300">Stratejik Analiz</p>
            </div>
            <h3 className="text-3xl font-black tracking-tight">Harcama Trend Analizi</h3>
            <p className="text-slate-400 font-medium max-w-md">Geçen aya göre <span className="text-emerald-400 font-black">%12 tasarruf</span> sağlandı. Ofis harcamaları stabil, yemek masrafları düşüşte.</p>
          </div>
          
          <div className="flex items-end gap-2 h-24 shrink-0 px-4">
             {[30, 45, 35, 60, 40, 55, 70, 50, 65, 80, 45, 60].map((h, i) => (
               <div 
                key={i} 
                className="w-2 md:w-3 bg-gradient-to-t from-indigo-500 to-emerald-400 rounded-full opacity-60 hover:opacity-100 transition-all cursor-help"
                style={{ height: `${h}%` }}
                title={`Gün ${i+1}: ${h*10} ₺`}
               ></div>
             ))}
          </div>
        </div>
      </div>

      <div className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center gap-4">
            <div className="flex p-1 bg-slate-100 rounded-[2rem] w-fit">
              {["ALL", "PENDING", "APPROVED", "REJECTED"].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setStatus(tab)}
                  className={clsx(
                    "px-6 py-3 rounded-[1.8rem] text-xs font-black transition-all uppercase tracking-widest",
                    status === tab ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
                  )}
                >
                  {tab === "ALL" ? "Tümü" : tab === "PENDING" ? "Onay Bekliyor" : tab === "APPROVED" ? "Onaylandı" : "Reddedildi"}
                </button>
              ))}
            </div>

            {canSeeMap && (
              <button 
                onClick={() => document.getElementById('expense-map-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                className="flex items-center gap-2 px-8 py-4 bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white rounded-[1.8rem] font-black text-xs transition-all italic tracking-[0.1em] border-2 border-transparent shadow-sm shadow-indigo-100"
              >
                <MapIcon className="w-4 h-4" />
                HARİTADA GÖR
              </button>
            )}
          </div>

          <ExpenseFilters 
            showFilters={showFilters}
            setShowFilters={setShowFilters}
            startDate={startDate}
            setStartDate={setStartDate}
            endDate={endDate}
            setEndDate={setEndDate}
            category={category}
            setCategory={setCategory}
            employeeId={employeeId}
            setEmployeeId={setEmployeeId}
            employeesList={employeesList}
            categories={CATEGORIES}
          />

          <ExpensesListView 
            expenses={expenses}
            isLoading={isLoading}
            isAdmin={isAdmin}
            isResponsible={isResponsible}
            actingExpenseId={actingExpenseId}
            setActingExpenseId={setActingExpenseId}
            rejectionReason={rejectionReason}
            setRejectionReason={setRejectionReason}
            handleAction={handleAction}
            isProcessing={isProcessing}
            getApproverNames={getApproverNames}
            onToggleMap={toggleExpenseMap}
          />

          {/* Pagination */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 mt-8 px-4">
            <div className="flex items-center gap-4">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic">SAYFA BAŞI:</span>
              <div className="flex p-1 bg-slate-100 rounded-2xl">
                {[30, 50, 100].map((size) => (
                  <button
                    key={size}
                    onClick={() => { setPageSize(size); setPage(1); }}
                    className={clsx(
                      "px-4 py-1.5 rounded-xl text-[10px] font-black transition-all",
                      pageSize === size ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
                    )}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic">
                TOPLAM {totalCount} KAYIT | SAYFA {page} / {Math.ceil(totalCount / pageSize) || 1}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={page === 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  className="p-3 bg-white border border-slate-100 rounded-2xl text-slate-400 hover:text-emerald-600 disabled:opacity-30 transition-all shadow-sm"
                >
                  <ChevronRight className="w-4 h-4 rotate-180" />
                </button>
                <button
                  disabled={page >= Math.ceil(totalCount / pageSize)}
                  onClick={() => setPage(p => p + 1)}
                  className="flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-700 disabled:opacity-30 transition-all shadow-lg shadow-emerald-600/10"
                >
                  SONRAKİ
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {canSeeMap && (
            <ExpensesMapView 
              expenses={expenses}
              mapLoaded={mapLoaded}
              setMapLoaded={setMapLoaded}
              mapStatusFilter={mapStatusFilter}
              setMapStatusFilter={setMapStatusFilter}
              mapDaysFilter={mapDaysFilter}
              setMapDaysFilter={setMapDaysFilter}
              mapFitTrigger={mapFitTrigger}
              setMapFitTrigger={setMapFitTrigger}
              handleAction={handleAction}
              isAdmin={isAdmin}
              isResponsible={isResponsible}
              getApproverNames={getApproverNames}
            />
          )}
      </div>
    </div>
  );
}
