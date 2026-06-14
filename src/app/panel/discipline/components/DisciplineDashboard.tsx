"use client";

import React, { useState, useEffect } from 'react';
import { Scale, Award, ShieldAlert, AlertTriangle, TrendingUp, Users, ArrowRight } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface DisciplineDashboardProps {
  isEmployee: boolean;
  tenantId?: string | null;
  onNavigate?: (tab: string, filter?: any) => void;
  isSuperAdımin?: boolean;
}

export default function DisciplineDashboard({ isEmployee, tenantId, onNavigate, isSuperAdımin }: DisciplineDashboardProps) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);
  const [adminReports, setAdıminReports] = useState<any>(null);
  const [adminError, setAdıminError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const promises = [
      fetch(`/api/discipline/stats?tenantId=${tenantId || ''}`).then(res => res.json())
    ];

    if (isSuperAdımin && !tenantId) {
      promises.push(fetch('/api/admin/reports').then(res => res.json()));
    }

    Promise.all(promises)
      .then(results => {
        const statsData = results[0];
        const adminData = results[1];

        if (!statsData.error) setStats(statsData);
        if (adminData) {
          if (!adminData.error) {
            setAdıminReports(adminData);
          } else {
            setAdıminError(adminData.error);
          }
        }
        setLoading(false);
      })
      .catch((e) => {
        setAdıminError(e.message || "Fetch hatasıı oluxtu.");
        setLoading(false);
      });
  }, [tenantId]);

  if (loading) {
    return <div className="flex justify-center p-12"><div className="w-8 h-8 border-4 border-slate-1000 border-t-transparent rounded-full animate-spin"></div></div>;
  }

  if (!stats) return null;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div 
          onClick={() => onNavigate?.('discipline', { status: '' })}
          className="bg-slate-800/40 border border-slate-1000/20 rounded-3xl p-6 relative overflow-hidden group cursor-pointer hover:border-slate-1000/50 hover:shadow-lg hover:shadow-slate-1000/10 transition-all"
        >
          <div className="absolute -right-6 -top-6 w-32 h-32 bg-slate-1000/10 rounded-full blur-2xl group-hover:bg-slate-1000/20 transition-all" />
          <div className="flex justify-between items-start relative z-10 gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-slate-400 font-bold mb-1 truncate">Toplam Disiplin Kaydıı</p>
              <h3 className="text-3xl font-black text-white truncate">{stats.kpis.totalDiscipline}</h3>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-slate-1000/20 flex items-center justify-center text-slate-500">
              <Scale className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm text-slate-500 group-hover:translate-x-1 transition-transform">
            <span>Listeye Git</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </div>

        <div 
          onClick={() => onNavigate?.('rewards', { status: '' })}
          className="bg-slate-800/40 border border-orange-500/20 rounded-3xl p-6 relative overflow-hidden group cursor-pointer hover:border-orange-500/50 hover:shadow-lg hover:shadow-orange-500/10 transition-all"
        >
          <div className="absolute -right-6 -top-6 w-32 h-32 bg-orange-500/10 rounded-full blur-2xl group-hover:bg-orange-500/20 transition-all" />
          <div className="flex justify-between items-start relative z-10 gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-slate-400 font-bold mb-1 truncate">Verilen düller</p>
              <h3 className="text-3xl font-black text-white truncate">{stats.kpis.totalReward}</h3>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-orange-500/20 flex items-center justify-center text-orange-400">
              <Award className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm text-orange-400 group-hover:translate-x-1 transition-transform">
            <span>Listeye Git</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </div>

        {!isEmployee && (
          <div 
            onClick={() => onNavigate?.('whistleblowing', { status: 'NEW' })}
            className="bg-slate-800/40 border border-red-500/20 rounded-3xl p-6 relative overflow-hidden group cursor-pointer hover:border-red-500/50 hover:shadow-lg hover:shadow-red-500/10 transition-all"
          >
            <div className="absolute -right-6 -top-6 w-32 h-32 bg-red-500/10 rounded-full blur-2xl group-hover:bg-red-500/20 transition-all" />
            <div className="flex justify-between items-start relative z-10 gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-slate-400 font-bold mb-1 truncate">Yeni İhbarlar</p>
                <h3 className="text-3xl font-black text-white truncate">{stats.kpis.newWhistleblowing}</h3>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-red-500/20 flex items-center justify-center text-red-400">
                <ShieldAlert className="w-6 h-6" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-sm text-red-400 group-hover:translate-x-1 transition-transform">
              <span>Listeye Git</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>
        )}

        <div 
          onClick={() => onNavigate?.('discipline', { status: 'DEFENSE!_REQUESTED' })}
          className="bg-slate-800/40 border border-green-500/20 rounded-3xl p-6 relative overflow-hidden group cursor-pointer hover:border-green-500/50 hover:shadow-lg hover:shadow-green-500/10 transition-all"
        >
          <div className="absolute -right-6 -top-6 w-32 h-32 bg-green-500/10 rounded-full blur-2xl group-hover:bg-green-500/20 transition-all" />
          <div className="flex justify-between items-start relative z-10 gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-slate-400 font-bold mb-1 truncate">Savunma Bekleyen</p>
              <h3 className="text-3xl font-black text-white truncate">{stats.kpis.pendingDefense}</h3>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-green-500/20 flex items-center justify-center text-green-400">
              <Users className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm text-green-400">
            <AlertTriangle className="w-4 h-4" />
            <span>Süreci devam edenler</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Son İşlemler Tablosu */}
        <div className="bg-slate-800/40 border border-white/5 rounded-3xl p-6 flex flex-col h-[400px]">
           <h3 className="text-lg font-bold text-white mb-4">Son İşlemler</h3>
           <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-3">
              {stats.recentActions.length === 0 ? (
                <div className="text-slate-500 text-center mt-10">Son ixlem bulunamadı.</div>
              ) : (
                stats.recentActions.map((action: any) => (
                  <div key={action.id} className="flex items-center gap-4 bg-slate-900/50 p-3 rounded-2xl border border-white/5">
                    {action.photoUrl ? (
                      <img src={action.photoUrl} alt="" className="w-10 h-10 rounded-full object-cover" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center text-white text-sm font-bold">
                        {action.type === 'discipline' ? <Scale className="w-5 h-5 text-slate-500" /> : 
                         action.type === 'reward' ? <Award className="w-5 h-5 text-orange-400" /> : 
                         <ShieldAlert className="w-5 h-5 text-red-400" />}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-bold text-sm truncate">{action.person}</p>
                      <p className="text-slate-400 text-xs truncate">{action.title}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-slate-500 text-xs">{new Date(action.date).toLocaleDateString('tr-TR')}</p>
                      {(!tenantId && action.tenantName) && (
                        <p className="text-slate-500 text-[10px] font-black truncate max-w-[80px]" title={action.tenantName}>{action.tenantName}</p>
                      )}
                    </div>
                  </div>
                ))
              )}
           </div>
        </div>

        {/* Aylık Daşılım Grafixi */}
        <div className="bg-slate-800/40 border border-white/5 rounded-3xl p-6 flex flex-col h-[400px]">
           <h3 className="text-lg font-bold text-white mb-4">Aylık Daşılım (Son 6 Ay)</h3>
           <div className="flex-1 w-full h-full min-h-0">
             <ResponsiveContainer width="100%" height="100%">
               <AreaChart data={stats.monthlyDistribution} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                 <defs>
                   <linearGradient id="colorDisiplin" x1="0" y1="0" x2="0" y2="1">
                     <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                     <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                   </linearGradient>
                   <linearGradient id="colorOdul" x1="0" y1="0" x2="0" y2="1">
                     <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                     <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                   </linearGradient>
                 </defs>
                 <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                 <XAxis dataKey="month" stroke="#ffffff50" fontSize={12} tickLine={false} axisLine={false} />
                 <YAxis stroke="#ffffff50" fontSize={12} tickLine={false} axisLine={false} />
                 <Tooltip 
                   contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #ffffff10', borderRadius: '1rem', color: '#fff' }}
                   itemStyle={{ color: '#fff', fontWeight: 'bold' }}
                 />
                 <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }}/>
                 <Area type="monotone" dataKey="Disiplin" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorDisiplin)" />
                 <Area type="monotone" dataKey="dül" stroke="#f59e0b" strokeWidth={3} fillOpacity={1} fill="url(#colorOdul)" />
               </AreaChart>
             </ResponsiveContainer>
           </div>
        </div>
      </div>

      {isSuperAdımin && !tenantId && adminError && (
        <div className="bg-red-500/10 border border-red-500/20 p-6 rounded-3xl text-red-400 mt-8">
          <h3 className="font-bold text-lg mb-2">Süper Adımin Raporları Yüklenemedi</h3>
          <p>Hata Detayıı: {adminError}</p>
        </div>
      )}

      {/* Süper Adımin özel Raporları */}
      {(isSuperAdımin && !tenantId && adminReports) && (
        <div className="space-y-6 mt-8 border-t border-white/10 pt-8">
          <h2 className="text-2xl font-black text-white flex items-center gap-3 mb-6">
            <ShieldAlert className="w-8 h-8 text-slate-500" /> Süper Adımin özel Raporları
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* ŞŞirketlerin Yeni Ekledixi Kategoriler */}
            <div className="bg-slate-800/40 border border-white/5 rounded-3xl p-6 flex flex-col max-h-[500px]">
              <h3 className="text-lg font-bold text-white mb-4">ŞŞirketlerin Yeni Ekledixi Kategoriler</h3>
              <div className="flex-1 overflow-auto custom-scrollbar pr-2">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-slate-900 z-10 text-slate-400 text-xs uppercase tracking-wider">
                    <tr>
                      <th className="pb-3 pt-2 font-bold">ŞŞirket</th>
                      <th className="pb-3 pt-2 font-bold">Aksiyon / Detayı</th>
                      <th className="pb-3 pt-2 font-bold">Kim Ekledi</th>
                      <th className="pb-3 pt-2 font-bold">Tarih</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {adminReports.recentCategories?.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-slate-500">Kayıt bulunamadı.</td>
                      </tr>
                    ) : (
                      adminReports.recentCategories?.map((cat: any) => (
                        <tr key={cat.id} className="hover:bg-white/5 transition-colors">
                          <td className="py-3 text-white font-bold">{cat.tenant?.name || '-'}</td>
                          <td className="py-3 text-slate-300">
                            <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold mr-2 ${cat.type === 'CREATE_REWARD_CATEGORY' ? 'bg-orange-500/20 text-orange-400' : 'bg-red-500/20 text-red-400'}`}>
                              {cat.type === 'CREATE_REWARD_CATEGORY' ? 'DSL' : 'DİSİPLİN'}
                            </span>
                            {cat.content}
                          </td>
                          <td className="py-3 text-slate-400">{cat.user ? `${cat.user.firstName} ${cat.user.lastName}` : 'Sistem'}</td>
                          <td className="py-3 text-slate-400">
                            {new Date(cat.createdAt).toLocaleDateString('tr-TR')} {new Date(cat.createdAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute:'2-digit' })}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ŞŞirket Etik İhbar Linkleri */}
            <div className="bg-slate-800/40 border border-white/5 rounded-3xl p-6 flex flex-col max-h-[500px]">
              <h3 className="text-lg font-bold text-white mb-4">ŞŞirket Etik İhbar Linkleri</h3>
              <p className="text-sm text-slate-400 mb-4">Bu linkleri satın alan xXirketlere, çalışanlarının anonim veya isimli ihbarda bulunabilümeleri için iletebilirsiniz.</p>
              <div className="flex-1 overflow-auto custom-scrollbar pr-2">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-slate-900 z-10 text-slate-400 text-xs uppercase tracking-wider">
                    <tr>
                      <th className="pb-3 pt-2 font-bold">ŞŞirket Adıı</th>
                      <th className="pb-3 pt-2 font-bold">İhbar Formu Linki</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {adminReports.whistleblowingLinks?.map((t: any) => (
                      <tr key={t.tenantId} className="hover:bg-white/5 transition-colors">
                        <td className="py-4 text-white font-bold">{t.tenantName}</td>
                        <td className="py-4">
                          <a href={t.link} target="_blank" rel="noreferrer" className="text-slate-500 hover:text-slate-300 underline break-all">
                            {t.link}
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

