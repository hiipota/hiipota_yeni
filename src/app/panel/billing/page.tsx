"use client";

import { useState, useEffect } from "react";
import { 
  CreditCard, ShieldCheck, Zap, Users, Calendar, ArrowUpRight, 
  CheckCircle2, AlertCircle, Loader2, FileText, Download, TrendingUp, Crown,
  Package, Database, Check, PhoneCall, PenTool, Edit3, Save, X, Clock
} from "lucide-react";
import { clsx } from "clsx";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";

// FAQs Data
const FAQS = [
  { q: "Hiipota'ya geçtiğimizde verilerimizin güvenliği nasıl sağlanıyor?", a: "Verileriniz dünya standartlarında  (ISO 27001 uyumlu) şifrelenmiş sunucularda barındırılmaktadır. KVKK ve GDPR süreçlerine tam uyumlu altyapımız sayesinde hiçbir veriniz üçüncü şahıslarla paylaşılmaz, her şirketin veritabanı yalıtılmıştır." },
  { q: "Kullanıcı sayımız artarsa sisteme anında entegre edebilir miyiz?", a: "Kesinlikle. Sistemimiz tamamen bulut tabanlı ve ölçeklenebilirdir. Çalışan sayınız 50'den 5000'e çıksa bile altyapımız anında uyum sağlar." },
  { q: "Sadece ihtiyacımız olan modülleri satın alabilir miyiz?", a: "Evet, modüler yapımız sayesinde kullanmayacağınız özellikler için ödeme yapmazsınız." },
  { q: "Kendi şirket politikalarımıza göre özelleştirme yapabiliyor muyuz?", a: "Hiipota, şirketinizin eşsiz DNA'sına uyum sağlamak üzere tasarlandı. Dinamik kural motorumuz sayesinde her şeyi yönetmeliğinize birebir uyarlayabilirsiniz." },
  { q: "Kurulum ve eski verilerimizi taşıma süreci ne kadar sürüyor?", a: "Gelişmiş 'Toplu İçe Aktarım' araçlarımız sayesinde mevcut verilerinizi saatler içerisinde sisteme taşıyoruz." },
  { q: "Çalışanlarımız sistemi kolayca kullanabilecek mi?", a: "Kullanıcı arayüzümüz 'sıfır eğitim' prensibiyle tasarlandı. Çalışanlarınız sosyal medya kullanır gibi sezgisel olarak her şeyi bulabilir." },
  { q: "Teknik destek kapsamınız nedir?", a: "Paketlerimize göre 7/24 veya mesai saatleri içerisinde Canlı Destek ve özel müşteri temsilcisi (CSM) sunuyoruz." },
  { q: "Sözleşme iptali durumunda verilerimizi geri alabiliyor muyuz?", a: "Veri tamamen size aittir. Ayrılma durumunda verilerinizi saniyeler içinde dışa aktarabilirsiniz." },
  { q: "Mevcut kullandığımız diğer yazılımlarla entegre çalışır mı?", a: "Gelişmiş REST API ve Webhook altyapımız sayesinde diğer sistemlerle kolayca haberleşir." },
  { q: "Abonelik planımızı yıl ortasında yükseltebilir miyiz?", a: "Dilediğiniz zaman üst planlara geçiş yapabilirsiniz. Sadece kalan gün üzerinden fiyat farkı hesaplanır." },
  { q: "Çok şubeli / çok lokasyonlu şirket yapılarını destekliyor mu?", a: "Evet. şirket içi hiyerarşi ve lokasyon bazlı limitsiz kırılım oluşturabilirsiniz." },
  { q: "Ödeme seçenekleriniz nelerdir? Yıllık ödemede avantaj var mı?", a: "Kredi kartı veya EFT ile ödeme yapabilirsiniz. Yıllık ödemelerde 2 aya varan indirim sunmaktayız." },
  { q: "Uygulamada Türkçe haricinde dil desteği bulunuyor mu?", a: "Çok uluslu şirketler için çoklu dil (Multi-language) desteğine sahibiz." },
  { q: "Sisteme eklenen yeni özellikler için ekstra ücret ödeyecek miyiz?", a: "Hayır. Bulut tabanlı modelimizin avantajı gereği tüm güncellemeler ücretsizdir." },
  { q: "Yöneticiler için özel raporlama ekranları yeterli mi?", a: "Yöneticiler tüm şirket verilerini interaktif grafiklerle anlık izleyebilir." },
  { q: "Sunucu kesintisi yaşar mıyız? Çalışma garantiniz nedir?", a: "%99.9 Uptime garantisi veriyoruz. Yedekli altyapımız arızalarda saniyeler içinde devreye girer." },
  { q: "Sistem sadece bilgisayardan mı kullanılıyor?", a: "Hiipota tüm cihazlarla (mobil, tablet, masaüstü) tam uyumlu, Responsive bir yapıdadır." },
  { q: "Açık kaynaklı sistemlere göre Hiipota'nın avantajı nedir?", a: "Bakım, güvenlik ve sunucu maliyetlerinden kurtulursunuz. Tüm teknik yük bizim omuzlarımızdadır." },
  { q: "Bordro süreçlerini de buradan yürütebilir miyim?", a: "Sistem puantaj oluşturur, bunu dilediğiniz resmi bordro yazılımına aktarabilirsiniz." },
  { q: "Özel fiyat teklifimizin süresi dolduğunda ne olacak?", a: "Bu 7 günlük inceleme süresi dolduğunda sayfa kapanır. Abonelik için satış ekibimizle iletişime geçebilirsiniz." }
];

