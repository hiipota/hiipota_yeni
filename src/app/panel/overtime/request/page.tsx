"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  ChevronLeft, Send, Clock, Calendar, MessageSquare, 
  AlertTriangle, CheckCircle2, Loader2, Info
} from "lucide-react";
import { clsx } from "clsx";
import { toast } from "sonner";
import { differenceInMinutes } from "date-fns";

export default function OvertimeRequestPage() {
  const { data: session } = useSession();
  const router = useRouter();
  
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    requestedDate: new Date().toISOString().split('T')[0],
    plannedStart: "18:00",
    plannedEnd: "20:00",
    reason: "",
  });

  const [warnings, setWarnings] = useState<string[]>([]);
  const [anomaly, setAnomaly] = useState<{ isAnomaly: boolean; message: string } | null>(null);

  const calculateHours = () => {
    const start = new Date(`${formData.requestedDate}T${formData.plannedStart}`);
    const end = new Date(`${formData.requestedDate}T${formData.plannedEnd}`);
    let diff = differenceInMinutes(end, start);
    if (diff < 0) diff += 1440; // Gece yarısını geçerse
    return diff / 60;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setWarnings([]);
    setAnomaly(null);

    const plannedHours = calculateHours();
    
    try {
      const res = await fetch("/api/overtime/pre-approval", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: session?.user?.id, // In this system, user ID and employee ID are linked via email, but assuming direct link for demo
          requestedDate: formData.requestedDate,
          plannedStart: `${formData.requestedDate}T${formData.plannedStart}:00`,
          plannedEnd: `${formData.requestedDate}T${formData.plannedEnd}:00`,
          plannedHours,
          reason: formData.reason,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        toast.success(data.message || "Talep başarıyla iletildi.");
        if (data.isAnomaly) {
          toast.warning(data.anomalyMessage, { duration: 5000 });
        }
        router.push("/panel/overtime");
      } else {
        if (data.code === "LIMIT_EXCEEDED" || data.code === "BUDGET_EXCEEDED") {
          setWarnings([data.error]);
          toast.error(data.error);
        } else {
          toast.error(data.error || "Bir hata oluştu.");
        }
      }
    } catch (error) {
      toast.error("Sunucuya bağlanılamadı.");
    } finally {
      setLoading(false);
    }
  };

  const plannedHours = calculateHours();

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">
      {/* Geri Dönüş ve Başlık */}
      <div className="flex items-center gap-3">
        <Link href="/panel/overtime" className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 transition-colors">
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-xl font-black text-slate-900">Yeni Mesai Talebi</h1>
          <p className="text-xs text-slate-500">Mesaiye başlamadan önce onay almanız gerekmektedir.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Ana Form Kartı */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5 ml-1">
                <Calendar className="w-3 h-3" /> Tarih
              </label>
              <input 
                type="date" 
                required
                value={formData.requestedDate}
                onChange={e => setFormData(f => ({ ...f, requestedDate: e.target.value }))}
                className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5 ml-1">
                <Clock className="w-3 h-3" /> Planlanan Süre
              </label>
              <div className="flex items-center gap-2">
                <input 
                  type="time" 
                  required
                  value={formData.plannedStart}
                  onChange={e => setFormData(f => ({ ...f, plannedStart: e.target.value }))}
                  className="flex-1 bg-slate-50 border-none rounded-2xl px-3 py-3 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none text-center"
                />
                <span className="text-slate-300 font-bold">-</span>
                <input 
                  type="time" 
                  required
                  value={formData.plannedEnd}
                  onChange={e => setFormData(f => ({ ...f, plannedEnd: e.target.value }))}
                  className="flex-1 bg-slate-50 border-none rounded-2xl px-3 py-3 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none text-center"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5 ml-1">
              <MessageSquare className="w-3 h-3" /> Mesai Nedeni
            </label>
            <textarea 
              required
              rows={3}
              placeholder="Hangi proje veya acil iş için mesai kalınıyor?"
              value={formData.reason}
              onChange={e => setFormData(f => ({ ...f, reason: e.target.value }))}
              className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
            />
          </div>

          {/* Özet Bilgi Çubuğu */}
          <div className="bg-indigo-50 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-indigo-600 shadow-sm">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-black text-indigo-400 uppercase tracking-tighter">Toplam Süre</p>
                <p className="text-lg font-black text-indigo-700">{plannedHours.toFixed(1)} Saat</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-black text-indigo-400 uppercase tracking-tighter">Tahmini Hakediş</p>
              <p className="text-lg font-black text-emerald-600">{(plannedHours * 1.5).toFixed(1)}s <span className="text-xs font-bold text-emerald-500 opacity-60">İzin</span></p>
            </div>
          </div>
        </div>

        {/* Uyarılar ve Bilgilendirmeler */}
        {warnings.length > 0 && (
          <div className="bg-red-50 border border-red-100 rounded-2xl p-4 space-y-2">
            {warnings.map((w, i) => (
              <div key={i} className="flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                <p className="text-xs font-bold text-red-700 leading-relaxed">{w}</p>
              </div>
            ))}
          </div>
        )}

        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 flex items-start gap-3">
          <Info className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
          <p className="text-[11px] font-medium text-blue-700 leading-relaxed">
            <span className="font-bold">Önemli:</span> Mesai talebiniz yöneticinize iletilecek ve onaylandığında size bildirim gönderilecektir. Onay almadan mesaiye başlamamanız önerilir.
          </p>
        </div>

        {/* Gönder Butonu */}
        <button 
          type="submit" 
          disabled={loading}
          className={clsx(
            "w-full py-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all shadow-xl",
            loading ? "bg-slate-100 text-slate-400" : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-100 active:scale-[0.98]"
          )}
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          {loading ? "Talep İşleniyor..." : "Ön Onay Talebini Gönder"}
        </button>
      </form>
    </div>
  );
}
