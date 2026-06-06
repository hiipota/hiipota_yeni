"use client";

import { useEffect, useState } from "react";
import { 
  Clock, CheckCircle2, AlertCircle, 
  LayoutGrid, List as ListIcon, 
  Activity, PlusCircle, BarChart3, Settings
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { clsx } from "clsx";
import { toast } from "sonner";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";

// Components
import { TicketCardView } from "./components/TicketCardView";
import { TicketTableView } from "./components/TicketTableView";

export default function TicketDashboard() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"cards" | "table">("table");
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" }>({ key: "createdAt", direction: "desc" });
  
  const router = useRouter();
  const { data: session } = useSession();
  const isSuperAdmin = (session?.user as any)?.role === "SUPER_ADMIN";
  const isCompanyAdmin = (session?.user as any)?.role === "COMPANY_ADMIN";

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const res = await fetch("/api/tickets");
      if (!res.ok) throw new Error("Talepler yüklenemedi");
      const data = await res.json();
      setTickets(data);
    } catch (err) {
      toast.error("Talepler yüklenirken bir hata oluştu");
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (key: string) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc"
    }));
  };

  const getSortedData = (data: any[]) => {
    return [...data].sort((a, b) => {
      let aVal: any = a[sortConfig.key];
      let bVal: any = b[sortConfig.key];

      if (sortConfig.key === "template") { aVal = a.template.name; bVal = b.template.name; }
      else if (sortConfig.key === "category") { aVal = a.template.category; bVal = b.template.category; }
      else if (sortConfig.key === "requester") { aVal = `${a.requester.firstName} ${a.requester.lastName}`; bVal = `${b.requester.firstName} ${b.requester.lastName}`; }
      else if (sortConfig.key === "assignee") { aVal = a.assignee ? `${a.assignee.firstName} ${a.assignee.lastName}` : "Z-UNASSIGNED"; bVal = b.assignee ? `${b.assignee.firstName} ${b.assignee.lastName}` : "Z-UNASSIGNED"; }

      if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
  };

  const filteredTickets = getSortedData(
    tickets.filter(t => {
      const matchesSearch = t.subject.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           t.template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           t.template.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === "ALL" || t.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
  );

  const openCount = tickets.filter(t => t.status === "OPEN").length;
  const inProgressCount = tickets.filter(t => t.status === "IN_PROGRESS").length;
  const resolvedCount = tickets.filter(t => t.status === "RESOLVED").length;

  return (
    <div className="p-4 space-y-4 max-w-[1600px] mx-auto animate-in fade-in duration-500">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="TALEPLER & OPERASYON"
          subtitle="Tüm operasyonel taleplerinizi, teknik destek ihtiyaçlarınızı ve onay süreçlerinizi tek bir merkezden yönetin."
          icon={<PlusCircle className="w-6 h-6 text-indigo-500" />}
          onSearch={setSearchTerm}
          searchPlaceholder="Konu, şablon veya kategori ara..."
          rightContent={
            <div className="flex items-center gap-3">
              {(isSuperAdmin || isCompanyAdmin) && (
                <Link href="/panel/admin/tickets/templates" className="px-4 py-3 bg-white/5 border border-white/10 hover:bg-white/10 text-white/70 hover:text-white rounded-2xl text-[9px] font-black uppercase italic transition-all flex items-center gap-2">
                  <Settings className="w-3.5 h-3.5" /> Şablon Yönetimi
                </Link>
              )}
              <Link href="/panel/tickets/reports" className="px-4 py-3 bg-white/5 border border-white/10 hover:bg-white/10 text-white/70 hover:text-white rounded-2xl text-[9px] font-black uppercase italic transition-all flex items-center gap-2">
                <BarChart3 className="w-3.5 h-3.5" /> Raporlar
              </Link>
              <Link href="/panel/tickets/new" className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase italic shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-2 group">
                <PlusCircle className="w-4 h-4 group-hover:rotate-90 transition-transform" /> <span>Yeni Talep</span>
              </Link>
            </div>
          }
        />
      </div>

      <div id="module-stats" className="-mt-4">
        <DashboardStats 
          isSuperAdmin={true}
          stats={[
            { id: 'open_tickets', title: 'Açık Talepler', value: openCount, subtitle: 'Aksiyon Bekleyen', icon: <AlertCircle className="w-5 h-5" />, colorClass: openCount > 5 ? 'bg-rose-600' : 'bg-blue-600', detailType: 'table' },
            { id: 'in_progress_tickets', title: 'İşlemdekiler', value: inProgressCount, subtitle: 'Devam Eden Süreç', icon: <Clock className="w-5 h-5" />, colorClass: 'bg-amber-500', detailType: 'table' },
            { id: 'resolved_tickets', title: 'Tamamlanan', value: resolvedCount, subtitle: 'Son 30 Gün', icon: <CheckCircle2 className="w-5 h-5" />, colorClass: 'bg-emerald-600', detailType: 'table' },
            { id: 'avg_resolution_time', title: 'Ortalama Çözüm', value: '4.2 Sa', subtitle: 'Kapanış Süresi', icon: <Activity className="w-5 h-5" />, colorClass: 'bg-slate-900', detailType: 'table' }
          ]}
        />
      </div>

      <div className="flex justify-between items-center bg-slate-900/40 p-2 border border-slate-800 rounded-[2rem]">
        <div className="flex items-center gap-1 p-1 bg-black/20 rounded-xl">
          <button onClick={() => setViewMode("cards")} className={clsx("p-2 px-4 rounded-lg transition-all flex items-center gap-2 text-[10px] font-black uppercase italic", viewMode === "cards" ? "bg-indigo-600 text-white" : "text-slate-500 hover:text-slate-300")}>
            <LayoutGrid className="w-4 h-4" /> KARTLAR
          </button>
          <button onClick={() => setViewMode("table")} className={clsx("p-2 px-4 rounded-lg transition-all flex items-center gap-2 text-[10px] font-black uppercase italic", viewMode === "table" ? "bg-indigo-600 text-white" : "text-slate-500 hover:text-slate-300")}>
            <ListIcon className="w-4 h-4" /> LİSTE
          </button>
        </div>
        <select className="bg-transparent text-white text-[10px] font-black focus:outline-none cursor-pointer uppercase px-4 py-2 border border-slate-800 rounded-xl" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">TÜM DURUMLAR</option>
          <option value="OPEN">AÇIK TALEPLER</option>
          <option value="IN_PROGRESS">İŞLEMDE</option>
          <option value="RESOLVED">ÇÖZÜLDÜ</option>
        </select>
      </div>

      <div className="bg-slate-900/40 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        {loading ? (
          <div className="text-center py-10 text-slate-500 font-black text-xs uppercase tracking-widest italic animate-pulse">Veriler Çekiliyor...</div>
        ) : filteredTickets.length === 0 ? (
          <div className="text-center py-10 text-slate-600 font-bold uppercase text-xs italic tracking-widest">Kayıt Bulunamadı</div>
        ) : viewMode === "cards" ? (
          <TicketCardView tickets={filteredTickets} />
        ) : (
          <TicketTableView tickets={filteredTickets} sortConfig={sortConfig} onSort={handleSort} onRowClick={(id: string) => router.push(`/panel/tickets/${id}`)} />
        )}
      </div>
    </div>
  );
}