const DEFAULT_PLANS = [
  { name: "Starter", price: "₺1.200", desc: "Küçük ekipler için temel İK araçları.", features: ["50 Personel Limiti", "Temel İzin Yönetimi", "E-posta Bildirimleri"] },
  { name: "Professional", price: "₺3.500", desc: "Büyüyen şirketler için akıllı otomasyon.", features: ["250 Personel Limiti", "ATS ve İşe Alım", "AI Hiipota Asistan", "Gelişmiş Raporlama"] },
  { name: "Enterprise", price: "Özel", desc: "Büyük organizasyonlar için tam özelleştirme.", features: ["Sınırsız Personel", "360 Performans", "API Erişimi", "7/24 Destek"] }
];

export default function BillingPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [tenantSettings, setTenantSettings] = useState<any>(null);
  
  const [plans, setPlans] = useState(DEFAULT_PLANS);
  const [customText, setCustomText] = useState("Hiipota'ya Hoş Geldiniz! Şirketinize özel hazırlanan abonelik planlarını ve detayları aşağıdan inceleyebilirsiniz.");
  
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState("");
  const [editPlans, setEditPlans] = useState(DEFAULT_PLANS);

  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const isSuperAdmin = (session?.user as any)?.role === "SUPER_ADMIN";
  const tenantId = (session?.user as any)?.tenantId;

  useEffect(() => {
    fetchTenant();
  }, [tenantId, isSuperAdmin]);

  const fetchTenant = async () => {
    if (!tenantId && !isSuperAdmin) {
      setLoading(false);
      return;
    }
    
    const fetchId = tenantId || (session?.user as any)?.id; 
    try {
      const res = await fetch("/api/admin/tenants?id=" + fetchId);
      if (res.ok) {
        const json = await res.json();
        if (json.tenants && json.tenants.length > 0) {
          const tenant = json.tenants[0];
          let settings: any = {};
          try { settings = JSON.parse(tenant.settingsJson || "{}"); } catch(e){}
          setTenantSettings(settings);
          
          if (!isSuperAdmin) {
            if (!settings.billingVisibleUntil || new Date(settings.billingVisibleUntil) < new Date()) {
              router.push("/panel");
              return;
            }
          }
          
          if (settings.billingCustomText) setCustomText(settings.billingCustomText);
          if (settings.billingCustomPlans) setPlans(settings.billingCustomPlans);
        }
      }
    } catch(e) {}
    setLoading(false);
  };

  const calculateTimeLeft = () => {
    if (!tenantSettings?.billingVisibleUntil) return null;
    const difference = +new Date(tenantSettings.billingVisibleUntil) - +new Date();
    if (difference <= 0) return "Süresi Doldu";
    const d = Math.floor(difference / (1000 * 60 * 60 * 24));
    const h = Math.floor((difference / (1000 * 60 * 60)) % 24);
    return `${d} Gün ${h} Saat`;
  };

  const handleSaveSettings = async () => {
    const toastId = toast.loading("Kaydediliyor...");
    try {
      const targetId = isSuperAdmin && !tenantId ? prompt("Lütfen güncellenecek Tenant ID'yi girin (Boş bırakırsanız global olmaz)") : tenantId;
      if (!targetId) {
        toast.dismiss(toastId);
        return;
      }
      const res = await fetch("/api/admin/tenants/billing-visibility", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          tenantId: targetId, 
          action: "update", 
          customText: editText,
          customPlans: editPlans
        })
      });
      if (res.ok) {
        toast.success("Başarıyla kaydedildi!", { id: toastId });
        setCustomText(editText);
        setPlans(editPlans);
        setIsEditing(false);
      } else {
        toast.error("Hata oluştu", { id: toastId });
      }
    } catch (e) {
      toast.error("Hata oluştu", { id: toastId });
    }
  };

  const startEdit = () => {
    setEditText(customText);
    setEditPlans([...plans]);
    setIsEditing(true);
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
      <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
      <p className="text-slate-400 font-black uppercase tracking-widest text-[10px]">Lütfen Bekleyin...</p>
    </div>
  );

  return (
    <div className="space-y-12 pb-20 max-w-6xl mx-auto animate-in fade-in duration-500">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 p-10 md:p-14 shadow-2xl mt-4">
        <div className="absolute top-0 right-0 p-6 flex flex-col items-end gap-3 z-20">
          {isSuperAdmin && (
            <button onClick={isEditing ? () => setIsEditing(false) : startEdit} className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2">
              {isEditing ? <><X className="w-4 h-4"/> İptal</> : <><Edit3 className="w-4 h-4"/> Düzenle</>}
            </button>
          )}
          {tenantSettings?.billingVisibleUntil && (
            <div className="bg-rose-500/90 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-rose-500/20 backdrop-blur-sm animate-pulse">
              <Clock className="w-4 h-4" />
              Teklif Süresi: {calculateTimeLeft()}
            </div>
          )}
        </div>

        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 text-indigo-200 text-xs font-black uppercase tracking-widest mb-6">
            <Crown className="w-4 h-4" /> Size Özel Teklif
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight mb-6 leading-tight">
            İşletmenizi bir üst seviyeye taşıyın.
          </h1>
          
          {isEditing ? (
            <textarea 
              value={editText}
              onChange={e => setEditText(e.target.value)}
              className="w-full bg-white/5 border border-white/20 text-white p-4 rounded-xl text-lg font-medium outline-none focus:border-indigo-400 min-h-[120px]"
            />
          ) : (
            <p className="text-lg text-indigo-100/80 font-medium leading-relaxed max-w-2xl whitespace-pre-wrap">
              {customText}
            </p>
          )}

          <div className="mt-10 flex flex-wrap gap-4">
            <button className="px-8 py-4 bg-white hover:bg-slate-50 text-indigo-900 rounded-2xl font-black text-sm uppercase tracking-wider transition-all shadow-xl shadow-white/10 flex items-center gap-2">
              <PhoneCall className="w-5 h-5" /> Bizi Arayın / Toplantı Ayarla
            </button>
            <button className="px-8 py-4 bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/30 text-white rounded-2xl font-black text-sm uppercase tracking-wider transition-all flex items-center gap-2">
              <Download className="w-5 h-5" /> Teklifi PDF İndir
            </button>
          </div>
        </div>
        
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-indigo-500/30 blur-[100px] rounded-full pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-emerald-500/20 blur-[100px] rounded-full pointer-events-none" />
      </div>

      {isEditing && (
        <div className="bg-white p-6 rounded-2xl shadow-xl border border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-black text-slate-800">Planları Düzenle (Virgül ile özellikleri ayırın)</h3>
            <button onClick={handleSaveSettings} className="bg-indigo-600 hover:bg-indigo-700 transition-colors text-white px-4 py-2 rounded-xl flex items-center gap-2 font-bold text-xs"><Save className="w-4 h-4"/> Kaydet</button>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {editPlans.map((plan, i) => (
              <div key={i} className="p-4 border rounded-xl space-y-3 bg-slate-50">
                <input className="w-full p-2 text-sm font-bold border rounded outline-none focus:border-indigo-400" value={plan.name} onChange={e => {const np=[...editPlans]; np[i].name=e.target.value; setEditPlans(np);}} placeholder="Plan Adı" />
                <input className="w-full p-2 text-sm border rounded outline-none focus:border-indigo-400" value={plan.price} onChange={e => {const np=[...editPlans]; np[i].price=e.target.value; setEditPlans(np);}} placeholder="Fiyat" />
                <textarea className="w-full p-2 text-xs border rounded outline-none focus:border-indigo-400 min-h-[60px]" value={plan.desc} onChange={e => {const np=[...editPlans]; np[i].desc=e.target.value; setEditPlans(np);}} placeholder="Açıklama" />
                <textarea className="w-full p-2 text-xs border rounded outline-none focus:border-indigo-400 min-h-[80px]" value={plan.features.join(", ")} onChange={e => {const np=[...editPlans]; np[i].features=e.target.value.split(",").map(s=>s.trim()); setEditPlans(np);}} placeholder="Özellikler (virgülle ayırın)" />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-8 max-w-5xl mx-auto">
        {plans.map((plan: any, idx: number) => (
          <div key={idx} className={clsx(
            "relative p-8 rounded-3xl transition-all duration-300 hover:-translate-y-2 border",
            idx === 1 
              ? "bg-indigo-600 border-indigo-500 text-white shadow-2xl shadow-indigo-600/30 scale-105 z-10" 
              : "bg-white border-slate-200 text-slate-800 shadow-xl shadow-slate-200/50"
          )}>
            {idx === 1 && (
              <div className="absolute -top-4 inset-x-0 flex justify-center">
                <span className="bg-gradient-to-r from-amber-400 to-orange-500 text-white text-[10px] font-black uppercase tracking-widest px-4 py-1.5 rounded-full shadow-lg">
                  Önerilen
                </span>
              </div>
            )}
            
            <h3 className={clsx("text-xl font-black mb-2", idx===1 ? "text-white" : "text-slate-900")}>{plan.name}</h3>
            <p className={clsx("text-sm min-h-[40px]", idx===1 ? "text-indigo-100" : "text-slate-500")}>{plan.desc}</p>
            
            <div className="my-8">
              <span className="text-4xl font-black">{plan.price}</span>
              {plan.price !== "Özel" && <span className={clsx("text-sm font-medium ml-2", idx===1 ? "text-indigo-200" : "text-slate-400")}>/ ay</span>}
            </div>
            
            <ul className="space-y-4 mb-8">
              {plan.features.map((f: string, i: number) => (
                <li key={i} className="flex items-start gap-3 text-sm font-medium">
                  <CheckCircle2 className={clsx("w-5 h-5 shrink-0", idx===1 ? "text-emerald-400" : "text-emerald-500")} />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            
            <button className={clsx(
              "w-full py-4 rounded-xl font-black text-sm uppercase tracking-wider transition-all",
              idx === 1 
                ? "bg-white text-indigo-600 hover:bg-slate-50" 
                : "bg-slate-900 text-white hover:bg-slate-800"
            )}>
              {idx === 2 ? "İletişime Geçin" : "Seç ve Başla"}
            </button>
          </div>
        ))}
      </div>

      <div className="max-w-4xl mx-auto pt-10">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-black text-slate-900">Sık Sorulan Sorular</h2>
          <p className="text-slate-500 mt-3 font-medium">Sistem hakkında aklınıza takılan her şeyi cevapladık.</p>
        </div>
        
        <div className="space-y-3">
          {FAQS.map((faq, i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-2xl overflow-hidden transition-all shadow-sm hover:shadow-md">
              <button 
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="w-full px-6 py-5 flex items-center justify-between text-left focus:outline-none"
              >
                <span className="font-bold text-slate-800 pr-8">{faq.q}</span>
                <div className={clsx("shrink-0 transition-transform duration-300", openFaq === i && "rotate-180")}>
                  <ArrowUpRight className="w-5 h-5 text-indigo-500" />
                </div>
              </button>
              <div className={clsx(
                "overflow-hidden transition-all duration-300",
                openFaq === i ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
              )}>
                <p className="px-6 pb-5 text-slate-600 font-medium leading-relaxed border-t border-slate-100 pt-4">
                  {faq.a}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
