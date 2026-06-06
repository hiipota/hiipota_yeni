"use client";
export const dynamic = 'force-dynamic';

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { Shield, Laptop, AlertTriangle, Check, BookOpen } from "lucide-react";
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
      toast.error("Lutfen KVKK ve Sınav Güvenlik Koyullarını kabul ediniz.");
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
          <h2 className="text-xl font-black mb-4 tracking-tight">Güvenlik Engeli / Hata</h2>
          <p className="text-slate-400 text-sm leading-relaxed mb-6 whitespace-pre-line">{error}</p>
          <div className="text-xs text-slate-500 italic">Güvenlik nedeniyle bu sınav linki pasif durumdadır.</div>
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
            Bu sınav yuksek güvenlik kontrolleri (tam ekran zorunlulugu, pencere takibi vb.) icerdiginden dolayı mobil cihazlarda veya kucuk ekranlarda gercekleytirilemez. Lutfen sınava bir masaustu veya dizustu bilgisayardan giriy yapınız.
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
            <p className="text-slate-400 text-xs">Sınav Süresi: <span className="text-indigo-400 font-bold">{linkData.maxDuration} Dakika</span></p>
          </div>
        </div>

        {/* KVKK Metni */}
        <div className="bg-slate-950 border border-white/5 rounded-2xl p-6 mb-8 max-h-[300px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
          <div className="flex items-center gap-2 mb-4 text-indigo-400">
            <BookOpen className="w-4 h-4" />
            <h3 className="text-sm font-bold uppercase tracking-wider">6698 SAYILI KVKK UyARINCA ADAY AYDINLATMA METNİ</h3>
          </div>
          <div className="text-slate-400 text-xs leading-relaxed space-y-4">
            <p className="font-bold text-slate-300">1. Veri Sorumlusunun Kimliği</p>
            <p>
              6698 sayılı Kişisel Verilerin Korunması Kanunu (&quot;KVKK&quot;) kapsamında, kişisel verileriniz; veri sorumlusu sıfatıyla faaliyet gösteren ilgili işveren şirket, işe alım hizmeti alan kurum veya sınavı gerçekleştiren yetkili kuruluş (bundan sonra birlikte &quot;Veri Sorumlusu&quot; olarak anılacaktır) tarafından aşağıda açıklanan kapsamda işlenmektedir. Bu Aydınlatma Metni, Hiipota İnsan Kaynakları ve İşe Alım Platformu üzerinde yürütülen sınav, değerlendirme, ölçme ve yetkinlik analiz süreçlerinde işlenen kişisel verileriniz hakkında sizleri bilgilendirmek amacıyla hazırlanmıştır.
            </p>
            <p className="font-bold text-slate-300">2. İşlenen Kişisel Veriler</p>
            <p>
              Sınav ve değerlendirme süreçleri kapsamında aşağıdaki kişisel verileriniz işlenebilmektedir:<br/>
              <strong className="text-slate-300">Kimlik Bilgileri:</strong> Ad, Soyad, T.C. Kimlik Numarası, Doğum tarihi, Aday numarası veya çalışan sicil numarası.<br/>
              <strong className="text-slate-300">İletişim Bilgileri:</strong> Telefon numarası, E-posta adresi, Adres bilgileri.<br/>
              <strong className="text-slate-300">İşe Alım ve İK Verileri:</strong> Başvuru bilgileri, Pozisyon bilgileri, Özgeçmiş verileri, Eğitim ve mesleki yeterlilik bilgileri, Yetkinlik değerlendirme sonuçları.<br/>
              <strong className="text-slate-300">Sınav ve Değerlendirme Verileri:</strong> Verilen cevaplar, Sınav puanları, Başarı düzeyleri, Yetkinlik analiz sonuçları, Soru bazlı performans sonuçları, Değerlendirme raporları.<br/>
              <strong className="text-slate-300">İşlem Güvenliği ve Sistem Kayıtları:</strong> IP adresi, Oturum kayıtları, Tarayıcı bilgileri, İşletim sistemi bilgileri, Cihaz bilgileri, Sınava giriş/çıkış tarih/saat bilgileri, Sistem erişim kayıtları, Log kayıtları.<br/>
              <strong className="text-slate-300">Sınav Güvenliği (Dijital İzler):</strong> Sekme değiştirme bilgileri, Pencere odağı kaybı kayıtları, Tam ekran kullanım durumu, Fare hareketlerine ilişkin analiz verileri, Klavye kullanım kayıtları, Oturum süreleri, Şüpheli işlem/kopya tespit teknik verileri.<br/>
              <strong className="text-slate-300">Görsel ve İşitsel Veriler:</strong> Kamera görüntüsü, Fotoğraf, Ses kaydı, Kimlik doğrulama amaçlı kayıtlar (gerekli durumlarda).
            </p>
            <p className="font-bold text-slate-300">3. Kişisel Verilerin İşlenme Amaçları</p>
            <p>
              Kişisel verileriniz; işe alım süreçlerinin yürütülmesi, aday değerlendirme, çalışan yetkinlik ölçümü, sınav organizasyonlarının raporlanması, kurumsal eğitim planlanması, sınav güvenliğinin sağlanması, kopya/usulsüzlük gibi girişimlerin önlenmesi, hukuki yükümlülüklerin yerine getirilmesi, yetkili kurum taleplerinin karşılanması ve olası uyuşmazlıkların çözümü amaçlarıyla işlenmektedir.
            </p>
            <p className="font-bold text-slate-300">4. Toplanma Yöntemi ve Hukuki Sebebi</p>
            <p>
              Kişisel verileriniz; online sınav platformu, elektronik formlar ve kamera/kimlik sistemleri aracılığıyla toplanmaktadır.<br/>
              İşleme şartları; KVKK Madde 5/2-c (Sözleşmenin ifası), Madde 5/2-f (Meşru menfaat), Madde 5/2-ç (Hukuki yükümlülük) ve Madde 5/2-e (Bir hakkın tesisi) kapsamında yürütülür. Bu kapsama girmeyen faaliyetler için açık rızanız alınır.
            </p>
            <p className="font-bold text-slate-300">5. Kişisel Verilerin Aktarılması</p>
            <p>
              Verileriniz, KVKK 8. ve 9. maddeleri kapsamında; işveren şirketlere, İK yetkililerine, BT hizmet sağlayıcılarına ve yetkili kamu kurumlarına aktarılabilecektir. Bulut bilişim ve altyapı hizmetlerinin yurtdışında bulunması halinde, verileriniz KVKK&apos;nın 9. maddesindeki güvenceler sağlanarak ve gerektiğinde açık rızanız alınarak yurtdışına aktarılabilecektir.
            </p>
            <p className="font-bold text-slate-300">6. Saklanma Süresi ve Haklarınız</p>
            <p>
              Verileriniz, süreçlerin gerektirdiği ve yasal zaman aşımı süreleri (en fazla 10 yıla kadar) boyunca saklanacak ve sonrasında yok edilecektir. KVKK Madde 11 uyarınca; verileriniz hakkında bilgi talep etme, düzeltme, silme ve aleyhinize çıkan sonuçlara itiraz etme haklarına sahipsiniz.
            </p>
            <div className="bg-indigo-950/30 p-4 rounded-xl border border-indigo-500/10 mt-4">
              <p className="font-bold text-indigo-400 mb-2">AÇIK RIZA BEYANI</p>
              <p className="text-slate-300 italic text-xs leading-relaxed">
                Yukarıda yer alan Kişisel Verilerin Korunması ve Aydınlatma Metni&apos;ni okuduğumu ve anladığımı; kimlik bilgilerimin, iletişim bilgilerimin, sınav ve değerlendirme verilerimin, log ve dijital iz kayıtlarımın, sınav sonuçlarımın işe alım, değerlendirme, güvenlik ve raporlama süreçleri kapsamında işlenmesine; ayrıca hizmetin sunulabilmesi amacıyla veri barındırma, bulut altyapı hizmet sağlayıcıları kullanılması halinde KVKK&apos;nın 8. ve 9. maddelerine uygun şekilde yurtiçinde ve gerektiğinde yurtdışında aktarılmasına özgür irademle açık rıza verdiğimi aşağıdaki kutucuğu işaretleyerek kabul ve beyan ederim.
              </p>
            </div>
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
              Yukarıda yer alan KVKK Aydınlatma Metni&apos;ni ve Açık Rıza Beyanı&apos;nı okuduğumu; sınav güvenlik kurallarını (tam ekran, kopyalama engeli vb.) kabul ettiğimi ve kişisel verilerimin belirtilen şartlarda işlenmesine/aktarılmasına onay verdiğimi kabul ve beyan ederim.
            </div>
          </label>
        </div>

        {/* Kişisel Bilgiler Formu - Sadece KVKK kabul edildiginde belirsin */}
        {kvkkChecked && (
          <div className="mb-8 p-6 bg-slate-950 border border-white/5 rounded-2xl space-y-4">
            <h3 className="text-sm font-bold text-indigo-400">Kişisel Bilgileriniz</h3>
            <p className="text-slate-400 text-xs">Sınav sonucunuzun ve KVKK onay belgenizin iletilebilmesi için lütfen bilgilerinizi dogru giriniz.</p>
            
            <div className="space-y-2">
              <label className="text-xs text-slate-400 block font-semibold">Adı Soyadı</label>
              <input 
                type="text" 
                placeholder="Orn: Ahmet Yılmaz"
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
          Sınava Başla
        </button>
      </div>
    </div>
  );
}
