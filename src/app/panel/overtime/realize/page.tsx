"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { 
  ChevronLeft, Save, Clock, Calendar, 
  AlertTriangle, CheckCircle2, Loader2, Info,
  CheckSquare
} from "lucide-react";
import { clsx } from "clsx";
import { toast } from "sonner";

export default function OvertimeRealizePage() {
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const preApprovalId = searchParams.get("id");
  
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [preApproval, setPreApproval] = useState<any>(null);
  
  const [formData, setFormData] = useState({
    actualStart: "",
    actualEnd: "",
    notes: "",
  });

  useEffect(() => {
    if (preApprovalId) {
      fetch("/api/overtime/pre-approval")
        .then(r => r.json())
        .then(data => {
          const req = data.requests.find((r: any) => r.id === preApprovalId);
          if (req) {
            setPreApproval(req);
            setFormData({
              actualStart: new Date(req.plannedStart).toISOString().slice(0, 16),
              actualEnd: new Date(req.plannedEnd).toISOString().slice(0, 16),
              notes: "",
            });
          }
          setFetching(false);
        });
    }
  }, [preApprovalId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/overtime/realization", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preApprovalId,
          actualStart: formData.actualStart,
          actualEnd: formData.actualEnd,
          notes: formData.notes,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        toast.success(data.message || "Mesai gerçekleşmesi başarıyla kaydedildi.");
        router.push("/panel/overtime");
      } else {
        toast.error(data.error || "Bir hata oluştu.");
      }
    } catch (error) {
      toast.error("Sunucuya bağlanılamadı.");
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 text-indigo-500 animate-spin" /></div>;
  if (!preApproval) return <div className="text-center py-16"><p>Geçersiz talep.</p></div>;

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">
      <div className="flex items-center gap-3">
        <Link href="/panel/overtime" className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 transition-colors">
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-xl font-black text-slate-900">Mesai Gerçekleşme Girişi</h1>
          <p className="text-xs text-slate-500">Tamamladığınız mesainin fiili saatlerini girin.</p>
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
        <div className="text-[11px] font-medium text-amber-800 leading-relaxed">
          <p className="font-bold mb-1">Ön Onay Özeti:</p>
          <ul className="list-disc ml-4 space-y-0.5">
            <li>Planlanan: {new Date(preApproval.plannedStart).toLocaleTimeString('tr-TR')} - {new Date(preApproval.plannedEnd).toLocaleTimeString('tr-TR')}</li>
            <li>Tahmini Süre: {preApproval.plannedHours} Saat</li>
            <li>Neden: {preApproval.reason}</li>
          </ul>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5 ml-1">
                Fiili Başlangıç
              </label>
              <input 
                type="datetime-local" 
                required
                value={formData.actualStart}
                onChange={e => setFormData(f => ({ ...f, actualStart: e.target.value }))}
                className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5 ml-1">
                Fiili Bitiş
              </label>
              <input 
                type="datetime-local" 
                required
                value={formData.actualEnd}
                onChange={e => setFormData(f => ({ ...f, actualEnd: e.target.value }))}
                className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5 ml-1">
              Notlar (İsteğe bağlı)
            </label>
            <textarea 
              rows={2}
              placeholder="Mesai sırasında yapılan işlerin kısa özeti..."
              value={formData.notes}
              onChange={e => setFormData(f => ({ ...f, notes: e.target.value }))}
              className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
            />
          </div>
        </div>

        <button 
          type="submit" 
          disabled={loading}
          className={clsx(
            "w-full py-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all shadow-xl",
            loading ? "bg-slate-100 text-slate-400" : "bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-100 active:scale-[0.98]"
          )}
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckSquare className="w-5 h-5" />}
          {loading ? "Kaydediliyor..." : "Mesaiyi Tamamla ve Onaya Gönder"}
        </button>
      </form>
    </div>
  );
}
