"use client";

import { useState, useEffect } from "react";
import { 
  CreditCard, ShieldCheck, Zap, 
  Users, Calendar, ArrowUpRight, 
  CheckCircle2, AlertCircle, Loader2,
  FileText, Download, TrendingUp, Crown,
  Package, Database
} from "lucide-react";
import { clsx } from "clsx";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";

const PLANS = [
  {
    name: "Starter",
    price: "₺1.200",
    description: "Küçük ekipler için temel İK araçları.",
    features: ["50 Personel Limiti", "Temel İzin Yönetimi", "E-posta Bildirimleri"],
    current: false
  },
  {
    name: "Professional",
    price: "₺3.500",
    description: "Büyüyen şirketler için akıllı otomasyon.",
    features: ["250 Personel Limiti", "ATS ve İşe Alım", "AI Hiipota Asistan", "Gelişmiş Raporlama"],
    current: true
  },
  {
    name: "Enterprise",
    price: "Özel",
    description: "Büyük organizasyonlar için tam özelleştirme.",
    features: ["Sınırsız Personel", "360 Performans", "API Erişimi", "7/24 Destek"],
    current: false
  }
];

export default function BillingPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showUpgrade, setShowUpgrade] = useState(false);

  useEffect(() => {
    fetchUsage();
  }, []);

  const fetchUsage = async () => {
    try {
      const res = await fetch("/api/billing/usage");
      const json = await res.json();
      setData(json);
    } catch (err) {} finally {
      setLoading(false);
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
      <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
      <p className="text-slate-400 font-black uppercase tracking-widest text-[10px]">Veriler Hazırlanıyor...</p>
    </div>
  );

  return (
    <div className="space-y-4 pb-20">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="ABONELİK VE ÖDEME"
          subtitle="Plan detayları, limitler ve faturalandırma süreçlerini buradan yönetin."
          icon={<Package className="w-6 h-6 text-indigo-500" />}
          rightContent={
            <div className="flex items-center gap-3">
              <div className="text-right mr-4">
                <p className="text-[10px] font-black text-white/50 uppercase italic leading-none">KALAN GÜN</p>
                <p className="text-lg font-black text-white italic">142 GÜN</p>
              </div>
              <button 
                onClick={() => setShowUpgrade(true)}
                className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-black text-[10px] uppercase italic shadow-lg shadow-indigo-600/20 transition-all group"
              >
                <Crown className="w-4 h-4 group-hover:scale-110 transition-transform" />
                <span>PLANLARI GÖR</span>
              </button>
            </div>
          }
        />
      </div>

      <div id="module-stats" className="-mt-4">
        <DashboardStats 
          isSuperAdmin={true}
          stats={[
            {
              id: 'active_staff',
              title: 'Aktif Personel',
              value: data?.usage?.employees?.current || 0,
              subtitle: `Limit: ${data?.usage?.employees?.max || 250}`,
              icon: <Users className="w-5 h-5" />,
              colorClass: 'bg-indigo-600',
              detailType: 'performance',
              perfValue: data?.usage?.employees?.percent || 0
            },
            {
              id: 'storage_usage',
              title: 'Depolama',
              value: '4.2 GB',
              subtitle: 'Limit: 10 GB',
              icon: <Database className="w-5 h-5" />,
              colorClass: 'bg-blue-600',
              detailType: 'performance',
              perfValue: 42
            },
            {
              id: 'current_plan',
              title: 'Mevcut Plan',
              value: 'Professional',
              subtitle: '₺3.500 / Ay',
              icon: <Package className="w-5 h-5" />,
              colorClass: 'bg-slate-900',
              detailType: 'table'
            },
            {
              id: 'billing_health',
              title: 'Ödeme Durumu',
              value: 'Aktif',
              subtitle: 'Bir Sonraki: 01.05',
              icon: <CheckCircle2 className="w-5 h-5" />,
              colorClass: 'bg-emerald-600',
              detailType: 'table'
            }
          ]}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Usage Overview */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-[3rem] p-10 border border-slate-100 shadow-sm relative overflow-hidden group">
            <div className="flex items-center justify-between mb-10">
              <div className="flex items-center gap-3">
                 <div className="w-10 h-10 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                    <TrendingUp className="w-5 h-5" />
                 </div>
                 <div>
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest italic">Kaynak Kullanımı</h3>
                    <p className="text-lg font-black text-slate-900 uppercase italic">Anlık Tüketim Raporu</p>
                 </div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              <div className="space-y-6">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-4xl font-black text-slate-900 tracking-tighter">{data?.usage?.employees?.current}</p>
                    <p className="text-[10px] font-black text-slate-400 uppercase italic mt-1">AKTİF PERSONEL</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-black text-indigo-600 uppercase">%{data?.usage?.employees?.percent}</p>
                    <p className="text-[9px] font-bold text-slate-400">LIMIT: {data?.usage?.employees?.max}</p>
                  </div>
                </div>
                <div className="h-4 bg-slate-50 rounded-full overflow-hidden border border-slate-100 p-1">
                  <div 
                    className="h-full bg-gradient-to-r from-indigo-600 to-blue-500 rounded-full transition-all duration-1000 shadow-[0_0_15px_rgba(79,70,229,0.3)]"
                    style={{ width: `${data?.usage?.employees?.percent}%` }}
                  />
                </div>
              </div>

              <div className="space-y-6">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-4xl font-black text-slate-900 tracking-tighter">4.2 GB</p>
                    <p className="text-[10px] font-black text-slate-400 uppercase italic mt-1">DOSYA DEPOLAMA</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-black text-emerald-600 uppercase">%42</p>
                    <p className="text-[9px] font-bold text-slate-400">LIMIT: 10 GB</p>
                  </div>
                </div>
                <div className="h-4 bg-slate-50 rounded-full overflow-hidden border border-slate-100 p-1">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-1000 shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                    style={{ width: "42%" }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Invoice History */}
          <div className="bg-white rounded-[3rem] p-10 border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between mb-8">
               <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest italic">FATURA GEÇMİŞİ</h3>
               <button className="text-[10px] font-black text-indigo-600 uppercase tracking-widest hover:underline italic">Tümünü İndir (ZIP)</button>
            </div>
            <div className="space-y-4">
              {[
                { date: "01.04.2026", amount: "₺3.500", status: "Ödendi", id: "INV-2026-004" },
                { date: "01.03.2026", amount: "₺3.500", status: "Ödendi", id: "INV-2026-003" },
                { date: "01.02.2026", amount: "₺3.500", status: "Ödendi", id: "INV-2026-002" },
              ].map((inv, i) => (
                <div key={i} className="flex items-center justify-between p-5 bg-slate-50/50 rounded-[2rem] border border-slate-50 group hover:border-indigo-100 hover:bg-white transition-all shadow-sm hover:shadow-md">
                  <div className="flex items-center gap-6">
                    <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-slate-400 group-hover:text-indigo-600 transition-colors shadow-sm border border-slate-100">
                      <FileText className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-slate-900 uppercase italic tracking-tight">{inv.id}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">{inv.date}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-10">
                    <p className="text-sm font-black text-slate-900 italic">{inv.amount}</p>
                    <span className="px-4 py-1.5 bg-emerald-100 text-emerald-700 text-[10px] font-black uppercase rounded-xl">
                      {inv.status}
                    </span>
                    <button className="p-3 bg-white hover:bg-indigo-600 hover:text-white rounded-xl text-slate-300 transition-all shadow-sm border border-slate-100">
                      <Download className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Plan Cards Side */}
        <div className="space-y-6">
          <div className="bg-slate-900 rounded-[3rem] p-10 text-white relative overflow-hidden shadow-2xl group">
            <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-600/20 blur-[80px] -mr-24 -mt-24 group-hover:bg-indigo-600/30 transition-all duration-1000" />
            <div className="relative">
              <h3 className="text-[10px] font-black uppercase italic tracking-widest text-indigo-400 mb-4">MEVCUT PLANINIZ</h3>
              <p className="text-4xl font-black italic uppercase tracking-tighter mb-8 leading-none">Professional</p>
              <div className="space-y-4 mb-10">
                {PLANS[1].features.map((f, i) => (
                  <div key={i} className="flex items-center gap-3 text-[11px] font-bold text-slate-300 uppercase italic">
                    <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" /> {f}
                  </div>
                ))}
              </div>
              <button className="w-full py-5 bg-white/10 hover:bg-white text-white hover:text-indigo-900 backdrop-blur-md rounded-2xl font-black text-xs uppercase italic transition-all border border-white/10 shadow-xl">
                PAKET DETAYLARI
              </button>
            </div>
          </div>

          <div className="bg-gradient-to-br from-indigo-600 to-blue-700 rounded-[3rem] p-10 text-white shadow-2xl shadow-indigo-200/50 relative overflow-hidden group">
             <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-16 -mt-16 group-hover:scale-125 transition-transform" />
             <h3 className="text-[10px] font-black uppercase italic tracking-widest text-white/60 mb-6">ÖDEME YÖNTEMİ</h3>
             <div className="flex items-center gap-6 p-5 bg-white/10 rounded-[2rem] border border-white/10 backdrop-blur-md">
                <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center">
                  <CreditCard className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-black uppercase italic tracking-wider">**** **** **** 4242</p>
                  <p className="text-[10px] font-bold text-white/60 uppercase mt-0.5">Son Kullanma: 12/28</p>
                </div>
             </div>
             <button className="w-full mt-8 py-3 text-[11px] font-black uppercase italic hover:underline decoration-2 underline-offset-4">KARTI GÜNCELLE</button>
          </div>
        </div>
      </div>

      {/* Pricing Comparison Table (Mini) */}
      <div className="bg-white rounded-[3.5rem] p-16 border border-slate-100 shadow-sm mt-10">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-black text-slate-900 uppercase italic tracking-tighter leading-none">İhtiyacınıza Uygun Planı Seçin</h2>
          <p className="text-xs font-bold text-slate-400 uppercase mt-4 italic tracking-widest">Daha fazla güç ve esneklik için paketlerimizi karşılaştırın</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {PLANS.map((plan, i) => (
            <div key={i} className={clsx(
              "p-10 rounded-[3rem] border-2 transition-all duration-500 flex flex-col h-full group",
              plan.current 
                ? "border-indigo-600 bg-indigo-50/20 shadow-2xl shadow-indigo-100 -translate-y-4" 
                : "border-slate-50 bg-slate-50/30 hover:border-slate-200 hover:-translate-y-2"
            )}>
              <div className="flex justify-between items-start mb-8">
                <h4 className="text-lg font-black uppercase italic text-slate-900 tracking-tighter">{plan.name}</h4>
                {plan.current && <span className="text-[10px] font-black bg-indigo-600 text-white px-4 py-1.5 rounded-full uppercase tracking-widest italic shadow-lg shadow-indigo-200">AKTİF</span>}
              </div>
              <div className="mb-8">
                <span className="text-5xl font-black text-slate-900 tracking-tighter italic">{plan.price}</span>
                <span className="text-[11px] text-slate-400 font-bold uppercase italic ml-2">/ AY</span>
              </div>
              <p className="text-sm text-slate-500 font-medium leading-relaxed mb-10">{plan.description}</p>
              <div className="space-y-5 mb-12 flex-1">
                {plan.features.map((f, j) => (
                  <div key={j} className="flex items-center gap-4">
                    <div className="w-6 h-6 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    </div>
                    <span className="text-[12px] font-black text-slate-700 uppercase italic">{f}</span>
                  </div>
                ))}
              </div>
              <button className={clsx(
                "w-full py-5 rounded-[1.5rem] font-black text-xs uppercase italic transition-all shadow-xl active:scale-95",
                plan.current ? "bg-slate-100 text-slate-400 cursor-default" : "bg-slate-900 text-white hover:bg-black shadow-slate-200"
              )}>
                {plan.current ? "MEVCUT PAKETİNİZ" : "PAKETE GEÇ"}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Upgrade Modal Simulation */}
      {showUpgrade && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xl z-[200] flex items-center justify-center p-6">
          <div className="bg-white w-full max-w-xl rounded-[4rem] p-16 text-center animate-in zoom-in-95 fade-in duration-500 shadow-2xl relative overflow-hidden">
             <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-600 via-purple-500 to-pink-500" />
             <div className="w-24 h-24 bg-indigo-50 text-indigo-600 rounded-[2rem] flex items-center justify-center mx-auto mb-10 shadow-2xl shadow-indigo-100 rotate-6 hover:rotate-0 transition-transform duration-500">
               <Crown className="w-12 h-12" />
             </div>
             <h2 className="text-3xl font-black text-slate-900 uppercase italic tracking-tighter mb-6 leading-none">Enterprise Gücüne Geçin</h2>
             <p className="text-sm text-slate-500 font-medium leading-relaxed mb-10">
               Sınırsız personel, 360 performans değerlendirmeleri ve size özel müşteri temsilcisi ile İK süreçlerinizi en üst seviyeye taşıyın.
             </p>
             <div className="flex flex-col gap-4">
               <button onClick={() => setShowUpgrade(false)} className="w-full py-5 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase italic shadow-2xl shadow-indigo-600/30 active:scale-95 transition-all">
                 HEMEN BAŞVURUN
               </button>
               <button onClick={() => setShowUpgrade(false)} className="w-full py-5 text-slate-400 font-black text-[11px] uppercase italic hover:text-slate-900 transition-colors">
                 DAHA SONRA
               </button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
}
