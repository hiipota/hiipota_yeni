import { MENU_DEFINITIONS } from "@/lib/menu-definitions";

export type MailModuleDef = {
  id: string;
  label: string;
  description: string;
  /** Ayarlar menüsünde modül aktif olmalı mı (null = her zaman) */
  moduleKey: string | null;
  accent: string;
};

/** Mail Stüdyosu modül listesi — sidebar menüsündeki iş modülleri + sistem */
export const MAIL_MODULE_REGISTRY: MailModuleDef[] = [
  { id: "leave", label: "İzin Yönetimi", description: "İzin talep, onay, iptal ve hatırlatma mailleri", moduleKey: "leave", accent: "#059669" },
  { id: "expense", label: "Masraf Yönetimi", description: "Masraf talebi, onay ve ödeme süreci bildirimleri", moduleKey: "expense", accent: "#d97706" },
  { id: "overtime", label: "Fazla Mesai", description: "Fazla mesai talep ve onay bildirimleri (4857 uyumlu)", moduleKey: "overtime", accent: "#ea580c" },
  { id: "assets", label: "Zimmet Yönetimi", description: "Zimmet teslim, iade ve envanter bildirimleri", moduleKey: "assets", accent: "#7c3aed" },
  { id: "employees", label: "Personel Yönetimi", description: "Personel kayıt, güncelleme ve evrak bildirimleri", moduleKey: "employees", accent: "#2563eb" },
  { id: "announcements", label: "Duyurular", description: "Kurumsal duyuru ve okundu hatırlatmaları", moduleKey: "announcements", accent: "#0891b2" },
  { id: "movements", label: "Personel Hareketleri", description: "Transfer, görev değişikliği ve lokasyon bildirimleri", moduleKey: "movements", accent: "#4f46e5" },
  { id: "fleet", label: "Filo Yönetimi", description: "Araç tahsis, bakım ve iade bildirimleri", moduleKey: "fleet", accent: "#0d9488" },
  { id: "visitors", label: "Ziyaretçi Yönetimi", description: "Ziyaretçi davet, giriş-çıkış ve güvenlik bildirimleri", moduleKey: "visitors", accent: "#6366f1" },
  { id: "surveys", label: "Çalışan Memnuniyeti", description: "Anket davet ve hatırlatma mailleri", moduleKey: "surveys", accent: "#8b5cf6" },
  { id: "crm", label: "CRM", description: "Müşteri takip, teklif ve randevu bildirimleri", moduleKey: "crm", accent: "#0284c7" },
  { id: "compliance", label: "Hukuki Uyum", description: "Uyum eğitimi, politika ve denetim bildirimleri", moduleKey: "compliance", accent: "#b45309" },
  { id: "approvals", label: "Onay Merkezi", description: "Genel onay akışı bildirimleri", moduleKey: "approvals", accent: "#4338ca" },
  { id: "onboarding", label: "Evrak / Onboarding", description: "İşe giriş evrakları ve eksik belge hatırlatmaları", moduleKey: "onboarding_settings", accent: "#059669" },
  { id: "training_needs", label: "Eğitim İhtiyaçları", description: "Eğitim talep ve planlama bildirimleri", moduleKey: "training_needs", accent: "#7c2d12" },
  { id: "performance360", label: "360 Performans", description: "Değerlendirme davet ve hatırlatma mailleri", moduleKey: "performance360", accent: "#be185d" },
  { id: "performance", label: "Performans", description: "Hedef, değerlendirme ve geri bildirim mailleri", moduleKey: "performance", accent: "#db2777" },
  { id: "marketplace", label: "Pazar Yeri", description: "Sipariş, onay ve teslimat bildirimleri", moduleKey: "marketplace", accent: "#16a34a" },
  { id: "tickets", label: "Talepler (Destek)", description: "Destek talebi açılış, atama ve kapanış mailleri", moduleKey: "tickets", accent: "#475569" },
  { id: "exams", label: "Sınav Modülü", description: "Sınav davet, sonuç ve hatırlatma mailleri", moduleKey: "exams", accent: "#7e22ce" },
  { id: "meetings", label: "Toplantılar", description: "Toplantı davet, güncelleme ve iptal bildirimleri", moduleKey: "meetings", accent: "#0369a1" },
  { id: "procedures", label: "Prosedürler", description: "Prosedür yayın ve okuma onayı bildirimleri", moduleKey: "procedures", accent: "#57534e" },
  { id: "bank", label: "Banka / Kart", description: "Kart limit, harcama ve onay bildirimleri", moduleKey: "bank", accent: "#1d4ed8" },
  { id: "projects", label: "Proje Yönetimi", description: "Görev atama, milestone ve proje bildirimleri", moduleKey: "projects", accent: "#0f766e" },
  { id: "workflows", label: "İş Akışları", description: "Özel iş akışı adım bildirimleri", moduleKey: "workflows", accent: "#6d28d9" },
  { id: "discipline", label: "Disiplin & İhbar", description: "Disiplin süreci ve gizli ihbar bildirimleri", moduleKey: "discipline", accent: "#991b1b" },
  { id: "cma", label: "CMA Anketleri", description: "CMA anket davet ve hatırlatmaları", moduleKey: "cma", accent: "#ca8a04" },
  { id: "auth", label: "Hesap & Güvenlik", description: "Şifre sıfırlama, hoş geldiniz ve 2FA mailleri", moduleKey: null, accent: "#334155" },
];

export function getMailModuleDef(moduleId: string): MailModuleDef | undefined {
  return MAIL_MODULE_REGISTRY.find((m) => m.id === moduleId);
}

export function isMailModuleVisible(
  moduleId: string,
  activeModules: string[],
  isSuperAdmin: boolean
): boolean {
  const def = getMailModuleDef(moduleId);
  if (!def) return false;
  if (isSuperAdmin) return true;
  if (!def.moduleKey) return true;
  const menuDef = MENU_DEFINITIONS[def.moduleKey] ?? MENU_DEFINITIONS[def.moduleKey.replace(/-/g, "_")];
  if (menuDef?.isCore) return true;
  const key = def.moduleKey.replace(/_/g, "-");
  return activeModules.some(
    (m) => m === def.moduleKey || m.replace(/_/g, "-") === key
  );
}

export function listVisibleMailModules(
  activeModules: string[],
  isSuperAdmin: boolean
): MailModuleDef[] {
  return MAIL_MODULE_REGISTRY.filter((m) =>
    isMailModuleVisible(m.id, activeModules, isSuperAdmin)
  );
}
