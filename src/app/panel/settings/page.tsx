"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { CreditCard, Shield, MessageSquare, Mail, ShieldCheck, UserX, Settings, ChevronRight, Image, GripVertical, Calendar, Clock, Bot, Gift, Lock, Zap, Activity, Users } from "lucide-react";
import AiAssistantControlModal from "@/components/AiAssistantControlModal";
import { useState, useEffect } from "react";
import { clsx } from "clsx";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";
import Magnetic from "@/components/animations/Magnetic";

const settingsItems = [
  {
    href: "/panel/settings/security",
    icon: Shield,
    title: "Güvenlik Ayarları",
    desc: "Hesap kilitleme, şifre politikası, deneme limiti",
    color: "blue",
    roles: ["SUPER_ADMIN", "COMPANY_ADMIN"],
  },
  
  {
    href: "/panel/settings/two-factor",
    icon: ShieldCheck,
    title: "İki Faktörlü Doğrulama",
    desc: "SMS veya e-posta ile 2FA yönetimi",
    color: "indigo",
    roles: ["SUPER_ADMIN", "COMPANY_ADMIN"],
  },
  {
    href: "/panel/settings/sms",
    icon: MessageSquare,
    title: "SMS Ayarları",
    desc: "Netgsm, Twilio, Vonage ve diğer SMS sağlayıcılar",
    color: "green",
    roles: ["SUPER_ADMIN", "COMPANY_ADMIN"],
  },
  {
    href: "/panel/settings/smtp",
    icon: Mail,
    title: "E-posta (SMTP) Ayarları",
    desc: "Mail sunucusu, şablon ve gönderim yapılandırması",
    color: "sky",
    roles: ["SUPER_ADMIN", "COMPANY_ADMIN"],
  },
  {
    href: "/panel/settings/logo",
    icon: Image,
    title: "Şirket Logosu",
    desc: "Şirket logosunu yükleyin veya güncelleyin",
    color: "purple",
    roles: ["SUPER_ADMIN", "COMPANY_ADMIN"],
  },
  {
    href: "/panel/settings/loader-config",
    icon: Zap,
    title: "Yükleyici Animasyonu",
    desc: "Sayfa geçişlerindeki üst ilerleme çubuğu simgesini yapılandırın",
    color: "amber",
    roles: ["SUPER_ADMIN", "COMPANY_ADMIN"],
  },
  {
    href: "/panel/settings/menu-order",
    icon: GripVertical,
    title: "Menü Sırası",
    desc: "Sidebar menü öğelerinin sırasını özelleştirin",
    color: "amber",
    roles: ["SUPER_ADMIN", "COMPANY_ADMIN"],
  },
  {
    href: "/panel/settings/locked-users",
    icon: UserX,
    title: "Kilitli Kullanıcılar",
    desc: "Kilitli hesapları görüntüle ve kilidi kaldır",
    color: "red",
    roles: ["SUPER_ADMIN", "COMPANY_ADMIN"],
  },
  {
    href: "/panel/overtime/settings",
    icon: Clock,
    title: "Fazla Mesai Ayarları",
    desc: "Yasal limitler, katsayılar ve ERP entegrasyon yapılandırması",
    color: "blue",
    roles: ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"],
  },
  {
    href: "/panel/settings/birthday-notifications",
    icon: Gift,
    title: "Doğum Günü & Yıldönümü Bildirimleri",
    desc: "SMS ve e-posta ile otomatik kutlama bildirimleri",
    color: "purple",
    roles: ["SUPER_ADMIN", "COMPANY_ADMIN"],
  },
  {
    href: "/panel/settings/ai",
    icon: Bot,
    title: "Yapay Zeka (AI) Ayarları",
    desc: "Şirket özel yapay zeka yapılandırması ve API yönetimi",
    color: "indigo",
    roles: ["SUPER_ADMIN", "COMPANY_ADMIN"],
  },
];


const colorMap: Record<string, string> = {
  blue: "bg-blue-50 text-blue-600",
  indigo: "bg-indigo-50 text-indigo-600",
  green: "bg-green-50 text-green-600",
  sky: "bg-sky-50 text-sky-600",
  red: "bg-red-50 text-red-600",
  purple: "bg-purple-50 text-purple-600",
  amber: "bg-amber-50 text-amber-600",
};


