"use client";

import { useState, useEffect } from "react";
import { 
  Users, UserPlus, ShieldCheck, 
  ArrowLeft, Check, Camera, 
  Scan, Info, Clock, Building2,
  ChevronRight, ArrowRight, Smartphone,
  Loader2
} from "lucide-react";
import { clsx } from "clsx";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";

export default function VisitorKioskPage() {
  const router = useRouter();
  const [step, setStep] = useState<"WELCOME" | "KVKK" | "FORM" | "APPOINTMENT" | "SUCCESS">("WELCOME");
  const [config, setConfig] = useState<any>(null);
  const [formData, setFormData] = useState<any>({
    fullName: "",
    company: "",
    purpose: "",
    phone: "",
    kvkkConsent: false,
    appointmentId: null as string | null,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSearchingHistory, setIsSearchingHistory] = useState(false);
  const [appointmentPhone, setAppointmentPhone] = useState("");
  const [appointmentResults, setAppointmentResults] = useState<any[]>([]);
  const [appointmentLoading, setAppointmentLoading] = useState(false);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const res = await fetch("/api/visitors/config");
      const data = await res.json();
      setConfig(data);
    } catch (err) {}
  };

  const lookupHistory = async (val: string) => {
    if (val.length < 10) return;
    setIsSearchingHistory(true);
    try {
      const res = await fetch(`/api/visitors/history?phone=${val}`);
      if (res.ok) {
        const history = await res.json();
        if (history) {
          setFormData((prev: any) => ({
            ...prev,
            fullName: history.fullName || prev.fullName,
            company: history.company || prev.company,
            purpose: history.purpose || prev.purpose,
          }));
          toast.success("Hoş geldiniz, bilgileriniz yüklendi!");
        }
      }
    } catch (err) {} finally {
      setIsSearchingHistory(false);
    }
  };

  const lookupAppointments = async () => {
    const digits = appointmentPhone.replace(/\D/g, "");
    if (digits.length < 10) {
      toast.error("Geçerli bir telefon numarası girin.");
      return;
    }
    setAppointmentLoading(true);
    try {
      const res = await fetch(
        `/api/visitors/appointments?kiosk=true&phone=${encodeURIComponent(digits)}`
      );
      if (res.ok) {
        const data = await res.json();
        setAppointmentResults(data.appointments || []);
        if (!(data.appointments || []).length) {
          toast.error("Bugün için bu numarayla randevu bulunamadı.");
        }
      }
    } catch {
      toast.error("Randevu sorgulanamadı.");
    } finally {
      setAppointmentLoading(false);
    }
  };

  const selectAppointment = (apt: any) => {
    setFormData({
      fullName: apt.fullName || "",
      company: apt.company || "",
      purpose: apt.purpose || "Randevu",
      phone: apt.phone || appointmentPhone,
      kvkkConsent: false,
      appointmentId: apt.id,
    });
    setStep("KVKK");
    toast.success("Randevu bulundu — KVKK adımına geçin.");
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/visitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, source: "KIOSK" })
      });
      if (res.ok) {
        setStep("SUCCESS");
        setTimeout(() => {
          setStep("WELCOME");
          setFormData({
            fullName: "",
            company: "",
            purpose: "",
            phone: "",
            kvkkConsent: false,
            appointmentId: null,
          });
          setAppointmentPhone("");
          setAppointmentResults([]);
        }, 10000);
      } else {
        toast.error("Kayıt sırasında bir hata oluştu.");
      }
    } catch (err) {
      toast.error("Bağlantı hatası.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900 flex flex-col font-sans select-none overflow-hidden">
      
      {/* Background Elements */}
      <div className="absolute top-0 right-0 w-[50vw] h-[50vw] bg-indigo-600/10 rounded-full -mr-[25vw] -mt-[25vw] blur-[100px]" />
      <div className="absolute bottom-0 left-0 w-[40vw] h-[40vw] bg-emerald-600/10 rounded-full -ml-[20vw] -mb-[20vw] blur-[100px]" />

      {/* Header */}
      <div className="relative z-10 p-12 flex justify-between items-center">
        <div className="flex items-center gap-6">
           <div className="w-16 h-16 bg-white/10 backdrop-blur-xl rounded-2xl flex items-center justify-center border border-white/20">
              <Building2 className="w-8 h-8 text-white" />
           </div>
           <div>
              <h1 className="text-2xl font-black text-white tracking-tighter uppercase italic">HOŞ GELDİNİZ</h1>
              <p className="text-white/40 text-xs font-bold tracking-widest uppercase">Ziyaretçi Kayıt Sistemi</p>
           </div>
        </div>
        <div className="flex items-center gap-4 bg-white/5 backdrop-blur-md px-6 py-3 rounded-2xl border border-white/10">
           <Clock className="w-4 h-4 text-white/50" />
           <span className="text-white font-black italic">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      </div>

      {/* Content Area */}
      <div className="relative z-10 flex-1 flex items-center justify-center p-12">
        
        {step === "WELCOME" && (
          <div className="text-center space-y-12 animate-in zoom-in-95 duration-700">
             <div className="space-y-4">
                <h2 className="text-7xl font-black text-white tracking-tighter leading-none italic uppercase">LÜTFEN GİRİŞ TİPİNİ <br/><span className="text-indigo-500">SEÇİNİZ</span></h2>
                <p className="text-white/50 text-xl font-bold italic">İşlemlerinize devam etmek için aşağıdaki butonlardan birini kullanın.</p>
             </div>
             <div className="flex gap-8 justify-center">
                <KioskButton 
                   onClick={() => setStep("KVKK")}
                   icon={UserPlus} 
                   label="YENİ KAYIT" 
                   sublabel="İlk defa geliyorum"
                   color="indigo"
                />
                <KioskButton 
                   onClick={() => setStep("APPOINTMENT")}
                   icon={Scan} 
                   label="RANDEVUM VAR" 
                   sublabel="Telefon ile randevu bul"
                   color="emerald"
                />
             </div>
             <button onClick={() => router.push("/panel/visitors")} className="mt-12 text-white/20 hover:text-white transition-all flex items-center gap-2 mx-auto font-black italic text-xs uppercase tracking-widest">
                <ArrowLeft className="w-4 h-4" /> PANEL'E DÖN
             </button>
          </div>
        )}

        {step === "APPOINTMENT" && (
          <div className="max-w-3xl w-full bg-white rounded-[4rem] p-16 space-y-8 animate-in slide-in-from-bottom-20 duration-500 shadow-2xl">
            <h3 className="text-4xl font-black text-slate-900 italic tracking-tight uppercase">
              RANDEVU <span className="text-emerald-600">SORGULA</span>
            </h3>
            <p className="text-slate-500 font-bold">
              Kayıtlı telefon numaranızı girin; bugünkü randevunuz listelenecektir.
            </p>
            <div className="flex gap-4">
              <input
                type="tel"
                value={appointmentPhone}
                onChange={(e) => setAppointmentPhone(e.target.value)}
                placeholder="05XX XXX XX XX"
                className="flex-1 text-2xl font-black px-6 py-5 rounded-3xl border-2 border-slate-100 focus:border-emerald-500 outline-none"
              />
              <button
                type="button"
                onClick={lookupAppointments}
                disabled={appointmentLoading}
                className="px-10 py-5 bg-emerald-600 text-white rounded-3xl font-black uppercase disabled:opacity-50 flex items-center gap-2"
              >
                {appointmentLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Ara"}
              </button>
            </div>
            {appointmentResults.length > 0 && (
              <ul className="space-y-3">
                {appointmentResults.map((apt) => (
                  <li key={apt.id}>
                    <button
                      type="button"
                      onClick={() => selectAppointment(apt)}
                      className="w-full text-left p-6 rounded-3xl border-2 border-slate-100 hover:border-emerald-400 hover:bg-emerald-50 transition-all"
                    >
                      <p className="text-xl font-black text-slate-900">{apt.fullName}</p>
                      <p className="text-sm text-slate-500 mt-1">
                        {new Date(apt.plannedDate).toLocaleTimeString("tr-TR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                        {apt.company ? ` · ${apt.company}` : ""}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              onClick={() => setStep("WELCOME")}
              className="text-slate-400 font-black text-sm uppercase tracking-widest hover:text-slate-600"
            >
              ← Geri
            </button>
          </div>
        )}

        {step === "KVKK" && (
          <div className="max-w-4xl w-full bg-white rounded-[4rem] p-16 space-y-10 animate-in slide-in-from-bottom-20 duration-500 shadow-2xl">
             <div className="flex items-center gap-6 pb-6 border-b-2 border-slate-50">
                <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-3xl flex items-center justify-center">
                   <ShieldCheck className="w-8 h-8" />
                </div>
                <h3 className="text-4xl font-black text-slate-900 italic tracking-tight uppercase">KVKK BİLGİLENDİRME</h3>
             </div>
             <div className="space-y-6 text-xl text-slate-500 font-bold italic leading-relaxed h-[400px] overflow-y-auto pr-6 custom-scrollbar">
                <p>Şirketimize gerçekleştirdiğiniz ziyaret kapsamında paylaştığınız kişisel verileriniz (Ad, Soyad, Telefon vb.); 6698 sayılı KVKK uyarınca güvenlik ve ziyaretçi takibi amacıyla işlenmektedir.</p>
                <p>Verileriniz ziyaret süresince sistemlerimizde saklanacak ve yasal zorunluluklar haricinde paylaşılmayacaktır.</p>
                <p>Kayıt işlemine devam ederek bu metni okuduğunuzu ve onayladığınızı kabul etmiş olursunuz.</p>
             </div>
             <div className="flex gap-6">
                <button onClick={() => setStep("WELCOME")} className="flex-1 py-8 bg-slate-100 text-slate-400 rounded-[2.5rem] font-black text-xl italic uppercase tracking-widest hover:bg-slate-200 transition-all">İPTAL</button>
                <button onClick={() => { setFormData({...formData, kvkkConsent: true}); setStep("FORM"); }} className="flex-[2] py-8 bg-indigo-600 text-white rounded-[2.5rem] font-black text-xl italic uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-600/30">OKUDUM, ONAYLIYORUM</button>
             </div>
          </div>
        )}

        {step === "FORM" && (
          <div className="max-w-5xl w-full bg-white rounded-[5rem] p-20 space-y-12 animate-in slide-in-from-right-20 duration-500 shadow-2xl relative overflow-hidden">
             <div className="absolute top-0 right-0 w-40 h-40 bg-indigo-50 rounded-full -mr-20 -mt-20" />
             <div className="space-y-2">
                <h3 className="text-5xl font-black text-slate-900 italic tracking-tight uppercase">BİLGİLERİNİZİ <span className="text-indigo-600">GİRİNİZ</span></h3>
                <p className="text-slate-400 font-bold italic text-xl">Lütfen aşağıdaki alanları eksiksiz doldurun.</p>
             </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <KioskInput 
                   label="AD SOYAD" 
                   value={formData.fullName} 
                   onChange={(val: any) => setFormData({...formData, fullName: val})}
                   placeholder="Ziyaretçi adı..."
                />
                <KioskInput 
                   label="ŞİRKET" 
                   value={formData.company} 
                   onChange={(val: any) => setFormData({...formData, company: val})}
                   placeholder="Kurum adı..."
                />
                <KioskInput 
                   label="TELEFON" 
                   value={formData.phone} 
                   onChange={(val: any) => setFormData({...formData, phone: val})}
                   onBlur={() => lookupHistory(formData.phone)}
                   placeholder="05xx..."
                   isLoading={isSearchingHistory}
                />
                <div className="space-y-4">
                   <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-4 italic">ZİYARET NEDENİ</label>
                   <select 
                     value={formData.purpose}
                     onChange={(e) => setFormData({...formData, purpose: e.target.value})}
                     className="w-full px-10 py-8 bg-slate-50 border-none rounded-[3rem] text-2xl font-black text-slate-900 outline-none appearance-none italic"
                   >
                      <option value="">Seçiniz...</option>
                      <option value="MEETING">TOPLANTI</option>
                      <option value="INTERVIEW">MÜLAKAT</option>
                      <option value="DELIVERY">TESLİMAT</option>
                      <option value="OTHER">DİĞER</option>
                   </select>
                </div>
             </div>
             <div className="flex gap-6 pt-10">
                <button onClick={() => setStep("KVKK")} className="flex-1 py-8 bg-slate-100 text-slate-400 rounded-[2.5rem] font-black text-xl italic uppercase tracking-widest hover:bg-slate-200 transition-all">GERİ</button>
                <button 
                  onClick={handleSubmit}
                  disabled={isSubmitting || !formData.fullName || !formData.purpose}
                  className="flex-[2] py-8 bg-slate-900 text-white rounded-[2.5rem] font-black text-xl italic uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-2xl disabled:opacity-50 flex items-center justify-center gap-4"
                >
                   {isSubmitting ? <Loader2 className="w-8 h-8 animate-spin" /> : <Check className="w-8 h-8" />}
                   KAYDI TAMAMLA
                </button>
             </div>
          </div>
        )}

        {step === "SUCCESS" && (
          <div className="text-center space-y-12 animate-in zoom-in-95 duration-700">
             <div className="w-40 h-40 bg-emerald-500 text-white rounded-[3.5rem] flex items-center justify-center mx-auto shadow-2xl shadow-emerald-500/40 rotate-12">
                <Check className="w-24 h-24" />
             </div>
             <div className="space-y-4">
                <h2 className="text-8xl font-black text-white tracking-tighter leading-none italic uppercase">KAYIT <span className="text-emerald-500">TAMAMLANDI</span></h2>
                <p className="text-white/60 text-2xl font-bold italic">Lütfen lobide bekleyiniz, ev sahibine bilgi verildi.</p>
             </div>
             <div className="pt-10">
                <div className="inline-flex items-center gap-4 bg-white/5 px-10 py-5 rounded-3xl border border-white/10">
                   <Info className="w-6 h-6 text-indigo-400" />
                   <span className="text-white/40 text-lg font-black italic uppercase tracking-widest">Başlangıç ekranına dönülüyor...</span>
                </div>
             </div>
          </div>
        )}

      </div>

      {/* Footer Info */}
      <div className="relative z-10 p-12 flex justify-center opacity-30">
         <p className="text-white text-[10px] font-black tracking-[0.5em] uppercase italic">© 2026 ANTIGRAVITY VISITOR MANAGEMENT SYSTEM</p>
      </div>

    </div>
  );
}

function KioskButton({ icon: Icon, label, sublabel, color, onClick }: any) {
  const colorClasses: any = {
    indigo: "bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/20",
    emerald: "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20"
  };

  return (
    <button 
      onClick={onClick}
      className={clsx(
        "w-80 p-12 rounded-[4rem] text-white transition-all transform hover:scale-105 active:scale-95 shadow-2xl flex flex-col items-center gap-6 group",
        colorClasses[color]
      )}
    >
       <div className="w-24 h-24 bg-white/20 rounded-[2rem] flex items-center justify-center group-hover:rotate-12 transition-transform">
          <Icon className="w-12 h-12" />
       </div>
       <div className="text-center">
          <h3 className="text-3xl font-black italic tracking-tighter uppercase leading-tight">{label}</h3>
          <p className="text-white/60 font-bold italic text-sm mt-1">{sublabel}</p>
       </div>
    </button>
  );
}

function KioskInput({ label, value, onChange, onBlur, placeholder, isLoading }: any) {
  return (
    <div className="space-y-4">
       <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-4 italic flex items-center gap-2">
          {label}
          {isLoading && <Loader2 className="w-3 h-3 animate-spin text-indigo-600" />}
       </label>
       <input 
         type="text" 
         value={value}
         onChange={(e) => onChange(e.target.value)}
         onBlur={onBlur}
         className="w-full px-10 py-8 bg-slate-50 border-none rounded-[3rem] text-2xl font-black text-slate-900 outline-none focus:bg-indigo-50 transition-all placeholder:text-slate-200 italic"
         placeholder={placeholder}
       />
    </div>
  );
}
