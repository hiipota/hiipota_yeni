"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend
} from "recharts";
import { 
  Activity, ShieldAlert, Zap, Database, TrendingUp, 
  ChevronRight, AlertCircle, CheckCircle2, Info, Globe, Map as MapIcon
} from "lucide-react";

export default function SystemAnalysisPage() {
  const { data: session } = useSession();
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isSuperAdmin) {
      fetch("/api/admin/system-analysis")
        .then(res => res.json())
        .then(d => {
          setData(d);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [isSuperAdmin]);

  if (!isSuperAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-slate-400">
        <ShieldAlert className="w-16 h-16 mb-4 opacity-20" />
        <p className="font-bold font-black uppercase tracking-widest italic">Yetkisiz Erişim</p>
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-700 max-w-[1600px] mx-auto p-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-black text-slate-900 flex items-center gap-4 tracking-tighter italic uppercase">
            <Activity className="w-10 h-10 text-indigo-600 animate-pulse" />
            Sistem & Şehir Trafik Analizi
          </h1>
          <p className="text-slate-500 mt-2 max-w-2xl font-medium italic">
            Gerçek zamanlı <span className="text-emerald-600 font-black">İBB UYM</span> trafik verileri ve küresel sistem yük dağılımı.
          </p>
        </div>
        <div className="flex items-center gap-3 bg-indigo-50 px-4 py-2 rounded-2xl border border-indigo-100">
          <div className="w-2 h-2 bg-indigo-600 rounded-full animate-ping" />
          <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest italic">Live Monitor Aktif</span>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {/* IBB Traffic Card - THE NEW SYSTEM */}
        <div className="bg-slate-900 p-6 rounded-[2.5rem] border border-slate-800 shadow-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
             <MapIcon className="w-16 h-16 text-emerald-400" />
          </div>
          <p className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.2em] mb-1">İBB YOL TRAFİĞİ</p>
          <div className="flex items-end gap-2">
            <span className="text-4xl font-black text-white italic">%{data.ibbTraffic?.TI || 0}</span>
            <span className="text-[10px] text-emerald-400 mb-2 font-bold uppercase italic">YOĞUNLUK</span>
          </div>
          <div className="mt-4 space-y-1 border-t border-white/5 pt-3">
             <div className="flex justify-between text-[9px] font-bold uppercase italic text-slate-400">
                <span>Anadolu Yakası:</span>
                <span className="text-white">%{data.ibbTraffic?.TI_An || 0}</span>
             </div>
             <div className="flex justify-between text-[9px] font-bold uppercase italic text-slate-400">
                <span>Avrupa Yakası:</span>
                <span className="text-white">%{data.ibbTraffic?.TI_Av || 0}</span>
             </div>
          </div>
        </div>

        {/* System Traffic Card */}
        <div className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
             <Zap className="w-16 h-16 text-indigo-600" />
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">SİSTEM YOĞUNLUĞU (24S)</p>
          <div className="flex items-end gap-2">
            <span className="text-3xl font-black text-slate-900">{(data.liveTraffic?.total || 0).toLocaleString()}</span>
            <span className="text-[10px] text-slate-400 mb-1 font-bold uppercase italic">İşlem</span>
          </div>
          <div className="mt-4 flex items-center gap-2 text-[10px] text-indigo-600 font-bold bg-indigo-50 px-2 py-1 rounded-full w-fit italic">
             Stabil Akış
          </div>
        </div>

        <div className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">TOPLAM VERİ HAVUZU</p>
          <div className="flex items-end gap-2 text-slate-900">
            <span className="text-3xl font-black">{(data.grandTotal || 0).toLocaleString()}</span>
          </div>
          <div className="mt-4 text-[10px] text-slate-400 font-bold uppercase italic">Kayıt Sayısı</div>
        </div>

        <div className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">EN YOĞUN MODÜL</p>
          <div className="flex items-end gap-2 text-indigo-600">
            <span className="text-2xl font-black uppercase italic tracking-tighter">{data.moduleLoad?.[0]?.name || "—"}</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-4 italic font-medium opacity-70">En çok işlem gören alan.</p>
        </div>

        <div className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">TOP TÜKETİCİ</p>
          <div className="flex items-end gap-2 text-amber-600">
            <span className="text-2xl font-black truncate max-w-[120px] uppercase italic tracking-tighter">{data.tenants?.[0]?.name || "—"}</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-4 italic font-medium opacity-70">Kaynak kullanım lideri.</p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-[3rem] border border-gray-100 shadow-sm">
          <h3 className="text-xs font-black text-slate-800 mb-6 flex items-center gap-2 uppercase tracking-[0.2em] italic">
            <Database className="w-5 h-5 text-blue-500" /> Şirket Bazlı Yük Dağılımı (%)
          </h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.tenants || []} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="totalRecords" nameKey="name">
                  {(data.tenants || []).map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={["#4f46e5", "#06b6d4", "#10b981", "#f59e0b", "#ef4444"][index % 5]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" height={36}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-8 rounded-[3rem] border border-gray-100 shadow-sm">
          <h3 className="text-xs font-black text-slate-800 mb-6 flex items-center gap-2 uppercase tracking-[0.2em] italic">
            <Zap className="w-5 h-5 text-amber-500" /> Modül Bazlı Veri Yoğunluğu
          </h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.moduleLoad || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" width={100} fontSize={10} fontWeight="bold" />
                <Tooltip cursor={{fill: 'transparent'}} />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {(data.moduleLoad || []).map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Technical Sidebar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
           <div className="bg-white p-8 rounded-[3rem] border border-gray-100 shadow-sm">
              <h3 className="text-xs font-black text-slate-800 flex items-center gap-2 mb-6 uppercase tracking-[0.2em] italic">
                <ShieldAlert className="w-5 h-5 text-red-500" /> Sistem Sağlığı & Notlar
              </h3>
              <div className="space-y-4">
                 {data.recommendations.map((rec: any, i: number) => (
                   <div key={i} className="flex gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                      <div>
                        <div className="text-xs font-black text-slate-900 uppercase italic">{rec.title}</div>
                        <p className="text-[11px] text-slate-500 italic mt-1">{rec.message}</p>
                      </div>
                   </div>
                 ))}
              </div>
           </div>
        </div>

        <div className="bg-slate-900 text-slate-300 p-8 rounded-[3rem] shadow-2xl self-start border border-slate-800">
          <h3 className="text-xs font-black text-white mb-6 flex items-center gap-2 uppercase tracking-[0.2em] italic">
            <Globe className="w-5 h-5 text-indigo-400" /> Veri Doğrulama Merkezi
          </h3>
          <div className="space-y-6 text-xs leading-relaxed italic font-medium opacity-80">
            <p>
              Trafik verileri için artık hatalı sonuçlar verebilen dış servisler (Yandex vb.) devreden çıkarılmıştır.
            </p>
            <p>
              Yeni sistemimiz doğrudan <span className="text-white font-black underline decoration-emerald-500">İBB UYM (Ulaşım Yönetim Merkezi)</span> resmi API servislerinden canlı veri çekmektedir.
            </p>
            <p>Veriler her 5 dakikada bir senkronize edilerek en yüksek doğruluk payı ile sunulur.</p>
          </div>
          <div className="mt-12 pt-6 border-t border-slate-800">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1 italic">Resmi Veri Kaynağı</p>
            <p className="text-xs font-mono text-emerald-400 font-bold uppercase italic">İBB Ulaştırma API</p>
          </div>
        </div>
      </div>
    </div>
  );
}
