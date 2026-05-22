"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { 
  CheckCircle2, XCircle, Clock, Calendar, 
  User, MessageSquare, ChevronLeft, Loader2,
  AlertTriangle, ArrowRight, ShieldAlert,
  Search, Filter
} from "lucide-react";
import { clsx } from "clsx";
import { toast } from "sonner";

export default function OvertimeApprovalsPage() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState([]);
  const [tab, setTab] = useState("pre"); // pre, post

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/overtime/pre-approval?status=PENDING");
      const data = await res.json();
      if (data.requests) setRequests(data.requests);
    } catch (error) {
      toast.error("Veriler alınırken bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [tab]);

  const handleApprove = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/overtime/pre-approval/${id}/approve`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        toast.success(status === "APPROVED" ? "Talep onaylandı." : "Talep reddedildi.");
        setRequests(prev => prev.filter((r: any) => r.id !== id));
      } else {
        const data = await res.json();
        toast.error(data.error || "İşlem başarısız.");
      }
    } catch (error) {
      toast.error("Bağlantı hatası.");
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Başlık */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/panel/overtime" className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
              <ShieldAlert className="w-6 h-6 text-indigo-600" />
              Onay Bekleyen İşlemler
            </h1>
            <p className="text-slate-500 text-sm">Mesai taleplerini ve gerçekleşme onaylarını yönetin.</p>
          </div>
        </div>
      </div>

      {/* Tab Navigasyonu */}
      <div className="flex items-center p-1 bg-slate-100 rounded-2xl w-fit">
        <button 
          onClick={() => setTab("pre")}
          className={clsx(
            "px-6 py-2.5 rounded-xl text-xs font-black transition-all",
            tab === "pre" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
          )}
        >
          Ön Onay Talepleri
        </button>
        <button 
          onClick={() => setTab("post")}
          className={clsx(
            "px-6 py-2.5 rounded-xl text-xs font-black transition-all",
            tab === "post" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
          )}
        >
          Gerçekleşme Onayları
        </button>
      </div>

      {/* Filtreler */}
      <div className="flex items-center gap-4 bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Personel veya departman ara..." 
            className="w-full bg-slate-50 border-none rounded-xl pl-11 pr-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <button className="flex items-center gap-2 px-4 py-2.5 bg-slate-50 rounded-xl text-slate-500 text-xs font-bold hover:bg-slate-100 transition-colors">
          <Filter className="w-4 h-4" /> Filtrele
        </button>
      </div>

      {/* Talep Listesi */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 text-indigo-500 animate-spin" /></div>
        ) : requests.length > 0 ? (
          requests.map((req: any) => (
            <div key={req.id} className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 hover:border-indigo-100 transition-all group relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4">
                <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{new Date(req.createdAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              
              <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                {/* Personel Bilgisi */}
                <div className="flex items-center gap-4 lg:w-1/4">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                    <User className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-black text-slate-900 truncate">{req.employee.firstName} {req.employee.lastName}</p>
                    <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-tight">{req.employee.department}</p>
                  </div>
                </div>

                {/* Mesai Detayları */}
                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center gap-4 bg-slate-50 rounded-2xl p-3">
                    <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center text-indigo-600 shadow-sm">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase">Tarih & Saat</p>
                      <p className="text-xs font-bold text-slate-700">
                        {new Date(req.requestedDate).toLocaleDateString('tr-TR')} 
                        <span className="mx-1 opacity-20">|</span> 
                        {new Date(req.plannedStart).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })} - {new Date(req.plannedEnd).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 bg-slate-50 rounded-2xl p-3">
                    <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center text-amber-600 shadow-sm">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase">Toplam Süre</p>
                      <p className="text-xs font-black text-slate-900">{req.plannedHours} Saat Mesai</p>
                    </div>
                  </div>
                </div>

                {/* Aksiyonlar */}
                <div className="flex items-center gap-3 lg:w-1/5 justify-end">
                  <button 
                    onClick={() => handleApprove(req.id, "REJECTED")}
                    className="p-3 bg-red-50 text-red-600 rounded-2xl hover:bg-red-100 transition-colors"
                  >
                    <XCircle className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={() => handleApprove(req.id, "APPROVED")}
                    className="flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-2xl font-black text-sm hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-50"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    Onayla
                  </button>
                </div>
              </div>

              {/* Neden Notu */}
              <div className="mt-4 pt-4 border-t border-slate-50 flex items-start gap-2">
                <MessageSquare className="w-4 h-4 text-slate-300 mt-0.5 shrink-0" />
                <p className="text-xs text-slate-500 font-medium italic">"{req.reason || "Neden belirtilmemiş."}"</p>
              </div>

              {/* Akıllı Uyarı (Eğer varsa) */}
              {req.plannedHours > 5 && (
                <div className="mt-3 flex items-center gap-2 text-[10px] font-black text-amber-600 bg-amber-50 px-3 py-1.5 rounded-xl w-fit">
                  <AlertTriangle className="w-3.5 h-3.5" /> YOĞUN MESAİ UYARISI
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="bg-white rounded-3xl border border-dashed border-slate-200 py-16 text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-100 mx-auto mb-4" />
            <p className="text-slate-500 font-bold">Harika! Onay bekleyen herhangi bir işlem bulunmuyor.</p>
            <p className="text-slate-400 text-xs mt-1">Tüm talepler sonuçlandırılmış.</p>
          </div>
        )}
      </div>
    </div>
  );
}