export default function SettingsPage() {
  const { data: session } = useSession();
  const [tenantData, setTenantData] = useState<{ name: string; licenseEnd: string | null; settingsJson?: string } | null>(null);
  const role = session?.user?.role ?? "";
  const isCompanyAdmin = role === "COMPANY_ADMIN";
  const isSuperAdmin = role === "SUPER_ADMIN";
  const [showAiControl, setShowAiControl] = useState(false);

  useEffect(() => {
    if (isCompanyAdmin) {
      fetch("/api/tenant/me")
        .then(r => r.json())
        .then(data => setTenantData(data))
        .catch(err => console.error(err));
    }
  }, [isCompanyAdmin]);

  // Yetkisiz personele kapalı
  
  // Abonelik Yetkisi Kontrolu
  let isBillingVisible = false;
  if (tenantData && tenantData.settingsJson) {
    try {
      const settings = JSON.parse(tenantData.settingsJson);
      if (settings.billingVisibleUntil && new Date(settings.billingVisibleUntil) > new Date()) {
        isBillingVisible = true;
      }
    } catch(e) {}
  }

  if (role === "EMPLOYEE") {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-slate-400 gap-3">
        <Lock className="w-16 h-16 text-slate-200" />
        <h2 className="text-xl font-black text-slate-400 uppercase">Erişim Kısıtlı</h2>
        <p className="text-sm">Ayarlar sayfasına erişim yetkiniz bulunmamaktadır.</p>
      </div>
    );
  }

  const visible = settingsItems.filter((item) => item.roles.includes(role));

  if (visible.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-slate-400">
        <Settings className="w-12 h-12 mb-3 opacity-30" />
        <p>Bu sayfaya erişim yetkiniz yok.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="SİSTEM AYARLARI"
          subtitle="Güvenlik, bildirim ve entegrasyon yapılandırmalarını buradan yönetin. Tüm değişiklikler anında sisteme uygulanır."
          icon={<Settings className="w-6 h-6 text-indigo-500" />}
        />
      </div>

      <div id="module-stats" className="-mt-4">
        <DashboardStats 
          isSuperAdmin={isSuperAdmin}
          stats={[
            {
              id: 'security_score',
              title: 'Güvenlik Skoru',
              value: '%92',
              subtitle: 'Optimal Seviye',
              icon: <ShieldCheck className="w-5 h-5" />,
              colorClass: 'bg-emerald-600',
              detailType: 'table'
            },
            {
              id: 'active_integrations',
              title: 'Entegrasyonlar',
              value: 6,
              subtitle: 'Aktif Servis',
              icon: <Zap className="w-5 h-5" />,
              colorClass: 'bg-amber-500',
              detailType: 'table'
            },
            {
              id: 'license_status',
              title: 'Lisans Durumu',
              value: 'Premium',
              subtitle: 'v2.4.0',
              icon: <Lock className="w-5 h-5" />,
              colorClass: 'bg-indigo-600',
              detailType: 'table'
            },
            {
              id: 'system_uptime',
              title: 'Sistem Sağlığı',
              value: '%100',
              subtitle: 'Son 24 Saat',
              icon: <Activity className="w-5 h-5" />,
              colorClass: 'bg-blue-500',
              detailType: 'table'
            }
          ]}
        />
      </div>

      {showAiControl && <AiAssistantControlModal onClose={() => setShowAiControl(false)} />}

      {(isSuperAdmin || isCompanyAdmin) && (
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 hover:shadow-md transition-all group">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
              <Bot className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h3 className="font-black text-slate-800 uppercase italic">Hiipota AI Assistant Kontrol Paneli</h3>
              <p className="text-xs text-slate-500 font-medium">Yapay zeka asistanının yeteneklerini ve erişimini yapılandırın</p>
            </div>
          </div>
          <button 
            onClick={() => setShowAiControl(true)}
            className="w-full md:w-auto px-8 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 italic"
          >
            YÖNETİMİ AÇ
          </button>
        </div>
      )}

      {/* Şirket Admin Sözleşme Hatırlatması */}
      {isCompanyAdmin && tenantData?.licenseEnd && (
        <div className="bg-indigo-600 rounded-3xl p-6 text-white shadow-xl shadow-indigo-100 relative overflow-hidden group">
          <Calendar className="absolute top-0 right-0 w-32 h-32 -mr-8 -mt-8 opacity-10 group-hover:scale-110 transition-transform" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm border border-white/10">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-black text-indigo-100 uppercase tracking-widest">Sözleşme Bilgisi</p>
                <p className="text-lg font-black">{tenantData.name}</p>
              </div>
            </div>
            <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-md border border-white/10">
              <p className="text-sm font-medium leading-relaxed">
                Sözleşme yenileme tarihi <span className="font-black underline decoration-indigo-300 underline-offset-4">{new Date(tenantData.licenseEnd).toLocaleDateString("tr-TR")}</span>'dir. 
                <br />
                Kalan süre <span className="text-xl font-black text-amber-300 mx-1">
                  {Math.ceil((new Date(tenantData.licenseEnd).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))}
                </span> gündür.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visible.map((item, index) => {
          const Icon = item.icon;
          const colorClass = colorMap[item.color] ?? "bg-slate-50 text-slate-600";
          return (
            <Link
              key={item.href}
              href={item.href}
              className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md hover:border-gray-200 transition-all group flex items-center gap-4 animate-stagger-item"
              style={{ animationDelay: `${index * 80}ms` }}
            >
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${colorClass}`}>
                <Icon className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-slate-800 text-sm group-hover:text-blue-700 transition-colors">{item.title}</p>
                <p className="text-slate-500 text-xs mt-0.5 leading-relaxed">{item.desc}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all shrink-0" />
            </Link>
          );
        })}
      </div>
    
      {/* Abonelik ve Odeme */}
      {(isSuperAdmin || isBillingVisible) && (
        <div className="mt-8 p-6 rounded-3xl bg-gradient-to-br from-indigo-900 via-slate-800 to-indigo-950 border border-white/10 shadow-2xl relative overflow-hidden group">
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-14 h-14 rounded-xl bg-white/10 flex items-center justify-center border border-white/10 shadow-inner">
                <CreditCard className="w-7 h-7 text-indigo-300" />
              </div>
              <div>
                <h3 className="text-xl font-black text-white mb-1">Abonelik ve Ödeme</h3>
                <p className="text-indigo-200/80 text-sm font-medium">Size özel fiyat teklifini ve abonelik detaylarını inceleyin.</p>
              </div>
            </div>
            
            <Link 
              href="/panel/billing"
              className="px-6 py-3 bg-white hover:bg-indigo-50 text-indigo-900 rounded-xl font-black text-sm uppercase tracking-wider transition-all shadow-lg whitespace-nowrap"
            >
              İncele ve Başvur
            </Link>
          </div>
        </div>
      )}

    </div>

  );
}
