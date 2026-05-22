"use client";

import { useState, useEffect } from "react";
import { 
  Building2, ShieldCheck, AlertCircle, 
  BarChart3, Search, ArrowUpRight, 
  Loader2, Filter, Download
} from "lucide-react";
import { clsx } from "clsx";

export default function SuperAdminOnboardingPage() {
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Mocking fetching tenant stats for onboarding
    setTimeout(() => {
      setTenants([
        { id: "1", name: "Tech Corp", compliance: 85, totalEmp: 45, pending: 8, customDocs: 2 },
        { id: "2", name: "Global Logistics", compliance: 42, totalEmp: 120, pending: 65, customDocs: 5 },
        { id: "3", name: "Finans Bank", compliance: 98, totalEmp: 300, pending: 4, customDocs: 12 },
        { id: "4", name: "Retail Master", compliance: 60, totalEmp: 85, pending: 30, customDocs: 1 },
      ]);
      setLoading(false);
    }, 1000);
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-[60vh]">
      <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
    </div>
  );

  return (
    <div className="space-y-10 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight italic uppercase">Süper Admin: Evrak Denetimi</h1>
          <p className="text-xs text-slate-400 font-bold uppercase mt-1 italic">Tüm şirketlerin işe giriş evrak uyumluluk raporları</p>
        </div>
        <button className="flex items-center gap-2 px-6 py-3 bg-white border border-slate-200 rounded-2xl font-black text-xs text-slate-600 hover:bg-slate-50 transition-all uppercase italic">
          <Download className="w-4 h-4" /> TÜM RAPORU İNDİR
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
           <p className="text-[10px] font-black text-slate-400 uppercase italic mb-2">Ortalama Uyum</p>
           <p className="text-4xl font-black italic text-indigo-600">%71.2</p>
           <div className="mt-4 flex items-center gap-2 text-xs font-bold text-emerald-500">
              <ArrowUpRight className="w-4 h-4" /> %5 geçen aya göre
           </div>
        </div>
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
           <p className="text-[10px] font-black text-slate-400 uppercase italic mb-2">Kritik Şirket Sayısı</p>
           <p className="text-4xl font-black italic text-amber-500">3</p>
           <p className="text-[10px] text-slate-400 font-medium mt-2 italic">%50'nin altında uyumu olanlar</p>
        </div>
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
           <p className="text-[10px] font-black text-slate-400 uppercase italic mb-2">Toplam Özel Belge</p>
           <p className="text-4xl font-black italic text-slate-900">42</p>
           <p className="text-[10px] text-slate-400 font-medium mt-2 italic">Şirketlerin kendi tanımladığı belgeler</p>
        </div>
      </div>

      <div className="bg-white rounded-[3.5rem] border border-slate-100 shadow-sm overflow-hidden">
         <div className="p-8 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
            <h3 className="text-sm font-black text-slate-900 uppercase italic tracking-widest">Şirket Bazlı Uyumluluk</h3>
            <div className="flex items-center gap-4">
               <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="text" placeholder="Şirket ara..." className="pl-10 pr-4 py-2 bg-white border border-slate-100 rounded-xl text-xs font-bold" />
               </div>
               <button className="p-2.5 bg-white border border-slate-100 rounded-xl text-slate-400">
                  <Filter className="w-4 h-4" />
               </button>
            </div>
         </div>
         <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
               <thead>
                  <tr className="border-b border-slate-50">
                     <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Şirket Adı</th>
                     <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest italic text-center">Personel</th>
                     <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest italic text-center">Özel Belge</th>
                     <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Uyum Oranı</th>
                     <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest italic text-right">İşlem</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-slate-50">
                  {tenants.map(t => (
                     <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-8 py-6">
                           <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400">
                                 <Building2 className="w-5 h-5" />
                              </div>
                              <span className="text-sm font-black text-slate-900 uppercase italic">{t.name}</span>
                           </div>
                        </td>
                        <td className="px-8 py-6 text-center text-xs font-bold text-slate-600">{t.totalEmp}</td>
                        <td className="px-8 py-6 text-center text-xs font-black text-indigo-600 italic">{t.customDocs}</td>
                        <td className="px-8 py-6">
                           <div className="flex items-center gap-3">
                              <div className="flex-1 h-1.5 bg-slate-100 rounded-full max-w-[100px] overflow-hidden">
                                 <div 
                                    className={clsx(
                                       "h-full transition-all duration-1000",
                                       t.compliance > 80 ? "bg-emerald-500" : t.compliance > 50 ? "bg-indigo-500" : "bg-amber-500"
                                    )}
                                    style={{ width: `${t.compliance}%` }}
                                 />
                              </div>
                              <span className={clsx(
                                 "text-[10px] font-black italic",
                                 t.compliance > 80 ? "text-emerald-600" : t.compliance > 50 ? "text-indigo-600" : "text-amber-500"
                              )}>%{t.compliance}</span>
                           </div>
                        </td>
                        <td className="px-8 py-6 text-right">
                           <button className="px-4 py-2 bg-slate-900 text-white rounded-xl font-black text-[9px] uppercase italic hover:bg-black transition-all">DETAYI GÖR</button>
                        </td>
                     </tr>
                  ))}
               </tbody>
            </table>
         </div>
      </div>
    </div>
  );
}
