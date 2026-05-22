"use client";

import { useState, useEffect } from "react";
import { 
  Car, Fuel, Gauge, Save, Loader2, 
  CheckCircle2, AlertTriangle, ArrowLeft, 
  Calendar, CreditCard, MapPin
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import { clsx } from "clsx";

export default function DriverPortalPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [vehicle, setVehicle] = useState<any>(null);
  const [form, setForm] = useState({
    plate: "",
    kmReading: "",
    fuelAmount: "",
    fuelPrice: "",
    totalCost: "",
    notes: "",
    date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    fetch("/api/driver/submit")
      .then(r => r.json())
      .then(data => {
        if (data.vehicle) {
          setVehicle(data.vehicle);
          setForm(prev => ({ ...prev, plate: data.vehicle.vehicleDetail.plate }));
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/driver/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      if (res.ok) {
        toast.success("Veriler başarıyla kaydedildi");
        setForm({ ...form, kmReading: "", fuelAmount: "", fuelPrice: "", totalCost: "", notes: "" });
      } else {
        const error = await res.json();
        toast.error(error.error || "Bir hata oluştu");
      }
    } catch (err) {
      toast.error("Sistem hatası");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 gap-4">
      <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
      <p className="text-[10px] font-black uppercase italic tracking-widest text-slate-400">Sürücü Portalı Hazırlanıyor...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-10">
      {/* Mobile Header */}
      <div className="bg-white px-6 py-8 border-b border-slate-100 sticky top-0 z-10 shadow-sm">
         <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
               <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
                  <Car className="w-6 h-6" />
               </div>
               <div>
                  <h1 className="text-xl font-black text-slate-900 tracking-tighter italic uppercase">Sürücü Portalı</h1>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Hızlı Veri Giriş Ekranı</p>
               </div>
            </div>
            <button onClick={() => router.back()} className="p-3 bg-slate-100 rounded-xl text-slate-400">
               <ArrowLeft className="w-5 h-5" />
            </button>
         </div>
      </div>

      <div className="p-6 max-w-md mx-auto space-y-6">
         {/* Vehicle Info Card */}
         <div className="bg-indigo-600 p-8 rounded-[2.5rem] text-white shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
            <p className="text-[10px] font-black uppercase italic text-indigo-200 tracking-widest mb-4">Aktif Zimmetli Araç</p>
            <h2 className="text-3xl font-black italic tracking-tighter uppercase mb-1">
               {vehicle?.vehicleDetail?.plate || "PLAKA GİRİNİZ"}
            </h2>
            <p className="text-xs font-bold opacity-80 uppercase italic">{vehicle?.brand} {vehicle?.model || "Bilinmiyor"}</p>
         </div>

         <form onSubmit={handleSubmit} className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl space-y-6">
               <h3 className="text-xs font-black uppercase italic tracking-widest text-slate-900 flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-indigo-600" /> Operasyonel Veriler
               </h3>

               {!vehicle && (
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic ml-1">Araç Plakası</label>
                    <input 
                       type="text" 
                       value={form.plate} 
                       onChange={(e) => setForm({...form, plate: e.target.value.toUpperCase()})}
                       placeholder="34 ABC 123"
                       className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-black italic focus:ring-4 focus:ring-indigo-500/10 outline-none uppercase"
                       required
                    />
                  </div>
               )}

               <div className="grid grid-cols-1 gap-6">
                  <div className="space-y-2">
                     <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic ml-1">Mevcut Kilometre (KM)</label>
                     <div className="relative">
                        <Gauge className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-600" />
                        <input 
                           type="number" 
                           value={form.kmReading} 
                           onChange={(e) => setForm({...form, kmReading: e.target.value})}
                           placeholder="Örn: 125400"
                           className="w-full bg-slate-50 border-none rounded-2xl pl-14 pr-6 py-4 text-sm font-black italic focus:ring-4 focus:ring-indigo-500/10 outline-none"
                           required
                        />
                     </div>
                  </div>

                  <div className="space-y-2">
                     <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic ml-1">Tarih</label>
                     <div className="relative">
                        <Calendar className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-600" />
                        <input 
                           type="date" 
                           value={form.date} 
                           onChange={(e) => setForm({...form, date: e.target.value})}
                           className="w-full bg-slate-50 border-none rounded-2xl pl-14 pr-6 py-4 text-sm font-black italic focus:ring-4 focus:ring-indigo-500/10 outline-none"
                           required
                        />
                     </div>
                  </div>
               </div>
            </div>

            <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl space-y-6">
               <h3 className="text-xs font-black uppercase italic tracking-widest text-slate-900 flex items-center gap-2">
                  <Fuel className="w-4 h-4 text-emerald-600" /> Yakıt Bilgileri (Opsiyonel)
               </h3>

               <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                     <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic ml-1">Litre</label>
                     <input 
                        type="number" 
                        step="0.01"
                        value={form.fuelAmount} 
                        onChange={(e) => setForm({...form, fuelAmount: e.target.value})}
                        placeholder="0.00"
                        className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-black italic focus:ring-4 focus:ring-indigo-500/10 outline-none"
                     />
                  </div>
                  <div className="space-y-2">
                     <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic ml-1">Toplam (₺)</label>
                     <input 
                        type="number" 
                        step="0.01"
                        value={form.totalCost} 
                        onChange={(e) => setForm({...form, totalCost: e.target.value})}
                        placeholder="0.00"
                        className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-black italic focus:ring-4 focus:ring-indigo-500/10 outline-none"
                     />
                  </div>
               </div>

               <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic ml-1">Notlar / Lokasyon</label>
                  <textarea 
                     rows={3}
                     value={form.notes} 
                     onChange={(e) => setForm({...form, notes: e.target.value})}
                     placeholder="Ek bilgi giriniz..."
                     className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-bold italic focus:ring-4 focus:ring-indigo-500/10 outline-none resize-none"
                  />
               </div>
            </div>

            <button 
               type="submit" 
               disabled={submitting}
               className="w-full py-6 bg-indigo-600 text-white rounded-[2rem] font-black uppercase italic shadow-xl shadow-indigo-100 flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-50"
            >
               {submitting ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />}
               VERİLERİ KAYDET
            </button>
         </form>

         <div className="p-8 bg-amber-50 border border-amber-100 rounded-[2rem] flex items-start gap-4">
            <AlertTriangle className="w-5 h-5 text-amber-600 mt-1" />
            <div>
               <p className="text-[10px] font-black text-amber-900 uppercase italic">Dikkat</p>
               <p className="text-[10px] font-bold text-amber-800 uppercase italic opacity-80 mt-1">
                  Girilen kilometre bilgisi, sistemdeki mevcut kilometreden küçük olamaz. Lütfen ruhsattaki güncel veriyi giriniz.
               </p>
            </div>
         </div>
      </div>
    </div>
  );
}
