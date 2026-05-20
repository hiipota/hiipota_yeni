"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  Receipt, Save, ArrowLeft, Image as ImageIcon, 
  Camera, Sparkles, Loader2, CheckCircle2, 
  DollarSign, Landmark, Utensils, Car, 
  Building2, Box, X, MapPin, Calendar,
  Briefcase, Hash, Info, CreditCard
} from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";

const CATEGORIES = [
  { id: "YEMEK", label: "Yemek & İkram", icon: Utensils, color: "bg-orange-50 text-orange-600" },
  { id: "ULASIM", label: "Ulaşım & Taksi", icon: Car, color: "bg-blue-50 text-blue-600" },
  { id: "KONAKLAMA", label: "Konaklama", icon: Building2, color: "bg-purple-50 text-purple-600" },
  { id: "OFIS", label: "Ofis Malzemesi", icon: Box, color: "bg-emerald-50 text-emerald-600" },
  { id: "DIGER", label: "Diğer", icon: Receipt, color: "bg-slate-50 text-slate-600" },
];

const CURRENCIES = ["TRY", "USD", "EUR", "GBP"];

export default function NewExpensePage() {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("YEMEK");
  const [currency, setCurrency] = useState("TRY");
  const [receiptUrl, setReceiptUrl] = useState("");
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]);
  const [projectId, setProjectId] = useState("");
  const [budgetCode, setBudgetCode] = useState("");
  const [kmValue, setKmValue] = useState("");
  const [vehiclePlate, setVehiclePlate] = useState("");
  const [ccLastFour, setCcLastFour] = useState("");
  const [coords, setCoords] = useState<{lat: number, lng: number} | null>(null);
  const [saving, setSaving] = useState(false);
  
  // Projects List
  const [projects, setProjects] = useState<any[]>([]);
  
  // AI Scan State
  const [isScanning, setIsScanning] = useState(false);
  const [showScanModal, setShowScanModal] = useState(false);
  const [scanStep, setScanStep] = useState(0); // 0: Idle, 1: Scanning, 2: Done

  const router = useRouter();

  useEffect(() => {
    fetchProjects();
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((position) => {
        setCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
      }, (err) => console.warn("Konum alınamadı (GPS kapalı veya izin verilmemiş olabilir)."));
    }
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await fetch("/api/projects");
      if (res.ok) {
        const data = await res.json();
        setProjects(data || []);
      }
    } catch (e) {}
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if(!title || !amount) {
       alert("Lütfen başlık ve tutarı doldurun!");
       return;
    }
    
    setSaving(true);
    try {
      const res = await fetch("/api/expenses", {
         method: "POST",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify({ 
           title, 
           amount, 
           category, 
           currency, 
           receiptUrl,
           latitude: coords?.lat,
           longitude: coords?.lng,
           expenseDate,
           projectId,
           budgetCode,
           kmValue,
           vehiclePlate,
           ccLastFour
         })
      });

      const data = await res.json();

      if(res.ok) {
         router.push("/panel/expense");
      } else {
        alert(data.error || "Bir hata oluştu");
      }
    } catch (err) {
       console.error(err);
    } finally {
       setSaving(false);
    }
  };

  const simulateAIScan = () => {
    setScanStep(1);
    setIsScanning(true);
    
    // Simulate OCR Process
    setTimeout(() => {
      setScanStep(2);
      setTimeout(() => {
        setTitle("Teknopark - Toplantı Yemeği");
        setAmount("425.00");
        setCategory("YEMEK");
        setCurrency("TRY");
        setReceiptUrl("https://images.unsplash.com/photo-1554224155-1696413565d3?q=80&w=500");
        setIsScanning(false);
        setShowScanModal(false);
        setScanStep(0);
      }, 1500);
    }, 2500);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Top Navigation */}
      <Link 
        href="/panel/expense" 
        className="inline-flex items-center gap-2 text-slate-400 hover:text-emerald-600 transition-all font-black text-xs uppercase tracking-widest group"
      >
        <div className="p-2 bg-white rounded-xl shadow-sm border border-slate-100 group-hover:border-emerald-200 group-hover:bg-emerald-50">
          <ArrowLeft className="w-4 h-4" />
        </div>
        Listeye Dön
      </Link>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-4">
            <div className="p-3 bg-emerald-600 rounded-2xl shadow-lg shadow-emerald-200">
              <Receipt className="w-8 h-8 text-white" />
            </div>
            Yeni Masraf Kaydı
          </h1>
          <p className="text-slate-500 mt-2 font-medium">Harcamalarınızı dijitalleştirin ve kurumsal envantere işleyin.</p>
        </div>

        <button 
          onClick={() => setShowScanModal(true)}
          className="flex items-center gap-3 px-8 py-5 bg-gradient-to-br from-indigo-600 to-purple-600 text-white rounded-[2rem] font-black shadow-xl shadow-indigo-200 hover:scale-105 active:scale-95 transition-all group"
        >
          <Sparkles className="w-5 h-5 group-hover:animate-pulse" />
          AI İLE FİŞ TARA
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Form */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSave} className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-8">
            <div className="space-y-6">
              {/* Title */}
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">HARCAMA AÇIKLAMASI</label>
                <div className="relative group">
                  <input 
                    type="text" 
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-6 py-5 rounded-3xl border-2 border-slate-50 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none transition-all font-bold text-slate-700"
                    placeholder="Örn: Yemek, Taksi, Ofis Kırtasiye..."
                  />
                </div>
                 {coords && (
                  <div className="flex items-center gap-2 text-[10px] font-black text-emerald-600 bg-emerald-50 w-fit px-3 py-1 rounded-full animate-pulse">
                    <MapPin className="w-3 h-3" />
                    LOKASYON YAKALANDI: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 {/* Project Selection */}
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">PROJE</label>
                  <div className="relative group">
                    <Briefcase className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-emerald-500 transition-colors" />
                    <select 
                      value={projectId}
                      onChange={(e) => setProjectId(e.target.value)}
                      className="w-full pl-14 pr-6 py-5 rounded-3xl border-2 border-slate-50 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none transition-all font-bold text-slate-700 appearance-none"
                    >
                      <option value="">Seçiniz...</option>
                      {projects.map(p => (
                        <option key={p.id} value={p.id}>{p.proje_adi}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Budget Code */}
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">BÜTÇE KODU</label>
                  <div className="relative group">
                    <Hash className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-emerald-500 transition-colors" />
                    <input 
                      type="text" 
                      value={budgetCode}
                      onChange={(e) => setBudgetCode(e.target.value)}
                      className="w-full pl-14 pr-6 py-5 rounded-3xl border-2 border-slate-50 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none transition-all font-bold text-slate-700"
                      placeholder="Örn: BDG-2024-01"
                    />
                  </div>
                </div>
              </div>

              {/* Expense Date */}
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">MASRAF TARİHİ</label>
                <div className="relative group">
                  <Calendar className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-emerald-500 transition-colors" />
                  <input 
                    type="date" 
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="w-full pl-14 pr-6 py-5 rounded-3xl border-2 border-slate-50 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none transition-all font-bold text-slate-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Amount */}
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">TUTAR</label>
                  <div className="relative">
                    <input 
                      type="number" 
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full pl-12 pr-6 py-5 rounded-3xl border-2 border-slate-50 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none transition-all font-black text-2xl text-slate-900"
                      placeholder="0.00"
                    />
                    <div className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 font-black text-xl">₺</div>
                  </div>
                </div>

                {/* Currency */}
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">DÖVİZ</label>
                  <div className="flex p-1.5 bg-slate-50 rounded-3xl border-2 border-slate-50">
                    {CURRENCIES.map(curr => (
                      <button
                        key={curr}
                        type="button"
                        onClick={() => setCurrency(curr)}
                        className={clsx(
                          "flex-1 py-3.5 rounded-2xl text-xs font-black transition-all",
                          currency === curr ? "bg-white text-slate-900 shadow-md" : "text-slate-400 hover:text-slate-600"
                        )}
                      >
                        {curr}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Category Selection */}
              <div className="space-y-4">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">KATEGORİ SEÇİN</label>
                <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
                  {CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    const isSelected = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={clsx(
                          "flex flex-col items-center gap-2 p-3 rounded-3xl border-2 transition-all group",
                          isSelected ? "border-emerald-500 bg-emerald-50/50 shadow-lg shadow-emerald-100" : "border-slate-50 bg-slate-50/30 hover:border-slate-200"
                        )}
                      >
                        <div className={clsx("w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110", cat.color)}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className={clsx("text-[8px] font-black uppercase tracking-tighter text-center leading-tight", isSelected ? "text-emerald-700" : "text-slate-500")}>
                          {cat.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Strategic Fields (KM & Vehicle) - Only for Transportation */}
              {category === "ULASIM" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-8 bg-blue-50/50 rounded-[2.5rem] border-2 border-blue-100 animate-in slide-in-from-top-4">
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] ml-2">KM DEĞERİ</label>
                    <div className="relative group">
                      <Car className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-300 group-focus-within:text-blue-500 transition-colors" />
                      <input 
                        type="number" 
                        value={kmValue}
                        onChange={(e) => setKmValue(e.target.value)}
                        className="w-full pl-14 pr-6 py-5 rounded-3xl border-2 border-white bg-white focus:border-blue-500 outline-none transition-all font-bold text-slate-700"
                        placeholder="0 KM"
                      />
                    </div>
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] ml-2">ARAÇ PLAKASI</label>
                    <div className="relative group">
                      <CreditCard className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-300 group-focus-within:text-blue-500 transition-colors" />
                      <input 
                        type="text" 
                        value={vehiclePlate}
                        onChange={(e) => setVehiclePlate(e.target.value)}
                        className="w-full pl-14 pr-6 py-5 rounded-3xl border-2 border-white bg-white focus:border-blue-500 outline-none transition-all font-bold text-slate-700"
                        placeholder="34 ABC 123"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Credit Card Match */}
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">KREDİ KARTI EŞLEŞTİRME (OPSİYONEL)</label>
                <div className="relative group">
                  <CreditCard className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-emerald-500 transition-colors" />
                  <input 
                    type="text" 
                    maxLength={4}
                    value={ccLastFour}
                    onChange={(e) => setCcLastFour(e.target.value)}
                    className="w-full pl-14 pr-6 py-5 rounded-3xl border-2 border-slate-50 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none transition-all font-bold text-slate-700"
                    placeholder="Kartın son 4 hanesi (Örn: 4210)"
                  />
                </div>
              </div>

              {/* Photo Upload */}
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">BELGE / FİŞ YÜKLE</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <button 
                    type="button"
                    onClick={() => setShowScanModal(true)}
                    className="flex items-center justify-center gap-3 p-6 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] hover:bg-emerald-50 hover:border-emerald-200 transition-all group"
                  >
                    <ImageIcon className="w-6 h-6 text-slate-400 group-hover:text-emerald-600" />
                    <span className="text-[10px] font-black text-slate-500 group-hover:text-emerald-700 uppercase tracking-widest">DOSYA SEÇ</span>
                  </button>
                  <button 
                    type="button"
                    onClick={() => setShowScanModal(true)}
                    className="flex items-center justify-center gap-3 p-6 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] hover:bg-indigo-50 hover:border-indigo-200 transition-all group"
                  >
                    <Camera className="w-6 h-6 text-slate-400 group-hover:text-indigo-600" />
                    <span className="text-[10px] font-black text-slate-500 group-hover:text-indigo-700 uppercase tracking-widest">FOTOĞRAF ÇEK</span>
                  </button>
                </div>
                {receiptUrl && (
                  <div className="flex items-center gap-3 p-3 bg-emerald-50 rounded-2xl border border-emerald-100 animate-in zoom-in duration-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span className="text-[10px] font-black text-emerald-700 uppercase tracking-widest">BELGE YÜKLENDİ</span>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-8 border-t border-slate-50 flex items-center justify-between">
               <div className="flex items-center gap-2 text-slate-400 italic">
                 <Info className="w-4 h-4" />
                 <p className="text-[10px] font-black uppercase tracking-widest">Verilerin doğruluğunu onaylıyorum.</p>
               </div>
               <button 
                  type="submit"
                  disabled={saving}
                  className="px-12 py-5 bg-emerald-600 hover:bg-slate-900 disabled:opacity-70 text-white font-black rounded-3xl transition-all shadow-xl shadow-emerald-100 flex items-center gap-3 group"
                >
                   {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5 group-hover:scale-110 transition-transform" />} 
                   {saving ? "KAYDEDİLİYOR..." : "ONAYA GÖNDER"}
                </button>
            </div>
          </form>
        </div>

        {/* Side Info */}
        <div className="space-y-6">
          <div className="bg-indigo-600 p-8 rounded-[3rem] text-white shadow-2xl relative overflow-hidden">
            <Sparkles className="absolute top-4 right-4 w-12 h-12 text-white/10" />
            <h4 className="text-xl font-black mb-4">Dijital Asistan</h4>
            <p className="text-indigo-100 text-sm font-medium leading-relaxed">
              Fişinizi yüklediğinizde AI asistanımız tarih, tutar ve satıcı bilgilerini otomatik olarak ayrıştırır. Limit aşımlarında sizi anlık uyarır.
            </p>
          </div>

          <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm space-y-6">
            <h4 className="text-sm font-black text-slate-900 uppercase tracking-widest">PROJE & BÜTÇE</h4>
            <div className="space-y-4">
              <p className="text-xs text-slate-500 font-medium leading-relaxed">
                Harcamanızı ilgili proje ve bütçe koduyla ilişkilendirerek finansal şeffaflığa katkıda bulunun.
              </p>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="flex items-center justify-between text-[10px] font-black text-slate-400 uppercase mb-2">
                  <span>BÜTÇE DURUMU</span>
                  <span className="text-emerald-600">%75 UYGUN</span>
                </div>
                <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 w-[75%]"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* AI Scan Modal */}
      {showScanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-xl animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-xl rounded-[4rem] shadow-2xl overflow-hidden relative animate-in zoom-in-95 duration-500">
            <button 
              onClick={() => setShowScanModal(false)}
              className="absolute top-8 right-8 p-3 bg-slate-50 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-2xl transition-all"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="p-12 space-y-8">
              <div className="text-center space-y-4">
                <div className="w-20 h-20 bg-indigo-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
                  <Camera className="w-10 h-10 text-indigo-600" />
                </div>
                <h3 className="text-3xl font-black text-slate-900 tracking-tight">AI Fiş Tarayıcı</h3>
                <p className="text-slate-500 font-medium px-8">
                  Fişinizin net bir fotoğrafını yükleyin veya kameranızla çekin. AI modelimiz verileri saniyeler içinde ayrıştıracaktır.
                </p>
              </div>

              {scanStep === 0 && (
                <div className="grid grid-cols-2 gap-4">
                  <button 
                    onClick={simulateAIScan}
                    className="flex flex-col items-center gap-4 p-8 bg-slate-50 rounded-[2.5rem] hover:bg-indigo-50 hover:border-indigo-200 border-2 border-transparent transition-all group"
                  >
                    <Camera className="w-8 h-8 text-slate-400 group-hover:text-indigo-600 group-hover:scale-110 transition-all" />
                    <span className="text-xs font-black uppercase tracking-widest text-slate-600 group-hover:text-indigo-600">KAMERA AÇ</span>
                  </button>
                  <button 
                    onClick={simulateAIScan}
                    className="flex flex-col items-center gap-4 p-8 bg-slate-50 rounded-[2.5rem] hover:bg-emerald-50 hover:border-emerald-200 border-2 border-transparent transition-all group"
                  >
                    <ImageIcon className="w-8 h-8 text-slate-400 group-hover:text-emerald-600 group-hover:scale-110 transition-all" />
                    <span className="text-xs font-black uppercase tracking-widest text-slate-600 group-hover:text-emerald-600">DOSYA YÜKLE</span>
                  </button>
                </div>
              )}

              {scanStep === 1 && (
                <div className="py-12 space-y-6 text-center">
                  <div className="relative w-48 h-48 mx-auto">
                    <div className="absolute inset-0 border-4 border-indigo-600 rounded-3xl animate-pulse"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Sparkles className="w-16 h-16 text-indigo-600 animate-bounce" />
                    </div>
                    <div className="absolute left-0 right-0 h-1 bg-indigo-400 shadow-[0_0_15px_rgba(79,70,229,0.8)] animate-[scan_2s_infinite]"></div>
                  </div>
                  <p className="text-lg font-black text-indigo-600 animate-pulse tracking-widest uppercase">VERİLER ANALİZ EDİLİYOR...</p>
                </div>
              )}

              {scanStep === 2 && (
                <div className="py-12 space-y-6 text-center animate-in zoom-in duration-300">
                  <div className="w-24 h-24 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-12 h-12 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-black text-slate-900">Başarılı!</p>
                    <p className="text-slate-500 font-medium">Veriler ayrıştırıldı ve forma aktarılıyor.</p>
                  </div>
                </div>
              )}
            </div>

            <div className="p-8 bg-slate-50 border-t border-slate-100 text-center">
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">HİİPOTA AI CORE v2.4</p>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes scan {
          0% { top: 0%; opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { top: 100%; opacity: 0; }
        }
      `}</style>
    </div>
  );
}
