
"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { 
  Clock, 
  Briefcase, 
  BarChart3, 
  Wallet, 
  ClipboardCheck, 
  ArrowRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Filter,
  Search,
  MoreVertical,
  Check,
  X,
  Send,
  Calendar,
  User,
  ShieldCheck,
  History,
  ArrowUpDown,
  Smartphone,
  Info,
  AlertTriangle
} from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";
import ModuleBanner from "@/components/ModuleBanner";
import { toast } from "sonner";
import Image from "next/image";

interface ApprovalTask {
  id: string;
  requestId: string;
  type: "LEAVE" | "EXPENSE" | "OVERTIME" | "WORKFLOW";
  title: string;
  subtitle: string;
  requester: {
    firstName: string;
    lastName: string;
    photoUrl?: string;
    department?: string;
  };
  date: string;
  startDate?: string;
  endDate?: string;
  amount?: number;
  currency?: string;
  description?: string;
  isCritical: boolean;
  priority: "HIGH" | "NORMAL";
  clashCount?: number;
  isOcrMismatch?: boolean;
}

export default function ApprovalsHub() {
  const { data: session } = useSession();
  const [isLoading, setIsLoading] = useState(true);
  const [tasks, setTasks] = useState<ApprovalTask[]>([]);
  const [filteredTasks, setFilteredTasks] = useState<ApprovalTask[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [standardReasons, setStandardReasons] = useState<any[]>([]);
  const [workloadStats, setWorkloadStats] = useState<any>(null);
  
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectionTarget, setRejectionTarget] = useState<{id: string, type: string} | null>(null);
  const [isClashModalOpen, setIsClashModalOpen] = useState(false);
  const [clashTarget, setClashTarget] = useState<ApprovalTask | null>(null);
  const [clashDetails, setClashDetails] = useState<any>(null);
  const [isClashLoading, setIsClashLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"PENDING" | "HISTORY">("PENDING");
  const [historyTasks, setHistoryTasks] = useState<any[]>([]);
  const [rejectionReason, setRejectionReason] = useState("");
  const [selectedStandardReason, setSelectedStandardReason] = useState("");
  const [aiSettings, setAiSettings] = useState<any>(null);

  const [counts, setCounts] = useState({
    leave: 0,
    performance: 0,
    expense: 0,
    workflow: 0
  });

  const fetchApprovals = async () => {
    setIsLoading(true);
    try {
      const [res, aiRes] = await Promise.all([
        fetch("/api/approvals"),
        fetch("/api/admin/tenant-settings"),
      ]);

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `Onay API hatası (${res.status})`);
      }

      const data = await res.json();
      const pending = Array.isArray(data.pending) ? data.pending : [];
      const history = Array.isArray(data.history) ? data.history : [];

      setTasks(pending);
      setFilteredTasks(pending);
      setHistoryTasks(history);
      setStandardReasons(Array.isArray(data.standardReasons) ? data.standardReasons : []);
      setWorkloadStats(data.workloadStats ?? null);

      if (aiRes.ok) {
        setAiSettings(await aiRes.json());
      } else {
        setAiSettings(null);
      }

      setCounts({
        leave: pending.filter((t: ApprovalTask) => t.type === "LEAVE").length,
        performance: 0,
        expense: pending.filter((t: ApprovalTask) => t.type === "EXPENSE").length,
        workflow: pending.filter((t: ApprovalTask) => t.type === "WORKFLOW").length,
      });
    } catch (e) {
      console.error("Data could not be loaded", e);
      toast.error("Onay listesi yüklenirken hata oluştu.");
      setTasks([]);
      setFilteredTasks([]);
      setHistoryTasks([]);
    }
    setIsLoading(false);
  };

  const handleExport = (task: ApprovalTask) => {
    const content = `
HIIPOTA ONAY DENETİM KAYDI (AUDIT TRAIL)
----------------------------------------
Talep ID: ${task.requestId}
Tür: ${task.type}
Başlık: ${task.title}
Talep Eden: ${task.requester.firstName} ${task.requester.lastName}
Departman: ${task.requester.department}
Talep Tarihi: ${new Date(task.date).toLocaleString('tr-TR')}
Durum: Bekliyor
Kritiklik: ${task.isCritical ? 'Evet' : 'Hayır'}
Açıklama: ${task.description || '-'}
----------------------------------------
Bu belge sistem tarafından otomatik oluşturulmuştur.
    `;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `denetim_${task.requestId}.txt`;
    a.click();
    toast.success("Denetim kaydı indirildi.");
  };

  useEffect(() => {
    fetchApprovals();
  }, []);

  useEffect(() => {
    let result = tasks;
    if (typeFilter !== "ALL") {
      result = result.filter(t => t.type === typeFilter);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(t => 
        t.requester.firstName.toLowerCase().includes(q) || 
        t.requester.lastName.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q)
      );
    }
    setFilteredTasks(result);
  }, [searchQuery, typeFilter, tasks]);

  const handleBulkAction = async (action: 'APPROVE' | 'REJECT') => {
    if (selectedIds.length === 0) return;
    
    if (action === 'REJECT' && !rejectionReason && !selectedStandardReason) {
      setRejectionTarget(null); // Bulk rejection
      setIsRejectModalOpen(true);
      return;
    }

    const items = tasks
      .filter(t => selectedIds.includes(t.id))
      .map(t => ({ id: t.id, type: t.type }));

    try {
      const res = await fetch("/api/approvals/bulk", {
        method: "POST",
        body: JSON.stringify({
          items,
          action,
          reason: rejectionReason,
          standardReasonId: selectedStandardReason
        })
      });
      
      if (res.ok) {
        toast.success(`${selectedIds.length} talep başarıyla ${action === 'APPROVE' ? 'onaylandı' : 'reddedildi'}.`);
        setSelectedIds([]);
        setRejectionReason("");
        setSelectedStandardReason("");
        setIsRejectModalOpen(false);
        fetchApprovals();
      }
    } catch (e) {
      toast.error("İşlem sırasında hata oluştu.");
    }
  };

  const handlePoke = async (id: string, type: string) => {
    try {
      const res = await fetch("/api/approvals/poke", {
        method: "POST",
        body: JSON.stringify({ id, type })
      });
      if (res.ok) {
        toast.success("Hatırlatma bildirimi gönderildi.");
      }
    } catch (e) {
      toast.error("Hatırlatma gönderilemedi.");
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredTasks.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredTasks.map(t => t.id));
    }
  };

  return (
    <div className="space-y-8 relative pb-20">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="MERKEZİ ONAY KONSOLU"
          subtitle="Tüm modüllerden gelen talepler tek havuzda. %85'e varan zaman tasarrufu ile operasyonel hızınızı artırın."
          icon={<Clock className="w-6 h-6 text-indigo-500" />}
        />
      </div>

      {/* Workload Alert Widget */}
      {workloadStats?.isOverloaded && (
        <div className="bg-rose-50 border border-rose-100 rounded-3xl p-6 flex items-center justify-between animate-in slide-in-from-top-4 duration-500">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm">
              <AlertTriangle className="w-6 h-6 text-rose-500" />
            </div>
            <div>
              <h4 className="text-sm font-black text-rose-900 uppercase">Yüksek Onay Yükü Tespiti</h4>
              <p className="text-xs text-rose-700 font-medium mt-1">{workloadStats.recommendation}</p>
            </div>
          </div>
          <Link href="/panel/settings/approvals" className="px-6 py-2.5 bg-rose-500 text-white rounded-xl text-xs font-bold hover:bg-rose-600 transition-all shadow-lg shadow-rose-500/20">
            Vekalet Ayarla
          </Link>
        </div>
      )}

      {/* Üst İstatistik Kartları */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { id: "LEAVE", name: "İzin Onayları", count: counts.leave, colorClass: "bg-blue-500", icon: <Briefcase className="w-5 h-5" /> },
          { id: "EXPENSE", name: "Masraf Onayları", count: counts.expense, colorClass: "bg-amber-500", icon: <Wallet className="w-5 h-5" /> },
          { id: "WORKFLOW", name: "Süreç Onayları", count: counts.workflow, colorClass: "bg-emerald-500", icon: <ClipboardCheck className="w-5 h-5" /> },
          { id: "CRITICAL", name: "Kritik Talepler", count: tasks.filter(t => t.isCritical).length, colorClass: "bg-rose-500", icon: <AlertCircle className="w-5 h-5" /> },
        ].map((stat) => {
          const isSelected = typeFilter === stat.id || (stat.id === "CRITICAL" && typeFilter === "ALL" && tasks.filter(t => t.isCritical).length > 0);
          const hasCount = stat.count > 0;
          return (
            <button 
              key={stat.id}
              onClick={() => setTypeFilter(stat.id === "CRITICAL" ? "ALL" : stat.id)}
              className={clsx(
                "group relative bg-white dark:bg-slate-900 border rounded-[1.5rem] p-3.5 text-left transition-all duration-300 flex items-center justify-between overflow-hidden w-full",
                isSelected 
                  ? "border-indigo-500 ring-2 ring-indigo-500/10" 
                  : "border-slate-100 dark:border-white/5",
                hasCount && stat.id === "CRITICAL" ? "ring-1 ring-rose-500/30 animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.1)]" : "",
                hasCount && stat.id !== "CRITICAL" ? "ring-1 ring-indigo-500/20 shadow-[0_0_15px_rgba(99,102,241,0.06)]" : "",
                hasCount ? "hover:shadow-lg cursor-pointer" : "cursor-default shadow-sm"
              )}
            >
              <div className="flex-1 flex items-center gap-3.5 relative z-10 w-full">
                <div className={clsx(
                  "w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-md transition-transform group-hover:scale-110 shrink-0", 
                  stat.colorClass
                )}>
                  {stat.icon}
                </div>
                <div className="flex-1 flex flex-col justify-center min-w-0">
                  <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider truncate leading-none">{stat.name}</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-2xl font-black tracking-tighter italic text-slate-900 dark:text-white leading-none">
                      {stat.count}
                    </span>
                    {hasCount && (
                      <svg className="w-10 h-5 text-indigo-500 dark:text-indigo-400 opacity-60 ml-2 animate-pulse" viewBox="0 0 40 20" fill="none">
                        <path d="M0,15 Q10,5 20,12 T40,5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                      </svg>
                    )}
                  </div>
                  <p className="text-[8px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-tight mt-1 truncate leading-none">
                    {hasCount ? "BEKLEYEN İŞLEM" : "TÜMÜ ONAYLANDI"}
                  </p>
                </div>
                {hasCount && (
                  <div className="w-8 h-8 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 flex items-center justify-center text-slate-300 group-hover:text-indigo-600 group-hover:bg-indigo-50 dark:group-hover:text-indigo-400 dark:group-hover:bg-indigo-500/10 transition-all duration-300 shrink-0 relative overflow-hidden">
                    <Clock className="w-4 h-4 absolute inset-0 m-auto transition-all duration-300 group-hover:opacity-0 group-hover:-translate-y-4" />
                    <ArrowRight className="w-4 h-4 absolute inset-0 m-auto text-indigo-600 dark:text-indigo-400 opacity-0 translate-y-4 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0" />
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Ana Havuz (Pool) */}
      <div className="bg-white border border-slate-100 rounded-[2.5rem] shadow-sm overflow-hidden">
        {/* Filtre Barı */}
        <div className="p-6 border-b border-slate-50 flex flex-wrap items-center justify-between gap-4 bg-slate-50/50">
          <div className="flex items-center gap-4 flex-1 min-w-[300px]">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Personel veya talep ara..."
                className="w-full pl-11 pr-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <select 
              className="px-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="ALL">Tüm Türler</option>
              <option value="LEAVE">İzinler</option>
              <option value="EXPENSE">Masraflar</option>
              <option value="OVERTIME">Fazla Mesailer</option>
              <option value="WORKFLOW">Süreçler</option>
            </select>

            <div className="flex bg-slate-100 p-1 rounded-2xl">
              <button 
                onClick={() => setActiveTab("PENDING")}
                className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'PENDING' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Bekleyenler
              </button>
              <button 
                onClick={() => setActiveTab("HISTORY")}
                className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'HISTORY' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Geçmiş
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {selectedIds.length > 0 && (
              <div className="flex items-center gap-2 animate-in fade-in zoom-in slide-in-from-right-4">
                <span className="text-xs font-bold text-indigo-600 mr-2">{selectedIds.length} Seçili</span>
                <button 
                  onClick={() => handleBulkAction('APPROVE')}
                  className="flex items-center gap-2 px-4 py-2.5 bg-emerald-500 text-white rounded-2xl text-xs font-bold hover:bg-emerald-600 shadow-lg shadow-emerald-500/20 transition-all"
                >
                  <Check className="w-4 h-4" /> Toplu Onay
                </button>
                <button 
                  onClick={() => handleBulkAction('REJECT')}
                  className="flex items-center gap-2 px-4 py-2.5 bg-rose-500 text-white rounded-2xl text-xs font-bold hover:bg-rose-600 shadow-lg shadow-rose-500/20 transition-all"
                >
                  <X className="w-4 h-4" /> Toplu Red
                </button>
              </div>
            )}
            <button className="p-2.5 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 transition-colors">
              <Smartphone className="w-4 h-4 text-slate-500" />
            </button>
            <button 
              onClick={fetchApprovals}
              className="p-2.5 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 transition-colors"
            >
              <Clock className="w-4 h-4 text-slate-500" />
            </button>
          </div>
        </div>

        {/* Liste */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/30">
                <th className="px-6 py-4 w-10">
                  <input 
                    type="checkbox" 
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    checked={selectedIds.length === filteredTasks.length && filteredTasks.length > 0}
                    onChange={toggleSelectAll}
                  />
                </th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Talep Sahibi</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Detaylar</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Tarih / Tutar</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                  {activeTab === 'PENDING' ? 'Durum / Öncelik' : 'Sonuç / Tarih'}
                </th>
                <th className="px-6 py-4 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center">
                    <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mx-auto mb-4" />
                    <p className="text-sm font-medium text-slate-500">Veriler yükleniyor...</p>
                  </td>
                </tr>
              ) : (activeTab === 'PENDING' ? filteredTasks : historyTasks).length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                      <CheckCircle2 className="w-8 h-8 text-slate-300" />
                    </div>
                    <p className="text-lg font-bold text-slate-400 uppercase italic">Kayıt Bulunamadı</p>
                    <p className="text-xs text-slate-400 mt-1">Bu kategoride gösterilecek bir veri yok.</p>
                  </td>
                </tr>
              ) : (
                (activeTab === 'PENDING' ? filteredTasks : historyTasks).map((task) => (
                  <tr key={task.id} className={`group hover:bg-indigo-50/30 transition-colors ${selectedIds.includes(task.id) ? 'bg-indigo-50/50' : ''}`}>
                    <td className="px-6 py-5">
                      <input 
                        type="checkbox" 
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        checked={selectedIds.includes(task.id)}
                        onChange={() => toggleSelect(task.id)}
                      />
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-100 overflow-hidden border-2 border-white shadow-sm relative">
                          {task.requester.photoUrl ? (
                            <img src={task.requester.photoUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs font-bold text-slate-400">
                              {task.requester.firstName[0]}{task.requester.lastName[0]}
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="text-sm font-bold text-slate-900">{task.requester.firstName} {task.requester.lastName}</div>
                          <div className="text-[10px] font-medium text-slate-500 uppercase tracking-tight">{task.requester.department}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-widest ${
                            task.type === 'LEAVE' ? 'bg-blue-100 text-blue-600' :
                            task.type === 'EXPENSE' ? 'bg-amber-100 text-amber-600' :
                            task.type === 'OVERTIME' ? 'bg-rose-100 text-rose-600' :
                            'bg-emerald-100 text-emerald-600'
                          }`}>
                            {task.type}
                          </span>
                          <span className="text-sm font-bold text-slate-800">{task.title}</span>
                          
                          {/* Clash Badge for Leave */}
                          {task.type === 'LEAVE' && (task.clashCount || 0) > 0 && (
                            <button 
                              onClick={async () => {
                                setClashTarget(task);
                                setIsClashModalOpen(true);
                                setIsClashLoading(true);
                                try {
                                  const res = await fetch(`/api/approvals/clashes?requestId=${task.requestId}`);
                                  const data = await res.json();
                                  setClashDetails(data);
                                } catch (err) {
                                  toast.error("Çakışma detayları yüklenemedi.");
                                }
                                setIsClashLoading(false);
                              }}
                              className="px-1.5 py-0.5 bg-rose-50 text-rose-600 rounded border border-rose-100 text-[9px] font-black animate-pulse"
                            >
                              {task.clashCount} ÇAKIŞMA
                            </button>
                          )}

                          {/* OCR Mismatch for Expense */}
                          {task.type === 'EXPENSE' && task.isOcrMismatch && (
                            <div title="OCR Verisi Girişle Eşleşmiyor" className="w-4 h-4 bg-rose-500 rounded-full flex items-center justify-center">
                              <AlertTriangle className="w-2.5 h-2.5 text-white" />
                            </div>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 font-medium">{task.subtitle}</div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {new Date(task.date).toLocaleDateString('tr-TR')}
                        </div>
                        {task.amount && (
                          <div className="text-xs font-black text-indigo-600">
                            {task.amount.toLocaleString('tr-TR')} {task.currency || '₺'}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex flex-col gap-1.5">
                        {activeTab === 'PENDING' ? (
                          <>
                            {task.isCritical && (
                              <div className="flex items-center gap-1 px-2 py-0.5 bg-rose-50 text-rose-600 rounded-lg border border-rose-100 w-fit">
                                <AlertCircle className="w-3 h-3" />
                                <span className="text-[9px] font-black uppercase tracking-widest italic">KRİTİK</span>
                              </div>
                            )}
                            <div className={`text-[10px] font-black uppercase tracking-widest w-fit px-2 py-0.5 rounded-lg border ${
                              task.priority === 'HIGH' ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-slate-50 text-slate-400 border-slate-100'
                            }`}>
                              {task.priority === 'HIGH' ? 'Yüksek Öncelik' : 'Normal'}
                            </div>
                          </>
                        ) : (
                          <div className={`text-[10px] font-black uppercase tracking-widest w-fit px-2 py-1 rounded-lg border ${
                            task.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-100'
                          }`}>
                            {task.status === 'APPROVED' ? 'ONAYLANDI' : 'REDDEDİLDİ'}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-5 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => handleExport(task)}
                          title="Döküm Al (Audit Trail)"
                          className="p-2 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 rounded-xl transition-all"
                        >
                          <History className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={async () => {
                            if (!aiSettings?.globalAiEnabled && !aiSettings?.useCompanyAi) {
                              toast.error("Yapay zeka sistemi şu an kapalı. Ayarlar > Yapay Zeka kısmından aktif edebilirsiniz.");
                              return;
                            }
                            toast.loading("Yapay zeka analiz ediyor...");
                            // In a real app, this would call a real AI endpoint with the context
                            setTimeout(() => {
                              toast.dismiss();
                              const risk = task.isCritical ? "Yüksek Risk: Bütçe aşımı veya zaman kısıtı var." : "Düşük Risk: Şirket politikalarına uygun görünüyor.";
                              alert(`AI Analizi (${aiSettings?.globalAiModel || "Varsayılan Model"}):\n\nTalep: ${task.title}\nDurum: ${risk}\n\nÖneri: Onaylanması tavsiye edilir.`);
                            }, 1500);
                          }}
                          title="Yapay Zeka Analizi"
                          className="p-2 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 rounded-xl transition-all"
                        >
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1-8.313-12.454z"/><path d="M14.5 12.5l2 2"/><path d="M16.5 10.5l2-2"/><path d="M11.5 7.5l-2-2"/><path d="M9.5 9.5l-2 2"/><path d="M12 11l.01 0"/></svg>
                        </button>
                        <button 
                          onClick={() => handlePoke(task.id, task.type)}
                          title="Dürt (Hatırlatma Gönder)"
                          className="p-2 text-slate-400 hover:text-amber-500 hover:bg-amber-50 rounded-xl transition-all"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => {
                            setRejectionTarget({ id: task.id, type: task.type });
                            setIsRejectModalOpen(true);
                          }}
                          className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                        >
                          <X className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={async () => {
                            const res = await fetch("/api/approvals/bulk", {
                              method: "POST",
                              body: JSON.stringify({ items: [{ id: task.id, type: task.type }], action: 'APPROVE' })
                            });
                            if (res.ok) {
                              toast.success("Onaylandı");
                              fetchApprovals();
                            }
                          }}
                          className="p-2 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-xl transition-all"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Info */}
        <div className="p-6 bg-slate-50/30 border-t border-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              <span>{tasks.filter(t => t.isCritical).length} Kritik Bekleyen</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>{tasks.length} Toplam Bekleyen</span>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            <Info className="w-3 h-3" />
            Onaylanan talepler otomatik olarak arşivlenir.
          </div>
        </div>
      </div>

      {/* Red Modal */}
      {isRejectModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in slide-in-from-bottom-4 duration-300">
            <div className="p-8 border-b border-slate-50 relative">
              <div className="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mb-4">
                <X className="w-8 h-8 text-rose-500" />
              </div>
              <h3 className="text-2xl font-black text-slate-900 uppercase">Talep Red Gerekçesi</h3>
              <p className="text-sm text-slate-500 font-medium mt-2">Lütfen reddetme nedenini belirtin. Bu bilgi talep sahibine iletilecektir.</p>
              <button onClick={() => setIsRejectModalOpen(false)} className="absolute top-8 right-8 p-2 hover:bg-slate-50 rounded-full text-slate-400 transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Standart Nedenler</label>
                <select 
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-rose-500/10 transition-all"
                  value={selectedStandardReason}
                  onChange={(e) => setSelectedStandardReason(e.target.value)}
                >
                  <option value="">Seçiniz...</option>
                  {standardReasons.map(r => (
                    <option key={r.id} value={r.id}>{r.reason}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Özel Not (Opsiyonel)</label>
                <textarea 
                  placeholder="Detaylı açıklama yazın..."
                  className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-3xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-rose-500/10 min-h-[120px] transition-all"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                />
              </div>
            </div>
            <div className="p-8 bg-slate-50/50 flex gap-4">
              <button 
                onClick={() => setIsRejectModalOpen(false)}
                className="flex-1 py-4 bg-white border border-slate-200 rounded-2xl text-sm font-black text-slate-500 hover:bg-slate-50 transition-all uppercase tracking-widest"
              >
                Vazgeç
              </button>
              <button 
                onClick={() => {
                  if (rejectionTarget) {
                    handleBulkAction('REJECT');
                  } else {
                    handleBulkAction('REJECT');
                  }
                }}
                className="flex-1 py-4 bg-rose-500 text-white rounded-2xl text-sm font-black hover:bg-rose-600 shadow-lg shadow-rose-500/20 transition-all uppercase tracking-widest"
              >
                Reddi Onayla
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Çakışma Modal (Pop-up) */}
      {isClashModalOpen && clashTarget && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in slide-in-from-bottom-4 duration-300">
            <div className="p-8 border-b border-slate-50 relative bg-rose-50/50">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4 shadow-sm">
                <Calendar className="w-8 h-8 text-rose-500" />
              </div>
              <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Departman Takvimi & Çakışma Analizi</h3>
              <p className="text-sm text-slate-500 font-medium mt-2">
                <span className="font-bold text-slate-900">{clashTarget.requester.firstName} {clashTarget.requester.lastName}</span>'in talebiyle çakışan onaylı izinler.
              </p>
              <button onClick={() => setIsClashModalOpen(false)} className="absolute top-8 right-8 p-2 hover:bg-white rounded-full text-slate-400 transition-colors shadow-sm">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-8 space-y-6 max-h-[60vh] overflow-y-auto">
              {isClashLoading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                  <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Takvim Verileri Analiz Ediliyor...</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Calendar/Timeline Visualization */}
                  <div className="bg-slate-900 rounded-3xl p-6 text-white overflow-hidden relative group">
                    <div className="flex items-center justify-between mb-6">
                      <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Takvim Görünümü (Mini Çizelge)</div>
                      <div className="px-2 py-1 bg-rose-500/20 text-rose-400 rounded text-[9px] font-bold border border-rose-500/20">KRİTİK DOLULUK</div>
                    </div>
                    
                    <div className="space-y-4">
                      {/* Base Request Row */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[9px] font-bold text-slate-500 uppercase tracking-tighter">
                          <span>{clashDetails?.baseRequest?.employeeName} (TALEBİ)</span>
                        </div>
                        <div className="h-6 bg-indigo-500/20 rounded-lg relative overflow-hidden">
                          <div className="absolute inset-y-0 left-[20%] right-[30%] bg-indigo-500 rounded-lg border border-indigo-400 shadow-[0_0_15px_rgba(79,70,229,0.4)] flex items-center justify-center text-[8px] font-black">
                            MEVCUT TALEP
                          </div>
                        </div>
                      </div>

                      {/* Clash Rows */}
                      {clashDetails?.clashes?.map((clash: any, i: number) => (
                        <div key={i} className="space-y-2">
                          <div className="flex items-center justify-between text-[9px] font-bold text-slate-400 uppercase tracking-tighter">
                            <span>{clash.employeeName}</span>
                            <span className="italic">{clash.type}</span>
                          </div>
                          <div className="h-4 bg-slate-800 rounded-md relative overflow-hidden">
                            <div 
                              className="absolute inset-y-0 bg-rose-500/60 rounded-md border border-rose-500/30"
                              style={{ 
                                left: `${10 + (i * 15)}%`, 
                                right: `${40 - (i * 10)}%` 
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                      <div className="text-[9px] font-black text-slate-400 uppercase mb-2">Talep Aralığı</div>
                      <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                        <span>{new Date(clashTarget.startDate!).toLocaleDateString('tr-TR')}</span>
                        <ArrowRight className="w-3 h-3 text-slate-300" />
                        <span>{new Date(clashTarget.endDate!).toLocaleDateString('tr-TR')}</span>
                      </div>
                    </div>
                    <div className="bg-rose-50 rounded-2xl p-4 border border-rose-100 flex items-center gap-3">
                      <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center shadow-sm">
                        <AlertTriangle className="w-4 h-4 text-rose-500" />
                      </div>
                      <div>
                        <div className="text-[9px] font-black text-rose-600 uppercase">Durum</div>
                        <div className="text-xs font-bold text-rose-900 leading-tight">Aynı tarihlerde {clashTarget.clashCount} onaylı izin var.</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            <div className="p-8 bg-slate-50/50 flex gap-4">
              <button 
                onClick={() => setIsClashModalOpen(false)}
                className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl text-sm font-black uppercase tracking-widest shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 transition-all"
              >
                Anladım
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ek Bilgi */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12">
        <div className="bg-slate-900 rounded-[2.5rem] p-10 text-white relative overflow-hidden group">
          <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl group-hover:scale-110 transition-transform duration-700" />
          <div className="relative z-10 space-y-6">
            <div className="w-14 h-14 bg-indigo-500/20 rounded-2xl flex items-center justify-center">
              <ShieldCheck className="w-8 h-8 text-indigo-400" />
            </div>
            <div>
              <h4 className="text-xl font-bold italic uppercase tracking-wider">Onay Vekalet Sistemi</h4>
              <p className="text-slate-400 text-sm font-medium leading-relaxed mt-2">
                Tatildeyken veya ofis dışındayken onay yetkinizi bir çalışma arkadaşınıza devredin. Süreçlerin tıkanmasını engelleyin.
              </p>
            </div>
            <Link href="/panel/settings/approvals" className="inline-flex items-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/20 rounded-2xl text-sm font-bold transition-all backdrop-blur-sm">
              Yetki Devret <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="bg-white border border-slate-100 rounded-[2.5rem] p-10 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="w-14 h-14 bg-rose-50 rounded-2xl flex items-center justify-center">
              <History className="w-8 h-8 text-rose-500" />
            </div>
            <div>
              <h4 className="text-xl font-bold italic uppercase tracking-wider text-slate-900">Tarihsel Arşiv</h4>
              <p className="text-slate-500 text-sm font-medium leading-relaxed mt-2">
                Daha önce verdiğiniz tüm kararları ve onay geçmişini inceleyin. Audit raporları için hazır veriye sahip olun.
              </p>
            </div>
          </div>
          <button className="mt-8 inline-flex items-center gap-2 px-6 py-3 bg-slate-50 hover:bg-slate-100 rounded-2xl text-sm font-bold text-slate-600 transition-all w-fit">
            Geçmişi Görüntüle <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
