"use client";

import { useState, useEffect, useMemo } from "react";
import { useSession } from "next-auth/react";
import { 
  ClipboardCheck, Plus, Loader2, Globe, Download, Bell, Activity, Settings2, Lock
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import TenantSelector from "@/components/TenantSelector";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";

// Components
import { CreateSurveyModal } from "./components/CreateSurveyModal";
import { FillSurveyModal } from "./components/FillSurveyModal";
import { SurveyResultsModal } from "./components/SurveyResultsModal";
import { SurveySettingsModal } from "./components/SurveySettingsModal";
import { BulkReminderModal, SimulatedEmailModal, ReminderStatsModal, UserReminderHistoryModal } from "./components/ReminderModals";
import { DebugModal } from "./components/DebugModal";
import { SurveyAdminTable } from "./components/SurveyAdminTable";
import { SurveyPersonnelGrid } from "./components/SurveyPersonnelGrid";

interface Survey { 
  id: string; 
  title: string; 
  description: string | null; 
  status: string; 
  isAnonymous: boolean; 
  startDate: string | null; 
  endDate: string | null; 
  tenantId: string;
  tenant?: { id: string; name: string };
  aiAnalysisDone?: boolean;
  hasResponded?: boolean;
  _count: { responses: number; questions: number; sentEmails?: number }; 
}

export default function SurveysPage({ initialShowCreate = false }: { initialShowCreate?: boolean }) {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const isCompanyAdmin = session?.user?.role === "COMPANY_ADMIN";
  const isAdmin = isSuperAdmin || isCompanyAdmin;
  const authorizedModules = (session?.user as any)?.authorizedModules || [];
  const hasAccess = isAdmin || authorizedModules.includes("surveys");

  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  const [showDebug, setShowDebug] = useState(false);
  const [debugData, setDebugData] = useState<any>(null);
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modals
  const [showCreate, setShowCreate] = useState(initialShowCreate);
  const [showSettings, setShowSettings] = useState(false);
  const [selectedSurvey, setSelectedSurvey] = useState<any>(null);
  const [showFill, setShowFill] = useState<string | null>(null);
  const [showResults, setShowResults] = useState<string | null>(null);
  const [showReminderModal, setShowReminderModal] = useState(false);
  const [reminderUsers, setReminderUsers] = useState<any[]>([]);
  const [showSimulatedEmail, setShowSimulatedEmail] = useState(false);
  const [emailDetails, setEmailDetails] = useState({to: 0, targets: "", subject: "", body: ""});
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [reminderStats, setReminderStats] = useState<any>({});
  const [showUserReminderHistory, setShowUserReminderHistory] = useState(false);
  const [selectedUserHistory, setSelectedUserHistory] = useState<any>(null);
  const [personnelMode, setPersonnelMode] = useState(false);
  const [participationBadge, setParticipationBadge] = useState<{title: string, date: string} | null>(null);

  const [sortConfig, setSortConfig] = useState<{key: string, direction: 'asc'|'desc'} | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const activeTenantId = ((isSuperAdmin ? (selectedTenantId || searchParams.get("tenantId")) : (session?.user as any)?.tenantId) || null) as string | null;

  const fetchSurveys = async () => {
    setLoading(true);
    try {
      const tid = activeTenantId || "";
      const res = await fetch(`/api/surveys?tenantId=${tid}`);
      if (!res.ok) throw new Error("Anketler alınamadı");
      const data = await res.json();
      setDebugData(data);
      setSurveys(data.surveys || []);
    } catch (err) {
      toast.error("Anket verileri yüklenirken bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session) {
      fetchSurveys();
      const fillId = searchParams.get("fill");
      if (fillId) setTimeout(() => setShowFill(fillId), 1000);
    }
  }, [activeTenantId, session, searchParams]);

  const toggleStatus = async (id: string, current: string) => {
    const next = current === "DRAFT" ? "ACTIVE" : current === "ACTIVE" ? "CLOSED" : "DRAFT";
    await fetch(`/api/surveys/${id}`, { 
      method: "PATCH", 
      headers: { "Content-Type": "application/json" }, 
      body: JSON.stringify({ status: next }) 
    });
    fetchSurveys();
  };

  const deleteSurvey = async (survey: any) => {
    const msg = isSuperAdmin 
      ? `Şirket: ${survey.tenant?.name}\nAnket: ${survey.title}\n\nBu anketi kalıcı olarak silmek istediğinizden emin misiniz?`
      : "Anketi silmek istediğinize emin misiniz?";
    if (!confirm(msg)) return;
    await fetch(`/api/surveys/${survey.id}`, { method: "DELETE" });
    fetchSurveys();
  };

  const handleBulkReminder = () => {
    const currentStats = JSON.parse(localStorage.getItem('cma_reminder_stats') || '{}');
    const users = Array.from({length: 12}).map((_, i) => {
      const companyName = surveys[i % (surveys.length || 1)]?.tenant?.name || 'Bilinmeyen Şirket';
      const uid = `u${i}`;
      const userStat = currentStats[uid];
      const totalReminders = userStat ? Object.values(userStat.counts as Record<string, number>).reduce((a,b)=>a+b,0) : 0;
      return {
        id: uid,
        name: `Personel ${i+1}`,
        email: `personel${i+1}@sirket.com`,
        company: companyName,
        selected: true,
        reminderCount: totalReminders
      };
    });
    setReminderUsers(users);
    setShowReminderModal(true);
  };

  const sendReminders = () => {
    const selected = reminderUsers.filter(u => u.selected);
    if (selected.length === 0) { toast.error("Kişi seçin"); return; }
    
    const currentStats = JSON.parse(localStorage.getItem('cma_reminder_stats') || '{}');
    const role = isSuperAdmin ? 'Süper Admin' : (isAdmin ? 'Şirket Yöneticisi' : 'Yetkili Personel');
    const now = new Date().toLocaleString("tr-TR");

    selected.forEach(u => {
       if (!currentStats[u.id]) {
         currentStats[u.id] = { name: u.name, company: u.company, counts: { 'Süper Admin': 0, 'Şirket Yöneticisi': 0, 'Yetkili Personel': 0 }, history: [] };
       }
       currentStats[u.id].counts[role] += 1;
       currentStats[u.id].history.push({ role, timestamp: now });
    });
    localStorage.setItem('cma_reminder_stats', JSON.stringify(currentStats));

    setEmailDetails({
       to: selected.length,
       targets: selected.map(u => u.email).join(", "),
       subject: "Anket Hatırlatması",
       body: `Sayın Personelimiz, anketimize henüz katılım sağlamadınız...`
    });
    setShowReminderModal(false);
    setShowSimulatedEmail(true);
  };

  const filteredSurveys = useMemo(() => {
    let list = surveys.filter(s => {
      const q = searchQuery.toLowerCase();
      return s.title.toLowerCase().includes(q) || s.tenant?.name.toLowerCase().includes(q);
    });

    if (sortConfig) {
      list.sort((a: any, b: any) => {
        let valA = sortConfig.key.split('.').reduce((obj, key) => obj?.[key], a);
        let valB = sortConfig.key.split('.').reduce((obj, key) => obj?.[key], b);
        if (sortConfig.key === 'health') {
          valA = a._count.responses / (a._count.sentEmails || 1);
          valB = b._count.responses / (b._count.sentEmails || 1);
        }
        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return list;
  }, [surveys, sortConfig, searchQuery]);

  const stats = useMemo(() => ({
    total: surveys.length,
    active: surveys.filter(s => s.status === 'ACTIVE').length,
    closed: surveys.filter(s => s.status === 'CLOSED').length,
    rate: Math.round((surveys.reduce((acc, s) => acc + (s._count.responses / (s._count.sentEmails || 1)), 0) / (surveys.length || 1)) * 100)
  }), [surveys]);

  const effectiveIsAdmin = hasAccess && !personnelMode;

  return (
    <div className="space-y-4 pb-12">
      <ModuleBanner 
        title="ANKET VE MEMNUNİYET MERKEZİ (ÇMA)"
        subtitle="Kurumsal olgunluk analizleri ve çalışan memnuniyeti ölçümü."
        icon={<ClipboardCheck className="w-6 h-6 text-indigo-500" />}
        onSearch={setSearchQuery}
        rightContent={
          <div className="flex items-center gap-3">
            {isAdmin && (
              <button onClick={() => setPersonnelMode(!personnelMode)} className={`px-5 py-3 rounded-2xl text-[9px] font-black uppercase transition-all ${personnelMode ? 'bg-amber-500 text-white shadow-lg' : 'bg-white/5 text-white/70 border border-white/10'}`}>
                {personnelMode ? "Yönetici Modu" : "Personel Modu"}
              </button>
            )}
            {isSuperAdmin && <TenantSelector selectedTenantId={selectedTenantId} onSelect={setSelectedTenantId} />}
            {isAdmin && (
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setShowSettings(true)}
                className="group h-12 px-6 bg-white border border-slate-200 rounded-2xl flex items-center gap-3 hover:border-indigo-600 transition-all shadow-sm"
              >
                <div className="w-8 h-8 bg-slate-50 group-hover:bg-indigo-50 text-slate-400 group-hover:text-indigo-600 rounded-xl flex items-center justify-center transition-all">
                  <Settings2 className="w-4 h-4" />
                </div>
                <span className="text-xs font-black text-slate-600 group-hover:text-indigo-900 uppercase italic">Ayarlar</span>
              </button>
              <button 
                onClick={() => setShowCreate(true)}
                className="h-12 px-8 bg-indigo-600 text-white rounded-2xl flex items-center gap-3 hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100"
              >
                <Plus className="w-5 h-5" />
                <span className="text-xs font-black uppercase italic">Yeni Anket</span>
              </button>
            </div>
          )}
        </div>
        }
      />

      {showSettings && (
        <SurveySettingsModal 
          onClose={() => setShowSettings(false)}
          tenantId={activeTenantId}
          isSuperAdmin={session?.user?.role === "SUPER_ADMIN"}
        />
      )}

      <DashboardStats 
        isSuperAdmin={effectiveIsAdmin}
        stats={[
          { id: 'total', title: 'Toplam Anket', value: stats.total, icon: <ClipboardCheck className="w-5 h-5" />, colorClass: 'bg-indigo-600' },
          { id: 'active', title: 'Devam Eden', value: stats.active, icon: <Activity className="w-5 h-5" />, colorClass: 'bg-emerald-600' },
          { id: 'closed', title: 'Tamamlanan', value: stats.closed, icon: <ClipboardCheck className="w-5 h-5" />, colorClass: 'bg-slate-600' },
          { id: 'rate', title: 'Katılım Oranı', value: `%${stats.rate}`, icon: <Activity className="w-5 h-5" />, colorClass: 'bg-blue-600', perfValue: stats.rate }
        ]}
      />

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 text-indigo-500 animate-spin" /></div>
      ) : (
        <>
          {effectiveIsAdmin ? (
            <div className="space-y-4">
              {isSuperAdmin && (
                <div className="flex flex-wrap items-center gap-3 bg-white/80 backdrop-blur-xl p-3 rounded-[2rem] border border-indigo-100 shadow-sm">
                  <button onClick={() => setShowCreate(true)} className="px-6 py-3 bg-purple-50 text-purple-700 rounded-2xl text-[10px] font-black uppercase italic"><Globe className="w-4 h-4 inline mr-2" /> GENEL ANKET</button>
                  <button onClick={handleBulkReminder} className="px-6 py-3 bg-amber-50 text-amber-700 rounded-2xl text-[10px] font-black uppercase italic"><Bell className="w-4 h-4 inline mr-2" /> HATIRLATMA</button>
                  <button onClick={() => { setReminderStats(JSON.parse(localStorage.getItem('cma_reminder_stats') || '{}')); setShowStatsModal(true); }} className="px-6 py-3 bg-slate-50 text-slate-700 rounded-2xl text-[10px] font-black uppercase italic ml-auto"><Activity className="w-4 h-4 inline mr-2" /> RAPOR</button>
                </div>
              )}
              <SurveyAdminTable 
                surveys={filteredSurveys} 
                sortConfig={sortConfig} 
                onSort={(key: string) => setSortConfig(prev => ({ key, direction: prev?.key === key && prev.direction === 'asc' ? 'desc' : 'asc' }))} 
                onResults={setShowResults} 
                onToggleStatus={toggleStatus} 
                onDelete={deleteSurvey} 
              />
            </div>
          ) : (
            <SurveyPersonnelGrid 
              surveys={surveys} 
              participationBadge={participationBadge} 
              onFill={setShowFill} 
              onShowHistory={() => {
                const s = JSON.parse(localStorage.getItem('cma_reminder_stats') || '{}');
                const myId = (session?.user as any)?.employeeId || "u0";
                setSelectedUserHistory({ name: session?.user?.name, history: s[myId]?.history || [] });
                setShowUserReminderHistory(true);
              }}
            />
          )}
        </>
      )}

      {/* Modals */}
      {showCreate && <CreateSurveyModal isSuperAdmin={isSuperAdmin} activeTenantId={activeTenantId} surveys={surveys} onClose={() => setShowCreate(false)} onSuccess={() => { setShowCreate(false); fetchSurveys(); }} />}
      {showFill && <FillSurveyModal survey={surveys.find(s => s.id === showFill)} session={session} onClose={() => setShowFill(null)} onSuccess={(badge) => { setParticipationBadge(badge); setShowFill(null); fetchSurveys(); }} />}
      {showResults && <SurveyResultsModal surveyId={showResults} surveyTitle={surveys.find(s => s.id === showResults)?.title || ""} surveyStatus={surveys.find(s => s.id === showResults)?.status || ""} onStatusToggle={toggleStatus} onClose={() => setShowResults(null)} />}
      {showReminderModal && <BulkReminderModal users={reminderUsers} isSuperAdmin={isSuperAdmin} onClose={() => setShowReminderModal(false)} onSend={sendReminders} onToggleUser={(id: string) => setReminderUsers(prev => prev.map(u => u.id === id ? {...u, selected: !u.selected} : u))} />}
      {showSimulatedEmail && <SimulatedEmailModal details={emailDetails} onClose={() => setShowSimulatedEmail(false)} />}
      {showStatsModal && <ReminderStatsModal stats={reminderStats} onClose={() => setShowStatsModal(false)} />}
      {showUserReminderHistory && <UserReminderHistoryModal history={selectedUserHistory?.history} name={selectedUserHistory?.name} onClose={() => setShowUserReminderHistory(false)} />}
      {showDebug && <DebugModal session={session} activeTenantId={activeTenantId} isAdmin={isAdmin} effectiveIsAdmin={effectiveIsAdmin} surveys={surveys} debugData={debugData} onClose={() => setShowDebug(false)} />}
      
      <button onClick={() => setShowDebug(true)} className="fixed bottom-4 right-4 p-2 bg-slate-900 text-white text-[8px] font-black rounded-full opacity-50 hover:opacity-100 transition-all z-[9999]">DEBUG</button>
    </div>
  );
}
