"use client";

import {
  TrendingUp, FileText, Phone, Bell,
  BarChart3, Users, Clock, ArrowRight, Target,
  Map as MapIcon, Navigation, CheckCircle2, Calendar, MapPin, Eye, Settings, Info, Cpu, DollarSign, Trophy
} from "lucide-react";
import ModuleBanner from "@/components/ModuleBanner";
import Link from "next/link";
import { useState, useEffect, useMemo, useCallback } from "react";
import useSWR from "swr";
import { List } from "react-window";
import { toast } from "react-hot-toast";
import dynamic from "next/dynamic";
// Lazy‑load heavy UI components (client‑only)
const debounce = (fn: (...args: any[]) => void, delay: number) => {
  let timer: NodeJS.Timeout;
  return (...args: any[]) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
};
const ReminderDrawer = dynamic(() => import("./components/shared/ReminderDrawer"), { ssr: false });
const CRMMapView = dynamic(() => import("./components/shared/CRMMapView"), { ssr: false });
const CRMTable = dynamic(() => import("./components/shared/CRMTable"), { ssr: false });
const CRMConfigModal = dynamic(() => import("./components/shared/CRMConfigModal"), { ssr: false });
import { CRMStats, Lead } from "./types";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

export default function CRMDashboard() {
  // debouncedSetActiveDetail will be defined after debounce helper
  const [isReminderOpen, setIsReminderOpen] = useState(false);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [statsData, setStatsData] = useState<CRMStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeDetail, setActiveDetail] = useState<{ title: string, data: any[] } | null>(null);
  const [mapFocusCoord, setMapFocusCoord] = useState<{ lat: number, lng: number, id: string } | null>(null);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [pipelineStages, setPipelineStages] = useState<any[]>([]);
  const [aiEnabled, setAiEnabled] = useState(false);

  // Debounce helper
