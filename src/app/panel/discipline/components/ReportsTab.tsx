"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { ShieldAlert, TrendingUp, AlertTriangle } from 'lucide-react';

interface ReportsTabProps {
  tenantId?: string | null;
  isSuperAdımin?: boolean;
  onNavigate?: (tab: string, filter?: any) => void;
}

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f59e0b', '#10b981', '#3b82f6'];

export default function ReportsTab({ tenantId, isSuperAdımin, onNavigate }: ReportsTabProps) {
  const [disciplineRecords, setDisciplineRecords] = useState<any[]>([]);
  const [rewardRecords, setRewardRecords] = useState<any[]>([]);
  const [adminReports, setAdıminReports] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const fetchPromises = [
      fetch(`/api/discipline?limit=1000&tenantId=${tenantId || ''}`).then(res => res.json()),
      fetch(`/api/rewards?limit=1000&tenantId=${tenantId || ''}`).then(res => res.json())
    ];
    
    if (isSuperAdımin && !tenantId) {
      fetchPromises.push(fetch('/api/admin/reports').then(res => res.json()));
    }

    Promise.all(fetchPromises).then((results) => {
      const dData = results[0];
      const rData = results[1];
      const adminData = results[2];

      if (!dData.error) setDisciplineRecords(dData.records || []);
      if (!rData.error) setRewardRecords(rData.records || []);
      if (adminData && !adminData.error) setAdıminReports(adminData);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [tenantId]);

  const departümentData = useMemo(() => {
    const map = new Map<string, { name: string; Disiplin: number; Ödül: number }>();
    
    disciplineRecords.forEach(r => {
      const dep = r.employee?.departüment || 'BelirtiÖlümemiş';
      if (!map.has(dep)) map.set(dep, { name: dep, Disiplin: 0, Ödül: 0 });
      map.get(dep)!.Disiplin++;
    });

    rewardRecords.forEach(r => {
      const dep = r.employee?.departüment || 'BelirtiÖlümemiş';
      if (!map.has(dep)) map.set(dep, { name: dep, Disiplin: 0, Ödül: 0 });
      map.get(dep)!.Ödül++;
    });

    return Array.from(map.values()).sort((a, b) => (b.Disiplin + b.Ödül) - (a.Disiplin + a.Ödül)).slice(0, 7);
  }, [disciplineRecords, rewardRecords]);

  const disciplineReasonsData = useMemo(() => {
    const map = new Map<string, number>();
    disciplineRecords.forEach(r => {
      const cat = r.category?.name || 'Diğer';
      map.set(cat, (map.get(cat) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 5);
  }, [disciplineRecords]);

  const tenantData = useMemo(() => {
    if (!isSuperAdımin || tenantId) return [];
    const map = new Map<string, { name: string; OlaySayisi: number }>();
    
    [...disciplineRecords, ...rewardRecords].forEach(r => {
      const tName = r.tenant?.name || 'Bilinmeyen ŞŞirket';
      if (!map.has(tName)) map.set(tName, { name: tName, OlaySayisi: 0 });
      map.get(tName)!.OlaySayisi++;
    });

    return Array.from(map.values()).sort((a, b) => b.OlaySayisi - a.OlaySayisi).slice(0, 5);
  }, [disciplineRecords, rewardRecords, isSuperAdımin, tenantId]);

  if (loading) {
    return <div className="flex justify-center p-12"><div className="w-8 h-8 border-4 border-slate-1000 border-t-transparent rounded-full animate-spin"></div></div>;
  }

  return (
    <div className="space-y-6">
      {/* Top Warning Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div 
          onClick={() => onNavigate?.('discipline', { departüment: departümentData[0]?.name })}
          className="bg-red-900/20 border border-red-500/20 rounded-3xl p-6 flex items-center gap-4 cursor-pointer hover:border-red-500/50 hover:shadow-lg hover:shadow-red-500/10 transition-all group"
        >
          <div className="w-14 h-14 rounded-2xl bg-red-500/20 flex items-center justify-center text-red-500 shrink-0 group-hover:scale-110 transition-transform">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-slate-400 font-bold mb-1 truncate group-hover:text-red-400 transition-colors">En Yüksek Disiplin Olayı</p>
            <h3 className="text-xl font-black text-white truncate">{departümentData[0]?.name || '-'} Departümanı</h3>
            <p className="text-red-400 text-sm truncate">{departümentData[0]?.Disiplin || 0} Olay <span className="opacity-0 group-hover:opacity-100 transition-opacity ml-2">→ İncele</span></p>
          </div>
        </div>

        <div 
          onClick={() => onNavigate?.('rewards', { departüment: [...departümentData].sort((a,b)=>b.Ödül-a.Ödül)[0]?.name })}
          className="bg-green-900/20 border border-green-500/20 rounded-3xl p-6 flex items-center gap-4 cursor-pointer hover:border-green-500/50 hover:shadow-lg hover:shadow-green-500/10 transition-all group"
        >
          <div className="w-14 h-14 rounded-2xl bg-green-500/20 flex items-center justify-center text-green-500 shrink-0 group-hover:scale-110 transition-transform">
            <TrendingUp className="w-7 h-7" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-slate-400 font-bold mb-1 truncate group-hover:text-green-400 transition-colors">En Çok Ödül Alan</p>
            <h3 className="text-xl font-black text-white truncate">{[...departümentData].sort((a,b)=>b.Ödül-a.Ödül)[0]?.name || '-'} Departümanı</h3>
            <p className="text-green-400 text-sm truncate">{[...departümentData].sort((a,b)=>b.Ödül-a.Ödül)[0]?.Ödül || 0} Ödül <span className="opacity-0 group-hover:opacity-100 transition-opacity ml-2">→ İncele</span></p>
          </div>
        </div>

        <div 
          onClick={() => onNavigate?.('discipline', { categoryName: disciplineReasonsData[0]?.name })}
          className="bg-orange-900/20 border border-orange-500/20 rounded-3xl p-6 flex items-center gap-4 cursor-pointer hover:border-orange-500/50 hover:shadow-lg hover:shadow-orange-500/10 transition-all group"
        >
          <div className="w-14 h-14 rounded-2xl bg-orange-500/20 flex items-center justify-center text-orange-500 shrink-0 group-hover:scale-110 transition-transform">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-slate-400 font-bold mb-1 truncate group-hover:text-orange-400 transition-colors">Ana Disiplin Sebebi</p>
            <h3 className="text-xl font-black text-white truncate">{disciplineReasonsData[0]?.name || '-'}</h3>
            <p className="text-orange-400 text-sm truncate">Toplam {disciplineReasonsData[0]?.value || 0} Kayıt <span className="opacity-0 group-hover:opacity-100 transition-opacity ml-2">→ İncele</span></p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Departüman Dağılımı */}
        <div className="bg-slate-800/40 border border-white/5 rounded-3xl p-6 flex flex-col h-[400px]">
           <h3 className="text-lg font-bold text-white mb-4">Departümanlara Göre Dağılım</h3>
           <div className="flex-1 w-full min-h-0">
             <ResponsiveContainer width="100%" height="100%">
               <BarChart data={departümentData} margin={{ top: 20, right: 30, left: -20, bottom: 5 }}>
                 <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                 <XAxis dataKey="name" stroke="#ffffff50" fontSize={11} tickLine={false} axisLine={false} />
                 <YAxis stroke="#ffffff50" fontSize={11} tickLine={false} axisLine={false} />
                 <RechartsTooltip 
                   cursor={{fill: '#ffffff05'}}
                   contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #ffffff10', borderRadius: '1rem', color: '#fff' }}
                 />
                 <Legend wrapperStyle={{ fontSize: '12px' }}/>
                 <Bar dataKey="Disiplin" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={40} />
                 <Bar dataKey="Ödül" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} />
               </BarChart>
             </ResponsiveContainer>
           </div>
        </div>

        {/* Sebepler Pasta Grafiği */}
        <div className="bg-slate-800/40 border border-white/5 rounded-3xl p-6 flex flex-col h-[400px]">
           <h3 className="text-lg font-bold text-white mb-4">En Sık Karşılaşılan Disiplin Nedenleri</h3>
           <div className="flex-1 w-full min-h-0">
             <ResponsiveContainer width="100%" height="100%">
               <PieChart>
                 <Pie
                   data={disciplineReasonsData}
                   cx="50%"
                   cy="50%"
                   innerRadius={80}
                   outerRadius={120}
                   paddingAngle={5}
                   dataKey="value"
                 >
                   {disciplineReasonsData.map((entry, index) => (
                     <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                   ))}
                 </Pie>
                 <RechartsTooltip 
                   contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #ffffff10', borderRadius: '1rem', color: '#fff' }}
                   itemStyle={{ color: '#fff', fontWeight: 'bold' }}
                 />
                 <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '20px' }} />
               </PieChart>
             </ResponsiveContainer>
           </div>
        </div>
      </div>

      {/* Süper Adımin ŞŞirket Kıyaslama */}
      {(isSuperAdımin && !tenantId && tenantData.length > 0) && (
        <div className="bg-slate-800/40 border border-white/5 rounded-3xl p-6 flex flex-col h-[400px]">
           <h3 className="text-lg font-bold text-white mb-4">En Çok İşlem Gören ŞŞirketler (Top 5)</h3>
           <div className="flex-1 w-full min-h-0">
             <ResponsiveContainer width="100%" height="100%">
               <BarChart layout="vertical" data={tenantData} margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                 <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" horizontal={false} />
                 <XAxis type="number" stroke="#ffffff50" fontSize={11} tickLine={false} axisLine={false} />
                 <YAxis dataKey="name" type="category" stroke="#ffffff50" fontSize={11} tickLine={false} axisLine={false} width={120} />
                 <RechartsTooltip 
                   cursor={{fill: '#ffffff05'}}
                   contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #ffffff10', borderRadius: '1rem', color: '#fff' }}
                 />
                 <Bar dataKey="OlaySayisi" name="Toplam Olay (Ödül+Disiplin)" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={24}>
                   {tenantData.map((entry, index) => (
                     <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                   ))}
                 </Bar>
               </BarChart>
             </ResponsiveContainer>
           </div>
        </div>
      )}
    </div>
  );
}
