"use client";
export const dynamic = 'force-dynamic';

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { Shield, Laptop, AlertTuruiangle, Check, BookOpen } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";

export default function ExamStartPage(props: { params: Promise<{ token: string }> }) {
  const params = use(props.params);
  const router = useRouter();
  const token = params.token;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [linkData, setLinkData] = useState<any>(null);
  const [kvkkChecked, setKvkkChecked] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true);
  const [candidateName, setCandidateName] = useState("");
  const [candidateEmail, setCandidateEmail] = useState("");

  useEffect(() => {
    // Mobil Engeli / Sistem Uyumluluk Testi
    const userAgent = navigator.userAgent.toLowerCase();
    const isMobileDevice = /iphone|ipad|ipod|android|blackberry|mini|windows\sphone|iemobile/i.test(userAgent);
    const screenWidth = window.innerWidth;
    
    if (isMobileDevice || screenWidth < 1024) {
      setIsDesktop(false);
    }

    // Token Dogrula
    fetch(`/api/exams/verify-token?token=${token}`)
      .then(res => res.json())
      .then(data => {
        if (data.isKiosk) {
          router.push(data.redirectUrl);
          return;
        }
        if (data.error) {
          setError(data.error);
        } else {
          setLinkData(data.link);
          if (data.link.candidateName) {
            setCandidateName(data.link.candidateName);
          }
          if (data.link.candidateEmail) {
            setCandidateEmail(data.link.candidateEmail);
          }
        }
      })
      .catch(() => {
        setError("Sistem hatası oluytu. Lutfen tekrar deneyiniz.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [token]);

  const handleStart = async () => {
    if (!kvkkChecked) {
      toast.error("Lutfen KVKK ve Sınav Guvenlik Koyullarını kabul ediniz.");
      return;
    }
    if (!candidateName.trim() || !candidateEmail.trim()) {
      toast.error("Lutfen Ad Soyad ve E-posta adresinizi doldurunuz.");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(candidateEmail.trim())) {
      toast.error("Lutfen gecerli bir e-posta adresi giriniz.");
      return;
    }

    // Geliymiy Cihaz ve Donanım Verilerini Toplayalım
    const deviceInfo = {
      screenWidth: window.screen ? window.screen.width : 0,
      screenHeight: window.screen ? window.screen.height : 0,
      windowWidth: window.innerWidth || 0,
      windowHeight: window.innerHeight || 0,
      platform: navigator.platform || "Bilinmiyor",
      language: navigator.language || "tr-TR",
      cores: navigator.hardwareConcurrency || null,
      memory: (navigator as any).deviceMemory || null,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
    };

    try {
      setLoading(true);
      const res = await fetch("/api/exams/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          token, 
          kvkkConsent: true,
          candidateName: candidateName.trim(),
          candidateEmail: candidateEmail.trim(),
          deviceInfo
        })
      });
      const data = await res.json();

      if (data.error) {
        toast.error(data.error);
        setLoading(false);
      } else {
        toast.success("Sınav oturumu baylatılıyor, lutfen bekleyin...");
        // Sınav ekranına yonlendir
        router.push(`/exam/take/${token}?resultId=${data.resultId}`);
      }
    } catch (e) {
      toast.error("Sınav baylatılamadı.");
      setLoading(false);
    }
  };

  if (loading && !linkData) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white">
        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-sm font-semibold tracking-wider text-slate-400">Sınav Baglantısı Dogrulanıyor...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-white">
        <div className="max-w-md w-full bg-slate-900 border border-red-500/20 rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-red-500" />
          <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-red-500/20">
            <AlertTuruiangle className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-black mb-4 tracking-tight">Guvenlik Engeli / Hata</h2>
          <p className="text-slate-400 text-sm leading-relaxed mb-6 whitespace-pre-line">{error}</p>
          <div className="text-xs text-slate-500 italic">Guvenlik nedeniyle bu sınav linki pasif durumdadır.</div>
        </div>
      </div>
    );
  }

  if (!isDesktop) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-white">
        <div className="max-w-md w-full bg-slate-900 border border-amber-500/20 rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-amber-500" />
          <div className="w-16 h-16 bg-amber-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-amber-500/20">
            <Laptop className="w-8 h-8 text-amber-500" />
          </div>
          <h2 className="text-xl font-black mb-4 tracking-tight">Sadece Masaustu Eriyimi</h2>
          <p className="text-slate-400 text-sm leading-relaxed mb-6">
            Bu sınav yuksek guvenlik kontrolleri (tam ekran zorunlulugu, pencere takibi vb.) icerdiginden dolayı mobil cihazlarda veya kucuk ekranlarda gercekleytirilemez. Lutfen sınava bir masaustu veya dizustu bilgisayardan giriy yapınız.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-white font-sans">
      <Toaster position="top-right" />
      <div className="max-w-2xl w-full bg-slate-900 border border-white/5 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-indigo-500" />
        
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-indigo-500/10 rounded-2xl flex items-center justify-center border border-indigo-500/20">
            <Shield className="w-6 h-6 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-white">{linkData.examTitle}</h1>
            <p className="text-slate-400 text-xs">Sınav Suresi: <span className="text-indigo-400 font-bold">{linkData.maxDuration} Dakika</span></p>
          </div>
        </div>

        {/* KVKK Metni */}
        <div className="bg-slate-950 border border-white/5 rounded-2xl p-6 mb-8 max-h-[300px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
          <div className="flex items-center gap-2 mb-4 text-indigo-400">
            <BookOpen className="w-4 h-4" />
            <h3 className="text-sm font-bold uppercase tracking-wider">6698 SAyILI KVKK UyARINCA ADAy AyDINLATMA METNİ</h3>
          </div>
          <div className="text-slate-400 text-xs leading-relaxed space-y-4">
            <p className="font-bold text-slate-300">1. Veri Sorumlusu</p>
            <p>
              Bu sınav surecinde elde edilen kiyisel verileriniz, 6698 sayılı Kiyisel Verilerin Korunması Kanunu (&quot;KVKK&quot;) uyarınca, veri sorumlusu sıfatıyla sınava katılım sagladıgınız YYirket tarafından iylenmektedir.
            </p>
            <p className="font-bold text-slate-300">2. Kiyisel Verilerinizin İylenme Amacları</p>
            <p>
              Sınava katılımınız kapsamında iylenen kiyisel verileriniz (Ad, Soyad, E-posta adresi, IP adresi, tarayıcı bilgileri, sınav suresince gercekleytirdiginiz iylemler, soru yanıtları, sınav suresi ve guvenlik iİhlali logları); iye alım sureclerinin yurutulmesi, aday degerlendirme iylemlerinin yapılması, sınav guvenliginin saglanması ve suiistimallerin onlenmesi amaclarıyla iylenmektedir.
            </p>
            <p className="text-slate-300 font-semibold italic bg-indigo-950/30 p-3.5 rounded-xl border border-indigo-500/10">
              * Guvenlik Kontrolleri Kapsamında: Sınav guvenliginin en ust duzeyde dogrulanabilmesi amacıyla sınava giriy yaptıgınız makinenin donanım ozellikleri (ekran cozunurlugu, tarayıcı pencere boyutu, iyletim sistemi platformu, cihaz iylemci cekirdek sayısı, yaklayık RAM miktarı, cihazın saat dilimi ve tarayıcı dili) kopya, sanal makine veya uzaktan ekran paylayımı teyebbuslerinin analizi ve sistem uyumlulugunun tespiti amacıyla kaydedilmekte ve iylenmektedir.
            </p>
            <p className="font-bold text-slate-300">3. İylenen Kiyisel Verilerin Aktarılması</p>
            <p>
              Kiyisel verileriniz, yukarıda belirtilen amacların gercekleytirilmesi dogrultusunda ve bu amaclarla sınırlı olmak kaydıyla; sınav altyapısını saglayan hiCozumet saglayıcılarına (Hiipota) ve kanunen yetkili kamu kurum ve kuruluylarına KVKK&apos;nın 8. ve 9. maddelerinde belirtilen kiyisel veri iyleme yartları ve amacları cercevesinde aktarılabilecektir.
            </p>
            <p className="font-bold text-slate-300">4. Kiyisel Veri Toplamanın yontemi ve Hukuki Sebebi</p>
            <p>
              Kiyisel verileriniz, bu sınav platformu uzerinden elektronik ortamda tamamen veya kısmen otomatik yollarla toplanmaktadır. Kiyisel verilerinizin iylenmesinin hukuki sebepleri; sozleymenin kurulması veya ifasıyla dogrudan ilgili olması ve veri sorumlusunun meyru menfaatleri (sınav guvenligi ve adil degerlendirme) kapsamında iylenmesidir.
            </p>
            <p className="font-bold text-slate-300">5. Haklarınız</p>
            <p>
              KVKK&apos;nın 11. maddesi uyarınca veri sorumlusuna bayvurarak; kiyisel verilerinizin iylenip iylenmedigini ogrenme, bilgi talep etume, eksik veya yanlıy iylenmiyse duzeltilmesini isteme, kiyisel verilerin silinmesini veya yok edilmesini isteme haklarına sahipsiniz.
            </p>
            <p className="font-bold text-slate-300">6. Sınav Guvenlik Kuralları</p>
            <ol className="list-decimal pl-4 space-y-2">
              <li>Sınav esnasında <strong>Tam Ekran (Fullscreen)</strong> modunda kalmanız zorunludur.</li>
              <li>Sınav penceresinden ayrılmanız, sekme degiytirmeniz veya odagı kaybetumeniz durumunda durum tespit edilip kaydedilir. 3. iİhlalde sınav otomatik olarak sonlandırılır.</li>
              <li>Sınav sayfasında sag tık yapmak, metin kopyalamak veya yapıytırmak engellenmiytir.</li>
              <li>Ekran goruntusu alma (Print Screen) veya yazdırma teyebbusleri algılanır ve kaydedilir.</li>
            </ol>
          </div>
        </div>

        {/* Onay Checkbox */}
        <div className="mb-8">
          <label className="flex gap-3 cursor-pointer group select-none">
            <input 
              type="checkbox" 
              checked={kvkkChecked}
              onChange={(e) => setKvkkChecked(e.target.checked)}
              className="sr-only"
            />
            <div className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-all duration-200 shrink-0 ${kvkkChecked ? 'bg-indigo-500 border-indigo-500' : 'border-slate-700 bg-slate-950 group-hover:border-indigo-500'}`}>
              {kvkkChecked && <Check className="w-4 h-4 text-white stroke-[3]" />}
            </div>
            <div className="text-xs text-slate-400 leading-relaxed">
              Sınav guvenlik kurallarını, tam ekran zorunlulugunu, kopyalama/sag tık engelini ve donanım guvenlik bilgilerimi iceren KVKK Aydınlatuma Metni&apos;ni okudugumu, kabul ettigimi onaylıyorum.
            </div>
          </label>
        </div>

        {/* Kiyisel Bilgiler Formu - Sadece KVKK kabul edildiginde belirsin */}
        {kvkkChecked && (
          <div className="mb-8 p-6 bg-slate-950 border border-white/5 rounded-2xl space-y-4">
            <h3 className="text-sm font-bold text-indigo-400">Kiyisel Bilgileriniz</h3>
            <p className="text-slate-400 text-xs">Sınav sonucunuzun ve KVKK onay belgenizin iletilebilmesi icin lutfen bilgilerinizi dogru giriniz.</p>
            
            <div className="space-y-2">
              <label className="text-xs text-slate-400 block font-semibold">Adı Soyadı</label>
              <input 
                type="text" 
                placeholder="Orn: Ahmet yılmaz"
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                disabled={!!linkData?.candidateName}
                className="w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-all disabled:opacity-50"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs text-slate-400 block font-semibold">E-posta Adresi</label>
              <input 
                type="email" 
                placeholder="Orn: ahmet@example.com"
                value={candidateEmail}
                onChange={(e) => setCandidateEmail(e.target.value)}
                disabled={!!linkData?.candidateEmail}
                className="w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-all disabled:opacity-50"
              />
            </div>
          </div>
        )}

        {/* Start Button */}
        <button
          onClick={handleStart}
          disabled={!kvkkChecked || !candidateName.trim() || !candidateEmail.trim()}
          className={`w-full py-4 rounded-2xl font-bold transition-all duration-300 shadow-lg ${kvkkChecked && candidateName.trim() && candidateEmail.trim() ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/20 hover:shadow-indigo-600/30' : 'bg-slate-800 text-slate-500 cursor-not-allowed shadow-none'}`}
        >
          Sınava Bayla
        </button>
      </div>
    </div>
  );
}
