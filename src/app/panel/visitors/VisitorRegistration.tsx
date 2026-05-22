"use client";

import { useState, useEffect } from "react";
import { 
  User, Building2, Phone, Briefcase, 
  MapPin, Users, Camera, Scan, 
  X, Check, Loader2, Search,
  ChevronDown, ShieldCheck, Printer,
  FileText, ArrowLeft, QrCode, Mail
} from "lucide-react";
import { clsx } from "clsx";
import { toast } from "react-hot-toast";
import ScannerModal from "@/components/BusinessCardScanner/ScannerModal";

export default function VisitorRegistration({ config, initialData, onSuccess, onCancel }: any) {
  const [formData, setFormData] = useState<any>({
    fullName: "",
    company: "",
    purpose: "",
    idNumber: "",
    phone: "",
    targetDepartment: "",
    hostIds: [],
    visitorCount: 1,
    kvkkConsent: false,
    ...initialData
  });
  const [employees, setEmployees] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(initialData?.openScanner || false);
  const [showKvkkModal, setShowKvkkModal] = useState(false);
  const [registrationSuccess, setRegistrationSuccess] = useState<any>(null);
  const [hostSearch, setHostSearch] = useState("");
  const [isSearchingHistory, setIsSearchingHistory] = useState(false);

  const fields = config?.fieldsJson ? JSON.parse(config.fieldsJson).filter((f: any) => f.active) : [];
  const purposes = config?.purposesJson ? JSON.parse(config.purposesJson) : [];

  useEffect(() => {
    fetchEmployees();
    if (initialData?.openScanner) {
      setIsScannerOpen(true);
    }
  }, [initialData]);

  const fetchEmployees = async () => {
    try {
      const res = await fetch("/api/employees?limit=1000");
      const data = await res.json();
      setEmployees(data.employees || []);
    } catch (err) {}
  };

  const lookupHistory = async (type: "phone" | "idNumber", value: string) => {
    if (value.length < 10) return;
    setIsSearchingHistory(true);
    try {
      const res = await fetch(`/api/visitors/history?${type}=${value}`);
      if (res.ok) {
        const history = await res.json();
        if (history) {
          setFormData((prev: any) => ({
            ...prev,
            fullName: history.fullName || prev.fullName,
            company: history.company || prev.company,
            purpose: history.purpose || prev.purpose,
            targetDepartment: history.targetDepartment || prev.targetDepartment,
          }));
          toast.success("Bilgiler geçmiş kayıtlardan dolduruldu.");
        }
      }
    } catch (err) {} finally {
      setIsSearchingHistory(false);
    }
  };

  const handleScanSuccess = (data: any) => {
    setFormData((prev: any) => ({
      ...prev,
      fullName: data.name || prev.fullName,
      company: data.company || prev.company,
      phone: data.phone || prev.phone,
      email: data.email || prev.email,
    }));
    setIsScannerOpen(false);
    toast.success("Bilgiler aktarıldı.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.kvkkConsent) {
      toast.error("KVKK Aydınlatma Metni'ni onaylamanız gerekmektedir.");
      return;
    }
    
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/visitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      
      if (res.ok) {
        toast.success("Kayıt başarıyla oluşturuldu.");
        setRegistrationSuccess(data);
      } else {
        toast.error(data.error || "Hata oluştu.");
      }
    } catch (err) {
      toast.error("Sunucu hatası.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (registrationSuccess) {
    return (
      <div className="max-w-4xl mx-auto animate-in zoom-in-95 duration-500">
        <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-2xl text-center space-y-8 relative overflow-hidden">
           <div className="absolute top-0 inset-x-0 h-2 bg-emerald-500" />
           <div className="w-24 h-24 bg-emerald-50 text-emerald-600 rounded-[2.5rem] flex items-center justify-center mx-auto shadow-inner">
              <Check className="w-12 h-12" />
           </div>
           <div className="space-y-2">
              <h2 className="text-4xl font-black text-slate-900 tracking-tight italic uppercase text-center">KAYIT BAŞARILI</h2>
              <p className="text-slate-400 font-bold italic uppercase tracking-widest text-sm text-center">Ziyaretçi girişi onaylandı ve ev sahibine bilgi verildi.</p>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6">
              <div className="p-8 bg-slate-50 rounded-[3rem] border border-slate-100 space-y-4">
                 <QrCode className="w-12 h-12 text-indigo-600 mx-auto" />
                 <h3 className="font-black text-slate-700 italic uppercase text-xs">Dijital Yaka Kartı</h3>
                 <p className="text-[10px] text-slate-400 font-bold">QR kodu okutarak hızlı çıkış yapabilir veya yemekhaneyi kullanabilirsiniz.</p>
              </div>
              <div className="p-8 bg-slate-50 rounded-[3rem] border border-slate-100 space-y-4">
                 <Printer className="w-12 h-12 text-indigo-600 mx-auto" />
                 <h3 className="font-black text-slate-700 italic uppercase text-xs">Fiziksel Kart Bas</h3>
                 <button onClick={() => window.print()} className="px-6 py-2 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase italic shadow-lg shadow-indigo-600/20 transition-all hover:bg-indigo-700">YAZDIR</button>
              </div>
           </div>

           <div className="pt-8 flex justify-center gap-4">
              <button onClick={() => onSuccess()} className="px-12 py-5 bg-slate-900 text-white rounded-[2.5rem] font-black uppercase italic text-sm tracking-widest hover:bg-indigo-600 transition-all shadow-xl">ANA SAYFAYA DÖN</button>
           </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
      
      <div className="flex items-center justify-between">
         <button onClick={onCancel} className="p-4 bg-white rounded-2xl border border-slate-100 text-slate-400 hover:text-indigo-600 transition-all flex items-center gap-2 group">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span className="text-[10px] font-black uppercase italic tracking-widest">Geri Dön</span>
         </button>
         <div className="flex gap-3">
            <button type="button" onClick={() => setIsScannerOpen(true)} className="px-6 py-4 bg-white rounded-2xl border border-slate-100 text-slate-400 hover:text-indigo-600 transition-all flex items-center gap-2 font-black text-[10px] uppercase tracking-widest italic shadow-sm">
               <Scan className="w-4 h-4" /> KARTVİZİT TARA
            </button>
            <button type="button" className="px-6 py-4 bg-white rounded-2xl border border-slate-100 text-slate-400 hover:text-indigo-600 transition-all flex items-center gap-2 font-black text-[10px] uppercase tracking-widest italic shadow-sm">
               <Camera className="w-4 h-4" /> FOTOĞRAF ÇEK
            </button>
         </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        <div className="lg:col-span-7 bg-white p-12 rounded-[4rem] border border-slate-100 shadow-2xl space-y-10 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50/50 rounded-full -mr-32 -mt-32 blur-3xl" />
          
          <div className="relative">
            <h3 className="text-2xl font-black text-slate-900 tracking-tight italic uppercase mb-8 flex items-center gap-4">
               <div className="w-10 h-10 bg-indigo-600 text-white rounded-2xl flex items-center justify-center italic">01</div>
               Ziyaretçi Bilgileri
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">AD SOYAD *</label>
                <div className="relative group">
                  <User className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-indigo-600 transition-colors" />
                  <input 
                    type="text" required
                    value={formData.fullName}
                    onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                    className="w-full pl-14 pr-6 py-5 bg-slate-50 border-2 border-transparent rounded-[2rem] font-bold text-slate-900 focus:bg-white focus:border-indigo-600 outline-none transition-all"
                    placeholder="Ad Soyad giriniz..."
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">ŞİRKET / KURUM</label>
                <div className="relative group">
                  <Building2 className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-indigo-600 transition-colors" />
                  <input 
                    type="text"
                    value={formData.company}
                    onChange={(e) => setFormData({...formData, company: e.target.value})}
                    className="w-full pl-14 pr-6 py-5 bg-slate-50 border-2 border-transparent rounded-[2rem] font-bold text-slate-900 focus:bg-white focus:border-indigo-600 outline-none transition-all"
                    placeholder="Geldiği kurum..."
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">TELEFON {isSearchingHistory && <Loader2 className="inline w-3 h-3 animate-spin ml-2" />}</label>
                <div className="relative group">
                  <Phone className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-indigo-600 transition-colors" />
                  <input 
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    onBlur={(e) => lookupHistory("phone", e.target.value)}
                    className="w-full pl-14 pr-6 py-5 bg-slate-50 border-2 border-transparent rounded-[2rem] font-bold text-slate-900 focus:bg-white focus:border-indigo-600 outline-none transition-all"
                    placeholder="05xx..."
                  />
                </div>
              </div>

              {fields.map((f: any) => (
                <div key={f.id} className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{f.label.toUpperCase()} {f.required ? "*" : ""}</label>
                  <input 
                    type={f.type || "text"}
                    required={f.required}
                    value={formData[f.id] || ""}
                    onChange={(e) => setFormData({...formData, [f.id]: e.target.value})}
                    className="w-full px-6 py-5 bg-slate-50 border-2 border-transparent rounded-[2rem] font-bold text-slate-900 focus:bg-white focus:border-indigo-600 outline-none transition-all"
                    placeholder={`${f.label} giriniz...`}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="relative pt-6 border-t border-slate-100">
             <h3 className="text-2xl font-black text-slate-900 tracking-tight italic uppercase mb-8 flex items-center gap-4">
                <div className="w-10 h-10 bg-indigo-600 text-white rounded-2xl flex items-center justify-center italic">02</div>
                Ziyaret Nedeni
             </h3>
             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {purposes.map((p: any) => (
                  <button 
                    key={p.id}
                    type="button"
                    onClick={() => setFormData({...formData, purpose: p.id})}
                    className={clsx(
                      "p-6 rounded-[2rem] border-2 transition-all flex flex-col items-center gap-3 group relative overflow-hidden",
                      formData.purpose === p.id 
                        ? "bg-indigo-600 border-indigo-600 text-white shadow-xl scale-105" 
                        : "bg-slate-50 border-transparent hover:border-indigo-100 text-slate-600"
                    )}
                  >
                    <Briefcase className={clsx("w-6 h-6", formData.purpose === p.id ? "text-white" : "text-indigo-400 group-hover:scale-110 transition-transform")} />
                    <span className="text-[10px] font-black uppercase tracking-widest text-center">{p.label}</span>
                    {formData.purpose === p.id && <div className="absolute top-2 right-2 w-4 h-4 bg-white/20 rounded-full flex items-center justify-center"><Check className="w-2.5 h-2.5" /></div>}
                  </button>
                ))}
             </div>
          </div>

          <div className="pt-6 border-t border-slate-100">
             <div className="bg-indigo-50/50 p-8 rounded-[3rem] border border-indigo-100 space-y-4">
                <div className="flex items-start gap-4">
                   <button 
                    type="button"
                    onClick={() => setFormData({...formData, kvkkConsent: !formData.kvkkConsent})}
                    className={clsx(
                      "w-6 h-6 rounded-lg border-2 shrink-0 transition-all flex items-center justify-center mt-1",
                      formData.kvkkConsent ? "bg-indigo-600 border-indigo-600 text-white" : "bg-white border-indigo-200"
                    )}
                   >
                     {formData.kvkkConsent && <Check className="w-4 h-4" />}
                   </button>
                   <div className="flex-1">
                      <p className="text-xs font-bold text-slate-700 italic">
                        Şirketimize yapacağınız ziyaret kapsamında paylaştığınız verilerin KVKK Aydınlatma Metni uyarınca işlenmesine ve saklanmasına onay veriyorum.
                      </p>
                      <button type="button" onClick={() => setShowKvkkModal(true)} className="text-[10px] font-black text-indigo-600 uppercase italic tracking-widest mt-2 hover:underline">Metni Oku</button>
                   </div>
                </div>
             </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-8">
           <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-2xl space-y-8 sticky top-8">
              <h3 className="text-2xl font-black text-slate-900 tracking-tight italic uppercase flex items-center gap-4">
                 <div className="w-10 h-10 bg-indigo-600 text-white rounded-2xl flex items-center justify-center italic">03</div>
                 Ev Sahibi Seçimi
              </h3>
              
              <div className="relative">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                <input 
                  type="text"
                  placeholder="Personel ara..."
                  value={hostSearch}
                  onChange={(e) => setHostSearch(e.target.value)}
                  className="w-full pl-14 pr-6 py-5 bg-slate-50 border-none rounded-[2rem] font-bold text-slate-900 outline-none"
                />
              </div>

              <div className="max-h-[300px] overflow-y-auto pr-2 space-y-2 scrollbar-hide">
                 {employees.filter(e => `${e.firstName} ${e.lastName}`.toLowerCase().includes(hostSearch.toLowerCase())).map((emp) => (
                    <button 
                      key={emp.id}
                      type="button"
                      onClick={() => {
                        const current = formData.hostIds || [];
                        if (current.includes(emp.id)) {
                          setFormData({...formData, hostIds: current.filter((id: string) => id !== emp.id)});
                        } else {
                          setFormData({...formData, hostIds: [...current, emp.id]});
                        }
                      }}
                      className={clsx(
                        "w-full p-4 rounded-3xl border-2 flex items-center justify-between transition-all group",
                        formData.hostIds?.includes(emp.id) ? "bg-indigo-600 border-indigo-600 text-white" : "bg-white border-slate-50 hover:border-indigo-100"
                      )}
                    >
                       <div className="flex items-center gap-4">
                          <div className={clsx("w-10 h-10 rounded-2xl flex items-center justify-center font-black text-xs", formData.hostIds?.includes(emp.id) ? "bg-white/20" : "bg-slate-100 text-slate-400 group-hover:bg-indigo-50")}>
                             {emp.firstName[0]}{emp.lastName[0]}
                          </div>
                          <div className="text-left">
                             <p className="font-black text-xs">{emp.firstName} {emp.lastName}</p>
                             <p className={clsx("text-[8px] font-black uppercase tracking-widest", formData.hostIds?.includes(emp.id) ? "text-indigo-200" : "text-slate-400")}>{emp.department}</p>
                          </div>
                       </div>
                       {formData.hostIds?.includes(emp.id) && <Check className="w-4 h-4" />}
                    </button>
                 ))}
              </div>

              <div className="pt-6 border-t border-slate-100 space-y-6">
                 <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Kişi Sayısı</span>
                    <div className="flex items-center gap-4 bg-slate-50 p-2 rounded-2xl">
                       <button type="button" onClick={() => setFormData({...formData, visitorCount: Math.max(1, formData.visitorCount - 1)})} className="w-8 h-8 bg-white rounded-xl flex items-center justify-center text-slate-400 shadow-sm">-</button>
                       <span className="font-black text-slate-900 min-w-[20px] text-center">{formData.visitorCount}</span>
                       <button type="button" onClick={() => setFormData({...formData, visitorCount: formData.visitorCount + 1})} className="w-8 h-8 bg-white rounded-xl flex items-center justify-center text-slate-400 shadow-sm">+</button>
                    </div>
                 </div>

                 <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="w-full py-8 bg-slate-900 hover:bg-indigo-600 text-white rounded-[2.5rem] font-black uppercase tracking-widest transition-all shadow-2xl flex items-center justify-center gap-4 active:scale-95 disabled:opacity-50"
                 >
                    {isSubmitting ? <Loader2 className="w-8 h-8 animate-spin" /> : <ShieldCheck className="w-8 h-8" />}
                    KAYDI TAMAMLA VE GİRİŞ YAP
                 </button>
              </div>
           </div>
        </div>
      </form>

      {isScannerOpen && (
        <ScannerModal 
          isOpen={isScannerOpen}
          onClose={() => setIsScannerOpen(false)}
          onSuccess={handleScanSuccess}
        />
      )}

      {showKvkkModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-8 bg-slate-900/80 backdrop-blur-xl animate-in fade-in duration-300">
           <div className="bg-white w-full max-w-3xl rounded-[4rem] shadow-2xl overflow-hidden relative animate-in zoom-in-95 duration-500">
              <div className="p-12 space-y-8 max-h-[80vh] overflow-y-auto">
                 <div className="flex items-center justify-between sticky top-0 bg-white pb-6 border-b">
                    <h3 className="text-3xl font-black italic uppercase tracking-tight text-slate-900">KVKK Aydınlatma Metni</h3>
                    <button onClick={() => setShowKvkkModal(false)} className="p-3 bg-slate-50 text-slate-400 rounded-2xl hover:text-rose-500 transition-all"><X className="w-6 h-6" /></button>
                 </div>
                 <div className="space-y-6 text-slate-600 font-bold italic leading-relaxed">
                    <p>6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") uyarınca, şirketimize gerçekleştirdiğiniz ziyaret kapsamında paylaştığınız kişisel verileriniz (Ad, Soyad, Kimlik Bilgisi, Telefon vb.); güvenlik, ziyaretçi takibi ve kurumsal raporlama amaçlarıyla işlenmektedir.</p>
                    <p>Verileriniz, ziyaret süresince sistemlerimizde saklanacak ve yasal zorunluluklar haricinde üçüncü taraflarla paylaşılmayacaktır. Ziyaretçi çıkışından sonra belirlenen yasal süreler sonunda verileriniz anonimleştirilecek veya imha edilecektir.</p>
                    <p>Ziyaretçi kaydını tamamlamanız, bu metni okuduğunuz ve verilerinizin belirtilen amaçlarla işlenmesine özgür iradenizle onay verdiğiniz anlamına gelmektedir.</p>
                 </div>
              </div>
              <div className="p-12 pt-0">
                 <button onClick={() => { setFormData({...formData, kvkkConsent: true}); setShowKvkkModal(false); }} className="w-full py-6 bg-indigo-600 text-white rounded-[2.5rem] font-black uppercase italic tracking-widest shadow-xl hover:bg-indigo-700 transition-all">OKUDUM, ONAYLIYORUM</button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
