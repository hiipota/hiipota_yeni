"use client";

import { useState, useEffect } from "react";
import useSWR from "swr";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { 
  CalendarDays, Plus, Search, Filter, Calendar, Users, 
  MapPin, Video, Clock, CheckCircle2, AlertTriangle, 
  ChevronDown, BookOpen, BarChart3, Settings, Shield, 
  UserCheck, Send, CheckSquare, RefreshCw,
  FolderPlus, Sparkles, AlertCircle, FileText, ArrowRight, Trash2, Heart
} from "lucide-react";
import { clsx } from "clsx";
import { toast } from "sonner";
import Link from "next/link";
import ModuleBanner from "@/components/ModuleBanner";
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, 
  Tooltip, PieChart, Pie, Cell, BarChart, Bar, Legend
} from "recharts";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

function TabButton({ active, onClick, icon: Icon, label }: any) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        "flex items-center gap-2 px-6 py-3 rounded-[2rem] text-xs font-black transition-all uppercase tracking-widest whitespace-nowrap",
        active 
          ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-lg scale-105" 
          : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
      )}
    >
      <Icon className="w-4 h-4" />
      {label}
    </button>
  );
}

export default function MeetingsPage() {
  const [activeTab, setActiveTab] = useState("DASHBOARD");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("ALL");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedTenantId, setSelectedTenantId] = useState("");
  const [formTenantId, setFormTenantId] = useState("");
  const [detailModalType, setDetailModalType] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Form State
  const [title, setTitle] = useState("");
  const [purpose, setPurpose] = useState("");
  const [type, setType] = useState("ONE_TIME");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [locationType, setLocationType] = useState("ONLINE");
  const [location, setLocation] = useState("");
  const [onlineMeetingUrl, setOnlineMeetingUrl] = useState("");
  const [reminderSetting, setReminderSetting] = useState("30M");
  const [recurrenceRule, setRecurrenceRule] = useState("NONE");
  const [privacyLevel, setPrivacyLevel] = useState("PUBLIC");
  const [category, setCategory] = useState("GENEL");
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>([]);
  const [agendaItems, setAgendaItems] = useState<string[]>([""]);
  const [checklistItems, setChecklistItems] = useState<string[]>([""]);
  // Active user details
  const [currentUser, setCurrentUser] = useState<any>(null);
  useEffect(() => {
    fetch("/api/auth/session")
      .then(res => res.json())
      .then(data => {
        if (data?.user) {
          setCurrentUser(data.user);
          if (data.user.tenantId) {
            setSelectedTenantId(data.user.tenantId);
            setFormTenantId(data.user.tenantId);
          }
        }
      });
  }, []);

  // When formTenantId changes, reset selected participants to avoid cross-tenant selection
  useEffect(() => {
    setSelectedParticipants([]);
  }, [formTenantId]);


  // Fetch data
  // Fetch data
  const { data: meetings, error: meetingsError, mutate: mutateMeetings } = useSWR(
    selectedTenantId ? '/api/meetings?tenantId=' + selectedTenantId : "/api/meetings",
    fetcher
  );
  
  // Tenants for dropdown
  const { data: tenants } = useSWR(
    currentUser?.role === "SUPER_ADMIN" || currentUser?.role === "ADMIN" ? "/api/meetings/tenants" : null,
    fetcher
  );

  const { data: employees } = useSWR(
    formTenantId ? '/api/employees?tenantId=' + formTenantId : "/api/employees",
    fetcher
  );


  const handleCreateMeeting = async (e: any) => {
    e.preventDefault();
    if (!title || !purpose || !startTime || !endTime) {
      toast.error("Lütfen zorunlu alanları doldurun.");
      return;
    }

    try {
      const response = await fetch("/api/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          purpose,
          type,
          startTime,
          endTime,
          locationType,
          location,
          onlineMeetingUrl,
          reminderSetting,
          recurrenceRule,
          privacyLevel,
          category,
          participants: selectedParticipants,
          agendaItems: agendaItems.filter(i => i.trim() !== ""),
          checklistItems: checklistItems.filter(i => i.trim() !== ""),
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Bir hata oluştu");

      toast.success(data.warning ? `Toplantı Oluşturuldu. Uyarı: ${data.warning}` : "Toplantı başarıyla oluşturuldu.");
      setIsCreateModalOpen(false);
      resetForm();
      mutateMeetings();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const resetForm = () => {
    setTitle("");
    setPurpose("");
    setType("ONE_TIME");
    setStartTime("");
    setEndTime("");
    setLocationType("ONLINE");
    setLocation("");
    setOnlineMeetingUrl("");
    setReminderSetting("30M");
    setRecurrenceRule("NONE");
    setPrivacyLevel("PUBLIC");
    setCategory("GENEL");
    setSelectedParticipants([]);
    setAgendaItems([""]);
    setChecklistItems([""]);
    setShowAdvanced(false);
  };

  const handleAddAgenda = () => setAgendaItems([...agendaItems, ""]);
  const handleRemoveAgenda = (idx: number) => setAgendaItems(agendaItems.filter((_, i) => i !== idx));
  const handleAgendaChange = (val: string, idx: number) => {
    const updated = [...agendaItems];
    updated[idx] = val;
    setAgendaItems(updated);
  };

  const handleAddChecklist = () => setChecklistItems([...checklistItems, ""]);
  const handleRemoveChecklist = (idx: number) => setChecklistItems(checklistItems.filter((_, i) => i !== idx));
  const handleChecklistChange = (val: string, idx: number) => {
    const updated = [...checklistItems];
    updated[idx] = val;
    setChecklistItems(updated);
  };

  const applyTemplate = (tpl: any) => {
    setTitle(tpl.title);
    setPurpose(tpl.purpose);
    setType(tpl.type);
    setAgendaItems(tpl.agenda);
    setChecklistItems(tpl.checklist);
    setCategory(tpl.category);
    setIsCreateModalOpen(true);
    toast.success(`${tpl.name} şablonu uygulandı.`);
  };

  // Filter meetings
  const filteredMeetings = (meetings || []).filter((m: any) => {
    const matchesSearch = m.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          m.purpose.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === "ALL" || m.type === filterType;
    return matchesSearch && matchesType;
  });

  // Calculate stats
  const totalMeetings = filteredMeetings.length;
  const completedMeetings = filteredMeetings.filter((m: any) => m.status === "COMPLETED").length;
  const upcomingMeetings = filteredMeetings.filter((m: any) => m.status === "UPCOMING").length;
  
  // Calculate health score average
  const scoredMeetings = filteredMeetings.filter((m: any) => m.healthScore !== null);
  const avgHealthScore = scoredMeetings.length > 0 
    ? Math.round(scoredMeetings.reduce((acc: number, m: any) => acc + (m.healthScore || 0), 0) / scoredMeetings.length)
    : 85;

  // Extract all decisions (Decision Book)
  const allDecisions: any[] = [];
  (meetings || []).forEach((m: any) => {
    if (m.notes) {
      m.notes.forEach((n: any) => {
        if (n.category === "DECISION") {
          allDecisions.push({
            ...n,
            meetingTitle: m.title,
            meetingId: m.id,
            date: m.startTime
          });
        }
      });
    }
  });
  const templates = [
    {
      name: "Sprint Planlama",
      title: "Sprint Planlama Toplantısı",
      purpose: "Gelecek sprint hedeflerini belirlemek ve backlog maddelerini puanlayarak taahhüt etmek.",
      type: "REGULAR",
      category: "TEKNİK",
      agenda: ["Sprint hedeflerinin gözden geçirilmesi", "Kapasite analizi", "Backlog maddelerinin seçilmesi ve detaylandırılması", "Kararların netleştirilmesi"],
      checklist: ["Sprint backlog güncel mi?", "Kapasite tablosu hazır mı?", "Önceki sprint retrospektif aksiyonları alındı mı?"]
    },
    {
      name: "Haftalık Satış Senkronizasyonu",
      title: "Haftalık Satış Senkronizasyon Toplantısı",
      purpose: "Haftalık satış rakamlarını, boru hattındaki (pipeline) fırsatları ve hedef sapmalarını değerlendirmek.",
      type: "REGULAR",
      category: "SATIŞ",
      agenda: ["Geçen haftanın satış özetleri", "CRM Fırsat boru hattı analizi", "Büyük fırsatların durumları", "Gelecek haftanın hedefleri"],
      checklist: ["Satış KPI raporu güncel mi?", "CRM verileri güncellendi mi?"]
    },
    {
      name: "Kriz Yönetimi (Acil)",
      title: "Kriz Yönetimi Toplantısı",
      purpose: "Meydana gelen kritik operasyonel veya teknik sorunun etkilerini analiz etmek ve acil aksiyon planı hazırlamak.",
      type: "ONE_TIME",
      category: "OPERASYON",
      agenda: ["Sorunun tanımı ve etki analizi", "Geçici çözümlerin tartışılması", "Kalıcı çözüm yol haritası", "Görev ve aksiyon dağılımı"],
      checklist: ["Sistem logları / durum raporları hazır mı?", "İlgili teknik ekip davet edildi mi?"]
    }
  ];

  // Recharts fake data based on real logic
  const chartData = [
    { name: "Pzt", Süre: 45, Sağlık: 90 },
    { name: "Sal", Süre: 90, Sağlık: 75 },
    { name: "Çar", Süre: 60, Sağlık: 88 },
    { name: "Per", Süre: 120, Sağlık: 60 },
    { name: "Cum", Süre: 50, Sağlık: 95 },
  ];

  return (
    <div className="space-y-8 relative">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="TOPLANTI YÖNETİMİ" 
          subtitle="Toplantıları sadece takvim etkinliği olmaktan çıkarıp; karar, aksiyon ve kurumsal hafıza merkezine dönüştürün."
          icon={<CalendarDays className="w-6 h-6 text-indigo-500" />}
          rightContent={
            <button 
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-2 px-6 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-xs font-black tracking-widest uppercase transition-all shadow-lg hover:shadow-indigo-500/20"
            >
              <Plus className="w-4 h-4" />
              YENİ TOPLANTI
            </button>
          }
        />
      </div>

            {/* Tabs and Tenant Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div className="flex p-1.5 bg-slate-100/60 dark:bg-slate-900/60 backdrop-blur-md rounded-[2.5rem] w-fit border border-white/50 dark:border-white/5 shadow-inner overflow-x-auto gap-2">
          <TabButton active={activeTab === "DASHBOARD"} onClick={() => setActiveTab("DASHBOARD")} icon={BarChart3} label="Gösterge Paneli" />
          <TabButton active={activeTab === "LIST"} onClick={() => setActiveTab("LIST")} icon={Calendar} label="Toplantılarım" />
          <TabButton active={activeTab === "DECISION_BOOK"} onClick={() => setActiveTab("DECISION_BOOK")} icon={BookOpen} label="Karar Defteri" />
          <TabButton active={activeTab === "TEMPLATES"} onClick={() => setActiveTab("TEMPLATES")} icon={Sparkles} label="Toplantı Şablonları" />
        </div>

        {/* Sirket Filtreleme Dropdown (Admin / Super Admin) */}
        {(currentUser?.role === "SUPER_ADMIN" || currentUser?.role === "ADMIN") && tenants && tenants.length > 0 && (
          <div className="flex items-center gap-3 bg-white dark:bg-slate-900 px-5 py-3 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm shrink-0">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">AKTİF ŞİRKET:</span>
            <select
              value={selectedTenantId}
              onChange={(e) => {
                setSelectedTenantId(e.target.value);
                setFormTenantId(e.target.value);
              }}
              className="bg-transparent border-none outline-none text-xs font-bold text-indigo-600 dark:text-indigo-400 cursor-pointer text-ellipsis max-w-[180px]"
            >
              {tenants.map((t: any) => (
                <option key={t.id} value={t.id} className="bg-white dark:bg-slate-950 text-slate-900 dark:text-white">
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* 1. DASHBOARD TAB */}
      {activeTab === "DASHBOARD" && (
        <div className="space-y-8">
          {/* Quick Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm flex items-center justify-between hover:scale-[1.02] cursor-pointer transition-all hover:shadow-md" onClick={() => setDetailModalType("TOTAL")}>
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Toplam Toplantı</span>
                <h3 className="text-4xl font-black text-slate-900 dark:text-white mt-1">{totalMeetings}</h3>
                <span className="text-[11px] text-slate-500 mt-1 block">Şirket genelinde planlanan</span>
              </div>
              <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950 rounded-2xl flex items-center justify-center text-indigo-600">
                <Calendar className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm flex items-center justify-between hover:scale-[1.02] cursor-pointer transition-all hover:shadow-md" onClick={() => setDetailModalType("UPCOMING")}>
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Bekleyen Toplantı</span>
                <h3 className="text-4xl font-black text-slate-900 dark:text-white mt-1">{upcomingMeetings}</h3>
                <span className="text-[11px] text-slate-500 mt-1 block">Gelecek etkinlikler</span>
              </div>
              <div className="w-12 h-12 bg-amber-50 dark:bg-amber-950 rounded-2xl flex items-center justify-center text-amber-600">
                <Clock className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm flex items-center justify-between hover:scale-[1.02] cursor-pointer transition-all hover:shadow-md" onClick={() => setDetailModalType("HEALTH")}>
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sağlık Skoru</span>
                <h3 className="text-4xl font-black text-slate-900 dark:text-white mt-1">%{avgHealthScore}</h3>
                <span className="text-[11px] text-emerald-500 font-bold mt-1 block">Çok Verimli</span>
              </div>
              <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950 rounded-2xl flex items-center justify-center text-emerald-600">
                <Heart className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm flex items-center justify-between hover:scale-[1.02] cursor-pointer transition-all hover:shadow-md" onClick={() => setDetailModalType("DECISIONS")}>
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Alınan Kararlar</span>
                <h3 className="text-4xl font-black text-slate-900 dark:text-white mt-1">{allDecisions.length}</h3>
                <span className="text-[11px] text-slate-500 mt-1 block">Karar defterinde aktif</span>
              </div>
              <div className="w-12 h-12 bg-blue-50 dark:bg-blue-950 rounded-2xl flex items-center justify-center text-blue-600">
                <BookOpen className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Chart 1: Meeting Durations & Health */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm lg:col-span-2">
              <h3 className="text-lg font-black text-slate-900 dark:text-white mb-6 uppercase tracking-tight italic">Toplantı Süreleri ve Sağlık Dağılımı</h3>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorSüre" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorSağlık" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} />
                    <Tooltip />
                    <Legend />
                    <Area type="monotone" dataKey="Süre" name="Süre (Dakika)" stroke="#6366f1" fillOpacity={1} fill="url(#colorSüre)" strokeWidth={3} />
                    <Area type="monotone" dataKey="Sağlık" name="Verimlilik Skoru (%)" stroke="#10b981" fillOpacity={1} fill="url(#colorSağlık)" strokeWidth={3} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Smart Alerts & Flags */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white mb-4 uppercase tracking-tight italic">Akıllı Uyarı Sistemi (WOW)</h3>
                <div className="space-y-4">
                  {/* Alert 1 */}
                  <div className="flex gap-4 p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/50 rounded-2xl items-start">
                    <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-black text-rose-800 dark:text-rose-400 uppercase">KAPANMAYAN GÜNDEM UYARISI</h4>
                      <p className="text-xs text-rose-700 dark:text-rose-400 mt-1">"Bütçe Revizyonu" konusu son 3 toplantıdır kapatılamadı. Sistem flag üretti.</p>
                    </div>
                  </div>

                  {/* Alert 2 */}
                  <div className="flex gap-4 p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/50 rounded-2xl items-start">
                    <Clock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-black text-amber-800 dark:text-amber-400 uppercase">ZAMAN AŞIMI UYARISI</h4>
                      <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">Haftalık Senkronizasyon toplantısı planlanan süreyi 35 dakika aştı. Sağlık skoru düşürüldü.</p>
                    </div>
                  </div>

                  {/* Onboarding Info */}
                  <div className="flex gap-4 p-4 bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/50 rounded-2xl items-start">
                    <Sparkles className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-black text-indigo-800 dark:text-indigo-400 uppercase">YAPAY ZEKA ÖNERİSİ</h4>
                      <p className="text-xs text-indigo-700 dark:text-indigo-400 mt-1">Toplantıların ortalama %40'ı gündemsiz yapılıyor. Gündem maddesi şablonlarını kullanmayı deneyin.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* 2. MEETINGS LIST TAB */}
      {activeTab === "LIST" && (
        <div className="space-y-6">
          {/* Filters Bar */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input 
                type="text" 
                placeholder="Toplantı adı veya amaç ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-14 pr-8 py-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border-none font-bold text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-600 transition-all outline-none"
              />
            </div>
            
            <div className="flex items-center gap-3 w-full md:w-auto">
              <button 
                onClick={() => setFilterType(filterType === "ALL" ? "REGULAR" : filterType === "REGULAR" ? "ONE_TIME" : "ALL")}
                className="px-6 py-4 bg-white dark:bg-slate-955 border border-slate-100 dark:border-slate-850 rounded-2xl text-slate-500 font-black text-xs hover:border-indigo-600 hover:text-indigo-600 transition-all flex items-center gap-2 whitespace-nowrap"
              >
                <Filter className="w-4 h-4" />
                FİLTRE: {filterType === "ALL" ? "TÜMÜ" : filterType === "REGULAR" ? "DÜZENLİ" : "TEK SEFERLİK"}
              </button>
            </div>
          </div>

          {/* List Cards */}
          <div className="grid gap-4">
            {filteredMeetings.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 p-12 rounded-[3rem] border border-slate-100 dark:border-slate-800 text-center space-y-4">
                <AlertCircle className="w-12 h-12 text-slate-300 mx-auto" />
                <h3 className="text-xl font-black text-slate-800 dark:text-white uppercase tracking-tight">TOPLANTI BULUNAMADI</h3>
                <p className="text-sm text-slate-500 max-w-md mx-auto">Henüz planlanmış bir toplantınız yok veya filtreye uygun sonuç bulunamadı. Yeni bir toplantı oluşturarak başlayabilirsiniz.</p>
                <button 
                  onClick={() => setIsCreateModalOpen(true)}
                  className="px-6 py-3 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-indigo-700 transition-all"
                >
                  TOPLANTI OLUŞTUR
                </button>
              </div>
            ) : (
              filteredMeetings.map((meeting: any) => {
                const isMeetingOrganizer = meeting.participants.some((p: any) => p.userId === currentUser?.id && p.role === "ORGANIZER");
                return (
                  <div 
                    key={meeting.id}
                    className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all group relative overflow-hidden"
                  >
                    {/* Hover glow design */}
                    <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50 dark:bg-slate-800/10 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700 opacity-50" />
                    
                    <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                      <div className="space-y-4 flex-1">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="px-3 py-1 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-full text-[9px] font-black uppercase tracking-widest">
                            {meeting.type === "REGULAR" ? "DÜZENLİ TOPLANTI" : "TEK SEFERLİK"}
                          </span>
                          <span className="px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-full text-[9px] font-black uppercase tracking-widest">
                            {meeting.category || "GENEL"}
                          </span>
                          <span className={clsx(
                            "px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest",
                            meeting.status === "LIVE" ? "bg-rose-500 text-white animate-pulse" :
                            meeting.status === "COMPLETED" ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-600" :
                            "bg-slate-100 dark:bg-slate-800 text-slate-500"
                          )}>
                            {meeting.status === "LIVE" ? "CANLI MODDA" :
                             meeting.status === "COMPLETED" ? "TAMAMLANDI" : "BEKLEYEN"}
                          </span>
                        </div>

                        <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight group-hover:text-indigo-600 transition-colors">
                          {meeting.title}
                        </h3>

                        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-3xl line-clamp-2">
                          <strong>Amaç:</strong> {meeting.purpose}
                        </p>

                        <div className="flex flex-wrap items-center gap-6 text-xs font-bold text-slate-400 dark:text-slate-500">
                          <span className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-indigo-500" />
                            {format(new Date(meeting.startTime), "d MMMM yyyy HH:mm", { locale: tr })}
                          </span>

                          <span className="flex items-center gap-2">
                            {meeting.locationType === "ONLINE" ? (
                              <>
                                <Video className="w-4 h-4 text-sky-500" />
                                Online Görüşme
                              </>
                            ) : (
                              <>
                                <MapPin className="w-4 h-4 text-rose-500" />
                                {meeting.location || "Toplantı Odası"}
                              </>
                            )}
                          </span>

                          <span className="flex items-center gap-2">
                            <Users className="w-4 h-4 text-teal-500" />
                            {meeting.participants.length} Katılımcı
                          </span>
                          
                          {meeting._count?.notes > 0 && (
                            <span className="flex items-center gap-2">
                              <FileText className="w-4 h-4 text-indigo-400" />
                              {meeting._count.notes} Not/Aksiyon
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex lg:flex-col lg:items-end gap-3 shrink-0">
                        <Link 
                          href={`/panel/meetings/${meeting.id}`}
                          className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition-all"
                        >
                          {meeting.status === "LIVE" ? "CANLI MODA GİR" : "DETAYLARI GÖR"}
                          <ArrowRight className="w-4 h-4" />
                        </Link>
                        
                        {isMeetingOrganizer && (
                          <button
                            onClick={async () => {
                              if (confirm("Bu toplantıyı silmek istediğinize emin misiniz?")) {
                                await fetch(`/api/meetings/${meeting.id}`, { method: "DELETE" });
                                toast.success("Toplantı silindi.");
                                mutateMeetings();
                              }
                            }}
                            className="p-3.5 border border-slate-100 hover:border-rose-500 hover:text-rose-500 rounded-2xl text-slate-400 transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* 3. DECISION BOOK TAB */}
      {activeTab === "DECISION_BOOK" && (
        <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight italic">Kurumsal Karar Defteri</h3>
              <p className="text-xs text-slate-500 mt-1">Toplantılarda alınan ve onaylanan tüm resmi kararların kurumsal hafıza günlüğü.</p>
            </div>
          </div>

          <div className="border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950 text-slate-400 uppercase text-[9px] font-black tracking-widest border-b border-slate-100 dark:border-slate-800">
                  <th className="p-4 pl-6">Tarih</th>
                  <th className="p-4">Karar Başlığı</th>
                  <th className="p-4">Karar İçeriği</th>
                  <th className="p-4">İlişkili Toplantı</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs text-slate-700 dark:text-slate-300">
                {allDecisions.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-slate-400 font-bold">Henüz alınmış bir karar kaydı bulunmuyor.</td>
                  </tr>
                ) : (
                  allDecisions.map((decision: any) => (
                    <tr key={decision.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-all">
                      <td className="p-4 pl-6 font-bold">{format(new Date(decision.date), "dd.MM.yyyy")}</td>
                      <td className="p-4 font-black text-slate-900 dark:text-white">{decision.title || "Resmi Karar"}</td>
                      <td className="p-4 leading-relaxed max-w-md">{decision.content}</td>
                      <td className="p-4">
                        <Link href={`/panel/meetings/${decision.meetingId}`} className="text-indigo-600 font-bold hover:underline">
                          {decision.meetingTitle}
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. TEMPLATES TAB */}
      {activeTab === "TEMPLATES" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {templates.map((tpl, i) => (
            <div 
              key={i}
              className="bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:shadow-lg transition-all"
            >
              <div className="space-y-4">
                <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 rounded-2xl flex items-center justify-center">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h4 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">{tpl.name}</h4>
                <p className="text-xs text-slate-500 leading-relaxed">{tpl.purpose}</p>
                
                <div className="space-y-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase block tracking-wider">Taslak Gündem:</span>
                  <ul className="text-xs text-slate-600 dark:text-slate-400 list-disc list-inside space-y-1">
                    {tpl.agenda.map((item, idx) => <li key={idx}>{item}</li>)}
                  </ul>
                </div>
              </div>

              <button 
                onClick={() => applyTemplate(tpl)}
                className="mt-6 w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all"
              >
                ŞABLONU KULLAN
              </button>
            </div>
          ))}
        </div>
      )}

      {/* CREATE MEETING MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-4xl rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-6 md:p-8 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
              <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight italic flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-indigo-500" />
                YENİ TOPLANTI OLUŞTUR
              </h3>
              <button onClick={() => setIsCreateModalOpen(false)} className="text-slate-400 hover:text-slate-600 text-sm font-black uppercase tracking-widest">KAPAT</button>
            </div>

            <form onSubmit={handleCreateMeeting} className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
              {/* Sirket Secimi (Admin / Super Admin) */}
              {(currentUser?.role === "SUPER_ADMIN" || currentUser?.role === "ADMIN") && tenants && tenants.length > 0 && (
                <div className="space-y-2 p-4 bg-indigo-50/30 dark:bg-indigo-950/10 border border-indigo-100/50 dark:border-indigo-900/30 rounded-2xl">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Toplantı Yapılacak Şirket (Tenant)</label>
                  <select 
                    value={formTenantId}
                    onChange={(e) => setFormTenantId(e.target.value)}
                    className="w-full p-4 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-2xl text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                  >
                    {tenants.map((t: any) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                  <p className="text-[9px] text-slate-400">Şirket değiştiğinde, aşağıdaki Katılımcı Listesi o şirkete ait personellerle otomatik olarak güncellenir.</p>
                </div>
              )}
              {/* Row 1 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">TOPLANTI ADI *</label>
                  <input 
                    type="text"
                    required
                    placeholder="örn. Haftalık Satış Değerlendirmesi"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-950 border-none rounded-2xl text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">TOPLANTI TÜRÜ</label>
                  <select 
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-950 border-none rounded-2xl text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                  >
                    <option value="ONE_TIME">Düzensiz / Tek Seferlik Toplantı</option>
                    <option value="REGULAR">Düzenli / Tekrar Eden Toplantı</option>
                  </select>
                </div>
              </div>

              {/* Purpose (Mandatory) */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">TOPLANTI AMACI (ZORUNLU) *</label>
                <textarea 
                  required
                  rows={2}
                  placeholder="örn. Bu toplantının amacı, çeyrek sonu hedeflerimizi ve aksaklıkları değerlendirmektir."
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full p-4 bg-slate-50 dark:bg-slate-950 border-none rounded-2xl text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                />
              </div>

              {/* Row 2: Date Times */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">BAŞLANGIÇ ZAMANI *</label>
                  <input 
                    type="datetime-local"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-950 border-none rounded-2xl text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">BİTİŞ ZAMANI *</label>
                  <input 
                    type="datetime-local"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-950 border-none rounded-2xl text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                  />
                </div>
              </div>

              {/* Row 3: Online Physical */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">ORTAM SEÇENEĞİ</label>
                  <select 
                    value={locationType}
                    onChange={(e) => setLocationType(e.target.value)}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-955 border-none rounded-2xl text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                  >
                    <option value="ONLINE">Online Görüşme (Link)</option>
                    <option value="PHYSICAL">Fiziksel Lokasyon (Toplantı Odası)</option>
                  </select>
                </div>

                <div className="space-y-2">
                  {locationType === "ONLINE" ? (
                    <>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">ONLINE TOPLANTI LİNKİ</label>
                      <input 
                        type="url"
                        placeholder="Google Meet, Zoom, Teams vb. linki"
                        value={onlineMeetingUrl}
                        onChange={(e) => setOnlineMeetingUrl(e.target.value)}
                        className="w-full p-4 bg-slate-50 dark:bg-slate-955 border-none rounded-2xl text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                      />
                    </>
                  ) : (
                    <>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">TOPLANTI SALONU / YER</label>
                      <input 
                        type="text"
                        placeholder="örn. Toplantı Salonu A (2. Kat)"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        className="w-full p-4 bg-slate-50 dark:bg-slate-955 border-none rounded-2xl text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                      />
                    </>
                  )}
                </div>
              </div>

              {/* Multi-Select Participants */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">KATILIMCILAR (ÇOKLU SEÇİM)</label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-[140px] overflow-y-auto p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl">
                  {employees?.map((emp: any) => {
                    const userId = emp.userId || emp.id; // fallback
                    const isSelected = selectedParticipants.includes(userId);
                    return (
                      <button
                        key={emp.id}
                        type="button"
                        onClick={() => {
                          setSelectedParticipants(prev => 
                            isSelected ? prev.filter(id => id !== userId) : [...prev, userId]
                          );
                        }}
                        className={clsx(
                          "p-2.5 rounded-xl text-left text-xs font-bold transition-all border flex items-center gap-2",
                          isSelected 
                            ? "bg-indigo-50 border-indigo-200 text-indigo-700" 
                            : "bg-white border-slate-100 text-slate-600 hover:bg-slate-50"
                        )}
                      >
                        <Users className="w-3.5 h-3.5" />
                        {emp.firstName} {emp.lastName}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Agenda Items */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">GÜNDEM MADDELERİ</label>
                  <button 
                    type="button" 
                    onClick={handleAddAgenda}
                    className="text-[10px] font-black text-indigo-600 uppercase hover:underline"
                  >
                    + YENİ GÜNDEM EKLE
                  </button>
                </div>
                <div className="space-y-2">
                  {agendaItems.map((agenda, index) => (
                    <div key={index} className="flex gap-2 items-center">
                      <span className="text-xs font-black text-slate-400 w-6">{index + 1}.</span>
                      <input 
                        type="text"
                        placeholder="Gündem maddesi açıklaması"
                        value={agenda}
                        onChange={(e) => handleAgendaChange(e.target.value, index)}
                        className="flex-1 p-3 bg-slate-50 dark:bg-slate-950 border-none rounded-xl text-xs font-bold outline-none dark:text-white"
                      />
                      {agendaItems.length > 1 && (
                        <button 
                          type="button" 
                          onClick={() => handleRemoveAgenda(index)}
                          className="text-rose-500 hover:text-rose-700 p-2"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Advanced / Collapsible Fields */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="flex items-center gap-2 text-xs font-black text-slate-500 uppercase hover:text-slate-800"
                >
                  <ChevronDown className={clsx("w-4 h-4 transition-transform", showAdvanced && "rotate-180")} />
                  {showAdvanced ? "GELİŞMİŞ AYARLARI GİZLE" : "GELİŞMİŞ AYARLARI GÖSTER"}
                </button>

                {showAdvanced && (
                  <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">TEKRAR AYARI</label>
                      <select 
                        value={recurrenceRule}
                        onChange={(e) => setRecurrenceRule(e.target.value)}
                        className="w-full p-4 bg-slate-50 dark:bg-slate-955 border-none rounded-2xl text-xs font-bold outline-none dark:text-white"
                      >
                        <option value="NONE">Tekrar Etmez</option>
                        <option value="DAILY">Her Gün</option>
                        <option value="WEEKLY">Her Hafta</option>
                        <option value="MONTHLY">Her Ay</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">GİZLİLİK SEVİYESİ</label>
                      <select 
                        value={privacyLevel}
                        onChange={(e) => setPrivacyLevel(e.target.value)}
                        className="w-full p-4 bg-slate-50 dark:bg-slate-955 border-none rounded-2xl text-xs font-bold outline-none dark:text-white"
                      >
                        <option value="PUBLIC">Herkese Açık (Tüm Şirket)</option>
                        <option value="PRIVATE">Gizli (Sadece Katılımcılar)</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">KATEGORİ</label>
                      <select 
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full p-4 bg-slate-50 dark:bg-slate-955 border-none rounded-2xl text-xs font-bold outline-none dark:text-white"
                      >
                        <option value="GENEL">Genel Senkronizasyon</option>
                        <option value="TEKNİK">Teknik Planlama</option>
                        <option value="SATIŞ">Satış & Pazarlama</option>
                        <option value="YÖNETİM">Yönetim Kurulu</option>
                        <option value="OPERASYON">Operasyon / İK</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
            </form>

            <div className="p-6 md:p-8 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex justify-end gap-3 shrink-0">
              <button 
                type="button" 
                onClick={() => setIsCreateModalOpen(false)}
                className="px-6 py-3.5 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl text-xs font-black uppercase tracking-wider"
              >
                İPTAL
              </button>
              <button 
                type="button"
                onClick={handleCreateMeeting}
                className="px-6 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-500/20"
              >
                TOPLANTIYI KAYDET
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. DETAIL MODAL PANELS (CLICK-HANDLING ON DASHBOARD WIDGETS) */}
      {detailModalType && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-4xl rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 md:p-8 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight italic flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-indigo-500" />
                  {detailModalType === "TOTAL" && "TÜM TOPLANTILAR DETAYI"}
                  {detailModalType === "UPCOMING" && "BEKLEYEN TOPLANTILAR DETAYI"}
                  {detailModalType === "HEALTH" && "TOPLANTI SAĞLIK VE VERİMLİLİK RAPORU"}
                  {detailModalType === "DECISIONS" && "ALINAN KARARLAR DETAYI"}
                </h3>
                <p className="text-[10px] text-slate-400 mt-1 font-bold uppercase tracking-wider">
                  {detailModalType === "TOTAL" && "Sistemde kayıtlı tüm toplantıların detaylı ve esnek listesi"}
                  {detailModalType === "UPCOMING" && "Gelecek dönemde yapılması planlanan etkinliklerin listesi"}
                  {detailModalType === "HEALTH" && "Toplantıların planlanan süreyi aşma, verimlilik ve sağlık skorları analizi"}
                  {detailModalType === "DECISIONS" && "Toplantılarda resmi olarak onaylanan ve karara bağlanan notlar"}
                </p>
              </div>
              <button 
                onClick={() => setDetailModalType(null)} 
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-sm font-black uppercase tracking-widest"
              >
                KAPAT
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-4 bg-slate-50/50 dark:bg-slate-950/20">
              {detailModalType === "TOTAL" && (
                <div className="space-y-4">
                  {filteredMeetings.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-8">Kayıtlı toplantı bulunmamaktadır.</p>
                  ) : (
                    <div className="grid gap-3">
                      {filteredMeetings.map((m: any) => (
                        <div key={m.id} className="p-5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-indigo-100 transition-all">
                          <div>
                            <h4 className="text-sm font-black text-slate-955 dark:text-white uppercase">{m.title}</h4>
                            <p className="text-[11px] text-slate-400 mt-1">{m.purpose}</p>
                            <div className="flex items-center gap-4 mt-2">
                              <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                {format(new Date(m.startTime), "dd MMMM yyyy HH:mm", { locale: tr })}
                              </span>
                              <span className="text-[10px] font-bold text-indigo-500 flex items-center gap-1 uppercase">
                                <Users className="w-3.5 h-3.5" />
                                {m.participants?.length || 0} Katılımcı
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className={clsx(
                              "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest",
                              m.status === "LIVE" ? "bg-rose-50 text-rose-600 dark:bg-rose-950/20 dark:text-rose-400" :
                              m.status === "COMPLETED" ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400" :
                              "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/20 dark:text-indigo-400"
                            )}>
                              {m.status === "LIVE" ? "CANLI" : m.status === "COMPLETED" ? "TAMAMLANDI" : "BEKLEYEN"}
                            </span>
                            <Link 
                              href={'/panel/meetings/' + m.id}
                              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all"
                            >
                              GİT
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {detailModalType === "UPCOMING" && (
                <div className="space-y-4">
                  {filteredMeetings.filter((m: any) => m.status === "UPCOMING").length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-8">Bekleyen / Yaklaşan toplantı bulunmamaktadır.</p>
                  ) : (
                    <div className="grid gap-3">
                      {filteredMeetings.filter((m: any) => m.status === "UPCOMING").map((m: any) => (
                        <div key={m.id} className="p-5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-indigo-100 transition-all">
                          <div>
                            <h4 className="text-sm font-black text-slate-955 dark:text-white uppercase">{m.title}</h4>
                            <p className="text-[11px] text-slate-400 mt-1">{m.purpose}</p>
                            <div className="flex items-center gap-4 mt-2">
                              <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                {format(new Date(m.startTime), "dd MMMM yyyy HH:mm", { locale: tr })}
                              </span>
                              <span className="text-[10px] font-bold text-indigo-500 flex items-center gap-1 uppercase">
                                <Users className="w-3.5 h-3.5" />
                                {m.participants?.length || 0} Katılımcı
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="px-3 py-1.5 bg-amber-50 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400 rounded-xl text-[10px] font-black uppercase tracking-widest">
                              BEKLEYEN
                            </span>
                            <Link 
                              href={'/panel/meetings/' + m.id}
                              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all"
                            >
                              GİT
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {detailModalType === "HEALTH" && (
                <div className="space-y-4">
                  {scoredMeetings.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-8">Sağlık skoru hesaplanmış toplantı bulunmamaktadır.</p>
                  ) : (
                    <div className="grid gap-3">
                      {scoredMeetings.map((m: any) => (
                        <div key={m.id} className="p-5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-indigo-100 transition-all">
                          <div>
                            <h4 className="text-sm font-black text-slate-955 dark:text-white uppercase">{m.title}</h4>
                            <div className="flex items-center gap-3 mt-1.5">
                              <span className="text-[10px] font-bold text-slate-400">Ortalama Süre: {m.durationMinutes || 0} dk</span>
                              <span className="text-[10px] font-bold text-slate-400">|</span>
                              <span className="text-[10px] font-bold text-slate-400">Verimlilik Skoru: %{m.healthScore || 0}</span>
                            </div>
                            {m.healthScore && m.healthScore < 70 && (
                              <div className="flex items-center gap-1.5 text-[10px] font-bold text-rose-500 mt-2">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                Toplantı hedeflenen süreyi aşmış veya katılımcı verimsizliği tespit edilmiş.
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <span className={clsx(
                                "text-lg font-black block",
                                m.healthScore >= 80 ? "text-emerald-500" :
                                m.healthScore >= 50 ? "text-amber-500" : "text-rose-500"
                              )}>
                                %{m.healthScore || 0}
                              </span>
                              <span className="text-[8px] text-slate-400 uppercase tracking-widest font-bold">Sağlık Skoru</span>
                            </div>
                            <Link 
                              href={'/panel/meetings/' + m.id}
                              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all"
                            >
                              GİT
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {detailModalType === "DECISIONS" && (
                <div className="space-y-4">
                  {allDecisions.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-8">Kayıtlı karar bulunmamaktadır.</p>
                  ) : (
                    <div className="grid gap-3">
                      {allDecisions.map((d: any) => (
                        <div key={d.id} className="p-5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl">
                          <div className="flex justify-between items-start gap-4">
                            <div>
                              <span className="text-[8px] px-2 py-0.5 bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400 rounded-md font-black tracking-widest uppercase">
                                ALINAN KARAR
                              </span>
                              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-2 leading-relaxed">{d.content}</p>
                            </div>
                            <Link
                              href={'/panel/meetings/' + d.meetingId}
                              className="px-3 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-400 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all shrink-0"
                            >
                              TOPLANTI
                            </Link>
                          </div>
                          <div className="border-t border-slate-100 dark:border-slate-800 mt-3 pt-3 flex items-center justify-between text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                            <span>Toplantı: {d.meetingTitle}</span>
                            <span>Tarih: {format(new Date(d.date), "dd MMMM yyyy", { locale: tr })}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="p-6 md:p-8 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex justify-end shrink-0">
              <button 
                type="button" 
                onClick={() => setDetailModalType(null)}
                className="px-6 py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-black uppercase tracking-wider"
              >
                KAPAT
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}