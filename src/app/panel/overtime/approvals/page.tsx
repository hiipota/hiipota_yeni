"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  CalendarClock, 
  AlertTriangle,
  ChevronLeft,
  Loader2,
  CircleCheck
} from "lucide-react";
import { toast } from "sonner";

export default function OvertimeApprovalsPage() {
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<any[]>([]);
  const [processingId, setProcessingId] = useState<string | null>(null);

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
  }, []);

  const handleApprove = async (id: string, status: string) => {
    setProcessingId(id);
    try {
      const res = await fetch(`/api/overtime/pre-approval/${id}/approve`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        toast.success(status === "APPROVED" ? "Talep onaylandı." : "Talep reddedildi.");
        setRequests(prev => prev.filter(r => r.id !== id));
      } else {
        const data = await res.json();
        toast.error(data.error || "İşlem başarısız.");
      }
    } catch (error) {
      toast.error("Bağlantı hatası.");
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Başlık */}
      <div className="flex items-center gap-3 mb-8">
        <Link href="/panel/overtime" className="p-2 rounded-xl border border-slate-150 hover:bg-slate-50 text-slate-500 transition-colors dark:border-white/10 dark:hover:bg-slate-800 dark:text-slate-400">
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Fazla mesai onayları
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Onayınızı bekleyen fazla mesai talepleri
          </p>
        </div>
      </div>

      {/* Talep Listesi */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="w-6 h-6 text-slate-300 animate-spin" />
          </div>
        ) : requests.length > 0 ? (
          requests.map((req) => (
            <div key={req.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-150 dark:border-white/10 p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row gap-5">
                {/* Sol Taraf: Avatar ve İsim */}
                <div className="flex items-center gap-3 sm:w-1/3 shrink-0">
                  <div className="h-10 w-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center text-sm font-medium dark:bg-indigo-500/15 dark:text-indigo-300 shrink-0">
                    {req.employee?.firstName?.[0] || ""}{req.employee?.lastName?.[0] || ""}
                  </div>
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">
                      {req.employee?.firstName} {req.employee?.lastName}
                    </div>
                    <div className="text-sm text-slate-500 dark:text-slate-400">
                      {req.employee?.department || "Departman Yok"}
                    </div>
                  </div>
                </div>

                {/* Sağ Taraf: Detaylar ve Butonlar */}
                <div className="flex-1 flex flex-col gap-4">
                  {/* Rozet Grubu */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium bg-slate-50 text-slate-700 border border-slate-150 dark:bg-slate-800 dark:text-slate-300 dark:border-white/10">
                      <CalendarClock className="w-3.5 h-3.5" />
                      {new Date(req.requestedDate).toLocaleDateString('tr-TR')}
                    </div>
                    <div className="flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                      <Clock className="w-3.5 h-3.5" />
                      {req.plannedHours} saat
                    </div>
                    {req.plannedHours > 5 && (
                      <div className="flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Uzun mesai
                      </div>
                    )}
                  </div>

                  {/* Gerekçe */}
                  {req.reason && (
                    <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-sm text-slate-600 dark:text-slate-400">
                      {req.reason}
                    </div>
                  )}

                  {/* Aksiyon Butonları */}
                  <div className="flex items-center justify-end gap-3 mt-auto">
                    <button 
                      onClick={() => handleApprove(req.id, "REJECTED")}
                      disabled={processingId === req.id}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500/20 transition-colors disabled:opacity-50"
                    >
                      {processingId === req.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
                      Reddet
                    </button>
                    <button 
                      onClick={() => handleApprove(req.id, "APPROVED")}
                      disabled={processingId === req.id}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium bg-green-50 text-green-700 hover:bg-green-100 dark:bg-green-500/10 dark:text-green-400 dark:hover:bg-green-500/20 transition-colors disabled:opacity-50"
                    >
                      {processingId === req.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                      Onayla
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <CircleCheck className="w-12 h-12 text-slate-200 dark:text-slate-700 mb-4" />
            <p className="text-sm text-slate-400 dark:text-slate-500">Onay bekleyen talep yok</p>
          </div>
        )}
      </div>
    </div>
  );
}