function debounce(fn: (...args: any[]) => void, delay: number) {
  let timer: NodeJS.Timeout;
  return (...args: any[]) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

const fetcher = (url: string) => fetch(url).then(res => {
    if (!res.ok) throw new Error('Network response was not ok');
    return res.json();
  });

  const { data: apiLeads, error, mutate } = useSWR(`/api/crm/leads?t=${Date.now()}`, fetcher, { keepPreviousData: true });

  useEffect(() => {
    fetch('/api/auth/session').then(res => res.json()).then(data => setCurrentUser(data?.user));
  }, []);

  useEffect(() => {
    if (apiLeads) {
      const rawData: any[] = apiLeads;
      setLeads(rawData);
      
      const stats: CRMStats = {
        totalLeads: rawData.length,
        wonCount: rawData.filter(l => l.status === 'WON').length,
        wonLeads: rawData.filter(l => l.status === 'WON').length,
        lostCount: rawData.filter(l => l.status === 'LOST').length,
        pendingProposals: rawData.filter(l => l.status === 'PROPOSAL_SENT').length,
        todaysMeetings: 2,
        upcomingReminders: 5,
        pendingReminders: 5,
        conversionRate: rawData.length > 0 ? Math.round((rawData.filter(l => l.status === 'WON').length / rawData.length) * 100) : 0,
        potentialRevenue: rawData.reduce((acc, l) => acc + (l.potentialValue || 0), 0),
        actualRevenue: rawData.filter(l => l.status === 'WON').reduce((acc, l) => acc + (l.potentialValue || 0), 0),
        offerCount: rawData.reduce((acc, l) => acc + (l.offers?.length || 0), 0),
        forecastedRevenue: rawData.reduce((acc, l) => {
          const weight = l.status === 'WON' ? 1 : l.status === 'NEGOTIATION' ? 0.7 : l.status === 'PROPOSAL_SENT' ? 0.4 : 0.1;
          return acc + ((l.potentialValue || 0) * weight);
        }, 0)
      };
      setStatsData(stats);
      setLoading(false);
    }
  }, [apiLeads]);

  useEffect(() => {
    fetch('/api/crm/config/pipeline').then(res => res.json()).then(data => {
      if (data.length > 0) setPipelineStages(data);
      else setPipelineStages([
        { id: 'NEW', name: 'YENİ LEAD', color: '#6366f1' },
        { id: 'CONTACTED', name: 'GÖRÜŞME', color: '#3b82f6' },
        { id: 'PROPOSAL_SENT', name: 'TEKLİF', color: '#f59e0b' },
        { id: 'NEGOTIATION', name: 'PAZARLIK', color: '#f97316' },
        { id: 'WON', name: 'KAZANILDI', color: '#10b981' },
      ]);
    });

    fetch('/api/admin/tenant-settings').then(res => res.json()).then(data => {
      setAiEnabled(data.globalAiEnabled || false);
    });
  }, []);
  const debouncedSetActiveDetail = useCallback(debounce(setActiveDetail, 100), []);

  const visitStats = useMemo(() => [
    { name: 'Ziyaret Edildi', value: leads.filter((l: any) => l.lastVisitAt).length, color: '#10b981' },
    { name: 'Planlanan', value: leads.filter((l: any) => l.nextVisitAt).length, color: '#4f46e5' },
    { name: 'Ziyaret Edilmedi', value: leads.filter((l: any) => !l.lastVisitAt && !l.nextVisitAt).length, color: '#f59e0b' },
  ], [leads]);

  return (
    <div className="space-y-8 pb-10">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner
          title="CRM - MÜŞTERİ İLİŞKİLERİ"
          subtitle="Satış operasyonunuzun nabzı burada atıyor. Tüm adayları, ziyaretleri ve fırsatları yönetin."
          icon={<Target className="w-6 h-6 text-indigo-500" />}
          rightContent={
            <div className="flex gap-4">
              {(currentUser?.role === 'SUPER_ADMIN' || currentUser?.role === 'ADMIN') && (
                <button
                  onClick={() => setIsConfigOpen(true)}
                  className="bg-slate-900 hover:bg-black text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-all shadow-lg"
                >
                  <Settings className="w-4 h-4" /> Ayarlar
                </button>
              )}
              <button
                onClick={() => setIsReminderOpen(true)}
                className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-all border border-white/10"
              >
                <Bell className="w-4 h-4" /> Hatırlatıcılar
              </button>
              <Link href="/panel/crm/pipeline" className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-all shadow-lg shadow-indigo-500/20" onClick={(e) => e.stopPropagation()}>
                <BarChart3 className="w-4 h-4" /> Pipeline'a Git
              </Link>
            </div>
          }
        />
      </div>

      {/* Interactive Stats Grid */}
      <div className="-mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[
          { id: 'all', title: "Aktif Adaylar", value: statsData?.totalLeads || 0, subtitle: "Toplam Portföy", icon: <Users className="w-6 h-6" />, color: "bg-indigo-600", data: leads },
          { id: 'won', title: "Kazanılan", value: statsData?.wonCount || 0, subtitle: `Başarı Oranı %${statsData?.conversionRate || 0}`, icon: <TrendingUp className="w-6 h-6" />, color: "bg-emerald-500", data: leads.filter(l => l.status === 'WON') },
          { id: 'revenue', title: "Öngörülen Ciro", value: statsData?.forecastedRevenue?.toLocaleString('tr-TR') + ' ₺', subtitle: "Ağırlıklı Tahmin", icon: <DollarSign className="w-6 h-6" />, color: "bg-amber-500", data: leads.filter(l => (l.potentialValue || 0) > 0) },
          { id: 'offers', title: "Teklifler", value: statsData?.offerCount || 0, subtitle: "Hazırlanan Teklifler", icon: <FileText className="w-6 h-6" />, color: "bg-blue-500", data: leads.filter(l => l.offers && l.offers.length > 0).flatMap(l => l.offers.map((o: any) => ({ ...o, companyName: l.companyName }))) },
        ].map((stat) => (
          <div
            key={stat.id}
            onClick={() => debouncedSetActiveDetail({ title: stat.title, data: stat.data })}
            className="bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] border border-gray-100 dark:border-white/5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all cursor-pointer group relative overflow-hidden"
          >
            <div className="relative z-10 flex flex-col h-full">
              <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 ${stat.color} text-white rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
                  {stat.icon}
                </div>
                {stat.id === 'revenue' && aiEnabled && (
                  <div className="flex items-center gap-1 bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-full text-[8px] font-black animate-pulse">
                    <Cpu className="w-2 h-2" /> AI TAHMİNİ
                  </div>
                )}
              </div>
              <div className="mt-auto">
                <h3 className="text-2xl font-black italic tracking-tighter mb-1">{stat.value}</h3>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{stat.subtitle}</p>
              </div>
            </div>
            <div className={`absolute -right-4 -bottom-4 w-24 h-24 ${stat.color} opacity-5 rounded-full group-hover:scale-150 transition-transform`} />
          </div>
        ))}
      </div>

      {leads.length > 0 ? (
        <CRMMapView leads={leads} focusCoord={mapFocusCoord} />
      ) : (
        <div className="p-8 text-center text-slate-500 italic">Harita verisi bulunamadı.</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Satış Hunisi Widget'ı */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-[3rem] p-10 border border-gray-100 dark:border-white/5 shadow-sm">
          <div className="flex justify-between items-center mb-10">
            <h3 className="text-2xl font-black italic flex items-center gap-3 uppercase tracking-tighter">
              <TrendingUp className="w-7 h-7 text-emerald-500" /> Satış Hunisi (Pipeline)
            </h3>
            <span className="px-4 py-1 bg-gray-50 dark:bg-white/5 rounded-full text-[10px] font-black uppercase tracking-widest text-slate-400">Anlık Durum</span>
          </div>

          <div className="space-y-8">
            {pipelineStages.map((stage, i) => {
              const stageId = stage.id || `stage-${stage.name.toLowerCase().replace(/ /g, '-')}`;
              const stageLeads = leads.filter(l => l.status === stageId || l.status === stage.name);
              return (
                <div
                  key={i}
                  className="group cursor-pointer"
                  onClick={() => debouncedSetActiveDetail({ title: stage.name, data: stageLeads })}
                >
                  <div className="flex justify-between items-end mb-3">
                    <span className="text-xs font-black italic uppercase tracking-widest text-slate-500 group-hover:text-indigo-600 transition-colors">{stage.name}</span>
                    <span className="text-[11px] font-black uppercase tracking-tighter bg-gray-50 dark:bg-white/5 px-3 py-1 rounded-lg">{stageLeads.length} ADAY</span>
                  </div>
                  <div className="h-4 bg-gray-100 dark:bg-white/5 rounded-full overflow-hidden p-1 border border-gray-100 dark:border-white/5">
                    <div
                      className="h-full rounded-full transition-all duration-1000 group-hover:brightness-110 shadow-sm"
                      style={{ 
                        width: `${(stageLeads.length / (leads.length || 1)) * 100}%`,
                        backgroundColor: stage.color || '#6366f1'
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Son Aktiviteler */}
        <div className="bg-slate-900 text-white p-8 rounded-[3rem] shadow-2xl shadow-indigo-500/10 border border-white/5">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-lg font-black italic uppercase tracking-tighter flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-400" /> Son Aktiviteler
            </h3>
            <span className="animate-pulse w-2 h-2 bg-emerald-500 rounded-full shadow-[0_0_10px_#10b981]" />
          </div>

          <div className="space-y-6 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
            {leads.length > 0 ? (
              <List
                height={400}
                width="100%"
                itemCount={Math.min(
                  leads
                    .flatMap(l => (l.activities || []).map((a: any) => ({ ...a, companyName: l.companyName })))
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .length,
                  10
                )}
                itemSize={80}
              >
                {({ index, style }) => {
                  const activities = leads
                    .flatMap(l => (l.activities || []).map((a: any) => ({ ...a, companyName: l.companyName })))
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
                  const act = activities[index];
                  return (
                    <div style={style} key={index} className="relative pl-6 border-l border-white/10 pb-2">
                      <div className="absolute left-[-5px] top-0 w-2 h-2 rounded-full bg-indigo-500" />
                      <div className="flex justify-between items-start mb-1">
                        <span className="text-[9px] font-black text-indigo-300 uppercase tracking-widest">{act.companyName}</span>
                        <span className="text-[8px] text-slate-500 font-bold uppercase">{act.type}</span>
                      </div>
                      <p className="text-[11px] text-slate-300 font-medium leading-relaxed">{act.content}</p>
                      <p className="text-[9px] text-slate-500 mt-2 italic">👤 {act.performedBy}</p>
                    </div>
                  );
                }}
              </List>
            ) : (
              <div className="text-center py-20 italic text-slate-500 text-xs">Henüz aktivite kaydı bulunmuyor.</div>
            )}
          </div>

          <button className="w-full mt-8 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all border border-white/5">
            Tüm Akışı Görüntüle
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Saha Ziyareti Analizi */}
        <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-10 border border-gray-100 dark:border-white/5 shadow-sm">
          <h3 className="text-2xl font-black italic flex items-center gap-3 uppercase tracking-tighter mb-10">
            <MapIcon className="w-7 h-7 text-rose-500" /> Saha Analizi
          </h3>

          <div className="h-[300px] w-full mb-8 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={visitStats}
                  cx="50%"
                  cy="50%"
                  innerRadius={80}
                  outerRadius={110}
                  paddingAngle={10}
                  dataKey="value"
                  stroke="none"
                  onClick={(data) => {
                    const n = data?.name || 'Genel';
                    const filtered = n === 'Ziyaret Edildi' ? leads.filter(l => l.lastVisitAt) :
                      n === 'Planlanan' ? leads.filter(l => l.nextVisitAt) :
                        leads.filter(l => !l.lastVisitAt && !l.nextVisitAt);
                    debouncedSetActiveDetail({ title: n, data: filtered });
                  }}
                >
                  {visitStats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} className="cursor-pointer hover:opacity-80 transition-opacity" />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-3xl font-black italic tracking-tighter text-indigo-600">
                {leads.length > 0 ? Math.round((leads.filter((l: any) => l.lastVisitAt).length / leads.length) * 100) : 0}%
              </span>
              <span className="text-[8px] font-black uppercase text-slate-400 tracking-widest leading-none">HAKİMİYET</span>
            </div>
          </div>

          <div className="space-y-3">
            {visitStats.map((stat, i) => (
              <div
                key={i}
                onClick={() => {
                  const filtered = stat.name === 'Ziyaret Edildi' ? leads.filter(l => l.lastVisitAt) :
                    stat.name === 'Planlanan' ? leads.filter(l => l.nextVisitAt) :
                      leads.filter(l => !l.lastVisitAt && !l.nextVisitAt);
                  debouncedSetActiveDetail({ title: stat.name, data: filtered });
                }}
                className="flex items-center justify-between p-4 rounded-2xl bg-gray-50 dark:bg-white/5 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 cursor-pointer transition-all border border-transparent hover:border-indigo-100"
              >
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: stat.color }} />
                  <span className="text-[10px] font-black uppercase tracking-widest">{stat.name}</span>
                </div>
                <span className="text-xs font-black text-slate-900 dark:text-white">{stat.value} Firma</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-10 border border-gray-100 dark:border-white/5 shadow-sm">
          <div className="flex justify-between items-center mb-10">
            <h3 className="text-2xl font-black italic flex items-center gap-3 uppercase tracking-tighter">
              <Trophy className="w-7 h-7 text-emerald-500" /> Ekip Performansı
            </h3>
            <span className="px-4 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black uppercase tracking-widest">Aylık Liderler</span>
          </div>

          <div className="space-y-6">
             {Array.from(new Set(leads.map(l => l.assignedTo?.firstName).filter(Boolean))).map((name, i) => {
                const staffLeads = leads.filter(l => l.assignedTo?.firstName === name);
                const wonCount = staffLeads.filter(l => l.status === 'WON').length;
                const totalValue = staffLeads.reduce((acc, l) => acc + (l.potentialValue || 0), 0);
                return (
                  <div key={i} className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-white/2 rounded-2xl border border-transparent hover:border-emerald-200 transition-all">
                     <div className="w-10 h-10 rounded-full bg-slate-900 text-white flex items-center justify-center font-black text-xs uppercase">
                        {name?.[0]}
                     </div>
                     <div className="flex-1">
                        <h4 className="text-xs font-black uppercase italic">{name}</h4>
                        <div className="flex items-center gap-4 mt-1">
                           <div className="flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                              <span className="text-[10px] font-black">{wonCount} Satış</span>
                           </div>
                           <div className="flex items-center gap-1">
                              <DollarSign className="w-3 h-3 text-indigo-500" />
                              <span className="text-[10px] font-black">{totalValue.toLocaleString('tr-TR')} ₺</span>
                           </div>
                        </div>
                     </div>
                     <div className="text-right">
                        <span className="text-[10px] font-black text-emerald-600">%{(wonCount / (staffLeads.length || 1) * 100).toFixed(0)} BAŞARI</span>
                     </div>
                  </div>
                )
             })}
          </div>
        </div>
      </div>

      {activeDetail && (
        <CRMTable
          title={activeDetail.title}
          data={activeDetail.data}
          onClose={() => setActiveDetail(null)}
          onMapFocus={(lat, lng, id) => {
            setMapFocusCoord({ lat, lng, id });
            setActiveDetail(null); // Optional: close table to see map
          }}
        />
      )}

      <ReminderDrawer isOpen={isReminderOpen} onClose={() => setIsReminderOpen(false)} />

      <CRMConfigModal
        isOpen={isConfigOpen}
        onClose={() => setIsConfigOpen(false)}
        currentUser={currentUser}
      />
    </div>
  );
}

function AlertCircle(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" x2="12" y1="8" y2="12" />
      <line x1="12" x2="12.01" y1="16" y2="16" />
    </svg>
  );
}

