"use client";

import { useState, useEffect } from "react";
import { Users, Building2, ShieldCheck, RefreshCw, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import PremiumLoader from "@/components/PremiumLoader";

interface AdminReportItem {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  isAlsoEmployee: boolean;
  tenant: {
    name: string;
  };
}

export default function CompanyAdminReport() {
  const [data, setData] = useState<AdminReportItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/reports/company-admins");
      const d = await res.json();
      setData(d);
    } catch (e) {
      toast.error("Rapor yüklenemedi");
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchReport();
  }, []);

  const togglePersonnelStatus = async (userId: string, currentStatus: boolean) => {
    try {
      const res = await fetch("/api/admin/reports/company-admins", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, isAlsoEmployee: !currentStatus }),
      });
      if (res.ok) {
        setData(prev => prev.map(item => item.id === userId ? { ...item, isAlsoEmployee: !currentStatus } : item));
        toast.success("Durum güncellendi");
      } else {
        toast.error("Güncelleme başarısız");
      }
    } catch (e) {
      toast.error("Hata oluştu");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2 italic uppercase tracking-tight">
            <ShieldCheck className="w-7 h-7 text-indigo-600" />
            Şirket Yönetici Raporu
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Şirket adminlerinin listesi ve personel durumları.
          </p>
        </div>
        <button onClick={fetchReport} className="p-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors text-slate-500">
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {loading ? (
        <PremiumLoader />
      ) : (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Şirket</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Yönetici Adı</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">E-posta / Kullanıcı Adı</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest italic text-center">Personel Mi?</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest italic text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.map((item) => (
                  <tr key={item.id} className="hover:bg-indigo-50/30 transition-all group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-slate-300" />
                        <span className="font-bold text-slate-800 italic uppercase text-xs">{item.tenant.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-bold text-slate-700 text-xs">{item.firstName} {item.lastName}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs text-slate-500 font-mono">{item.email}</span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button 
                        onClick={() => togglePersonnelStatus(item.id, item.isAlsoEmployee)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase italic transition-all ${
                          item.isAlsoEmployee 
                            ? "bg-emerald-100 text-emerald-700 border border-emerald-200" 
                            : "bg-slate-100 text-slate-400 border border-slate-200"
                        }`}
                      >
                        {item.isAlsoEmployee ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                        {item.isAlsoEmployee ? "EVET" : "HAYIR"}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-right">
                       <span className="text-[10px] text-slate-400 font-bold italic uppercase">Düzenle</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
