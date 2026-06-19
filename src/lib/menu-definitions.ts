import { 
  LayoutDashboard, Users, Briefcase, BarChart3, Zap, ClipboardCheck, 
  Megaphone, Wallet, CreditCard, ShieldCheck, Clock, CalendarDays, 
  Car, Users2, ClipboardList, Settings, Kanban, PieChart, Database, 
  Shield, BarChart, Activity, Building2, BrainCircuit, Package, Brain,
  FileText, FileCheck, Palmtree, Radar, ArrowLeftRight, Timer, UserCheck, Handshake, ShoppingBasket, ShieldAlert, AlertTriangle, BookOpen, Video, GraduationCap
, Gamepad2, GitBranch, ListTodo, Receipt
} from "lucide-react";

export const MENU_DEFINITIONS: Record<string, any> = {
  dashboard: { name: "Dashboard", href: "/panel", icon: LayoutDashboard, isCore: true },
  employees: { name: "Personel Yönetimi", href: "/panel/employees", icon: Users, isCore: true },
  onboarding_settings: { name: "Evrak Şablonları", href: "/panel/onboarding/settings", icon: FileText, isCore: false },
  onboarding_tracking: { name: "Evrak Takibi", href: "/panel/onboarding/tracking", icon: FileCheck, isCore: false },
  leave: { name: "İzin Yönetimi", href: "/panel/leave", icon: Palmtree, isCore: true },
  performance: { name: "Performans", href: "/panel/performance", icon: BarChart3, isCore: false },
  performance360: { name: "360° Değerlendirme", href: "/panel/performance/360", icon: Radar, isCore: false },
  assets: { name: "Zimmet Yönetimi", href: "/panel/assets", icon: Package, isCore: false },
  announcements: { name: "Duyurular", href: "/panel/announcements", icon: Megaphone, isCore: false },
  expense: { name: "Masraf Yönetimi", href: "/panel/expense", icon: Wallet, isCore: false },
  bank: { name: "Banka/Kart", href: "/panel/bank", icon: CreditCard, isCore: false },
  compliance: { name: "Hukuki Uyum", href: "/panel/compliance", icon: ShieldCheck, isCore: false },
  approvals: { name: "Onay Bekleyenler", href: "/panel/approvals", icon: Clock, isCore: true },
  movements: { name: "Personel Hareketleri", href: "/panel/movements", icon: ArrowLeftRight, isCore: false },
  overtime: { name: "Fazla Mesai", href: "/panel/overtime", icon: Timer, isCore: false },
  fleet: { name: "Filo Yönetimi", href: "/panel/fleet", icon: Car, isCore: false },
  tickets: { name: "Talepler", href: "/panel/tickets", icon: ClipboardList, isCore: true },
  projects: { name: "Proje Yönetimi", href: "/panel/projects", icon: Kanban, isCore: false },
  visitors: { name: "Ziyaretçi Yönetimi", href: "/panel/visitors", icon: UserCheck, isCore: true },
  reports: { name: "Raporlar", href: "/panel/reports", icon: PieChart, isCore: true },
  surveys: { name: "Çalışan Memnuniyeti Anketi", href: "/panel/surveys", icon: Brain, isCore: false },
  marketplace: { name: "Pazar Yeri Sepeti", href: "/panel/marketplace", icon: ShoppingBasket, isCore: false },
  crm: { name: "Müşteri İlişkileri Yönetimi CRM", href: "/panel/crm", icon: Handshake, isCore: false },
  exams: { name: "Sınav Modülü", href: "/panel/exams", icon: ClipboardCheck, isCore: false },
  security: { name: "Kara Kutu (Güvenlik)", href: "/panel/security", icon: ShieldAlert, isCore: true },
  discipline: { name: "Disiplin & İhbar", href: "/panel/discipline", icon: AlertTriangle, isCore: true },
  procedures: { name: "Prosedürler", href: "/panel/procedures", icon: BookOpen, isCore: false },
  meetings: { name: "Toplantılar", href: "/panel/meetings", icon: Video, isCore: false },
  "training-needs": { name: "Eğitim İhtiyaç Analizi", href: "/panel/training-needs", icon: GraduationCap, isCore: false },
  game: { name: "Oyunlaştırma", href: "/panel/game", icon: Gamepad2, isCore: false },
  workflows: { name: "İş Akışları", href: "/panel/workflows", icon: GitBranch, isCore: false },
  cma: { name: "CMA Anketleri", href: "/panel/cma", icon: ListTodo, isCore: false },
  billing: { name: "Abonelik ve Ödeme", href: "/panel/billing", icon: Receipt, isCore: false },
};

export const TOGGLEABLE_MODULES = Object.entries(MENU_DEFINITIONS)
  .filter(([_, def]) => !def.isCore)
  .map(([id, def]) => ({ id, name: def.name }));
