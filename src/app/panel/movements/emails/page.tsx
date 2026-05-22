import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Mail, CheckCircle2, AlertCircle, Clock, ArrowRight, UserCircle2, Building2 } from "lucide-react";

export default async function EmailSimulationPage() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    redirect("/panel/movements");
  }

  const emails = [
    {
      id: 1,
      type: "APPROVAL",
      subject: "ONAY BEKLİYOR: Personel İşe Giriş Süreci (Ahmet Yılmaz)",
      to: "otobus@gmail.com",
      title: "Yeni Süreç Onayı Bekleniyor",
      body: `Sayın Yöneticimiz,

Şirketimize yeni katılacak olan **Ahmet Yılmaz** için İşe Giriş Protokolü başlatılmıştır. 
Aşağıdaki sürecin ilerleyebilmesi için sizin onayınız beklenmektedir.

**Süreç Bilgileri:**
• **Personel:** Ahmet Yılmaz
• **Departman:** Yazılım Geliştirme
• **Madde:** Bilgisayar Kurulumu ve Donanım Tahsisi
• **Tarih:** ${new Date().toLocaleDateString('tr-TR')}

Lütfen ilgili süreci inceleyerek onay/red işlemini gerçekleştiriniz.`,
      actionText: "Sürece Git ve Onayla",
      color: "blue"
    },
    {
      id: 2,
      type: "EXECUTION",
      subject: "GÖREV ATANDI: Donanım Hazırlığı (Ahmet Yılmaz)",
      to: "otobus@gmail.com",
      title: "Yeni Görev Ataması",
      body: `Değerli Çalışma Arkadaşımız,

Ahmet Yılmaz'ın "İşe Giriş Protokolü" kapsamındaki **Bilgisayar Kurulumu ve Donanım Tahsisi** adımı ilgili yönetici tarafından onaylanmış olup, uygulama görevi size atanmıştır.

**Uygulayıcı Talimatı:**
Standart developer paketi hazırlanmalı (16GB RAM Laptop + 2. Monitör). Kurulumlar bitince zimmet tutanağı imzalatılmalıdır.

Görev tamamlandığında sistem üzerinden "Tamamlandı" olarak işaretlemeyi unutmayınız.`,
      actionText: "Görevi Görüntüle",
      color: "emerald"
    },
    {
      id: 3,
      type: "REMINDER",
      subject: "HATIRLATMA: Geciken Süreç Onayı",
      to: "otobus@gmail.com",
      title: "Geciken İşlem Hatırlatması",
      body: `Sayın Yöneticimiz,

Ahmet Yılmaz'a ait "İşe Giriş Protokolü" sürecindeki **Bilgisayar Kurulumu** adımı onayınız için 2 gündür beklemektedir.
Sürecin aksamaması adına lütfen ilgili kaydı kontrol ederek gerekli aksiyonu alınız.

Göstermiş olduğunuz hassasiyet için teşekkür ederiz.`,
      actionText: "Süreci Şimdi İncele",
      color: "amber"
    },
    {
      id: 4,
      type: "COMPLETED",
      subject: "BİLGİLENDİRME: Süreç Tamamlandı (Ahmet Yılmaz)",
      to: "otobus@gmail.com",
      title: "Süreç Başarıyla Tamamlandı",
      body: `Sayın İlgili,

Ahmet Yılmaz personeline ait "İşe Giriş Protokolü" kapsamındaki tüm adımlar (Onay ve Uygulama) başarıyla tamamlanmıştır.

Personelin tüm gereksinimleri eksiksiz olarak yerine getirilmiş olup, sistemde süreç "KAPANDI" olarak işaretlenmiştir.`,
      actionText: "Süreç Detaylarını İncele",
      color: "slate"
    }
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-20">
      <div className="flex items-center gap-4 mb-10">
        <div className="w-16 h-16 bg-indigo-600 rounded-3xl flex items-center justify-center text-white shadow-xl shadow-indigo-200">
          <Mail className="w-8 h-8" />
        </div>
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">E-Posta Simülasyon Merkezi</h1>
          <p className="text-sm font-bold text-slate-500 uppercase tracking-widest mt-1">SİSTEMİN GÖNDERDİĞİ KURUMSAL MAİL ÖRNEKLERİ</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-12">
        {emails.map(email => (
          <div key={email.id} className="bg-slate-100 rounded-[3rem] p-6 md:p-10 shadow-inner">
            <div className="flex items-center justify-between mb-6 px-4">
              <div className="flex items-center gap-3 text-sm font-bold text-slate-500">
                <span className="uppercase tracking-widest">Kime:</span>
                <span className="bg-white px-4 py-2 rounded-xl text-indigo-600 border border-slate-200 shadow-sm">{email.to}</span>
              </div>
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">
                Konu: <span className="text-slate-800">{email.subject}</span>
              </span>
            </div>

            {/* Email Body Simulation */}
            <div className="bg-white rounded-[2rem] shadow-xl overflow-hidden border border-slate-100 mx-auto max-w-3xl">
              {/* Email Header */}
              <div className="bg-slate-900 p-8 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-white font-black text-xl tracking-tight">Kurumsal Portal</span>
                </div>
              </div>
              
              {/* Email Content */}
              <div className="p-10">
                <h2 className="text-2xl font-black text-slate-900 mb-6 flex items-center gap-3">
                  {email.type === "APPROVAL" && <AlertCircle className="w-8 h-8 text-blue-500" />}
                  {email.type === "EXECUTION" && <ArrowRight className="w-8 h-8 text-emerald-500" />}
                  {email.type === "REMINDER" && <Clock className="w-8 h-8 text-amber-500" />}
                  {email.type === "COMPLETED" && <CheckCircle2 className="w-8 h-8 text-slate-500" />}
                  {email.title}
                </h2>
                
                <div className="text-slate-600 space-y-4 text-base leading-relaxed whitespace-pre-wrap">
                  {email.body}
                </div>

                <div className="mt-12 flex justify-center">
                  <button className="px-8 py-4 bg-indigo-600 text-white font-black uppercase tracking-widest text-sm rounded-2xl shadow-lg shadow-indigo-200 hover:scale-105 transition-all">
                    {email.actionText}
                  </button>
                </div>
              </div>

              {/* Email Footer */}
              <div className="bg-slate-50 p-6 text-center border-t border-slate-100">
                <p className="text-xs text-slate-400 font-medium">
                  Bu e-posta otomatik olarak oluşturulmuştur. Lütfen yanıtlamayınız.<br/>
                  Sistem Destek Merkezi
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
