import { 
  BarChart3, PieChart, TrendingUp, Activity, BookOpen, Bot, 
  GitCompare, Package, ShoppingCart, Megaphone, FolderTree, 
  ClipboardList, FileText, Users 
} from "lucide-react";

export const MODULE_META: any = {
  hr: { id: "hr", title: "İnsan Kaynakları", icon: Users, color: "indigo", bg: "bg-indigo-50", text: "text-indigo-600", border: "border-indigo-100", order: 1,
    reports: [
      { id: "hr_demographics", title: "Demografik Yapı Analizi", desc: "Yaş, cinsiyet, kıdem ve eğitim dağılımı görselleştirmeleri.", icon: PieChart },
      { id: "hr_turnover", title: "Personel Sirkülasyon Raporu", desc: "Giriş-çıkış oranları ve departman bazlı işten ayrılma analizleri.", icon: TrendingUp },
      { id: "sr_hr_system_guide", title: "İK Sistem Tanıtım Dosyası", desc: "İK süreçlerinin dijital yönetimi ve raporlama metodolojisi.", icon: BookOpen },
    ]
  },
  finance: { id: "finance", title: "Finans & Bütçe", icon: TrendingUp, color: "emerald", bg: "bg-emerald-50", text: "text-emerald-600", border: "border-emerald-100", order: 2,
    reports: [
      { id: "fin_cashflow", title: "Nakit Akış Öngörüsü", desc: "Aylık gelir-gider dengesi ve gelecek dönem projeksiyonları.", icon: Activity },
      { id: "fin_expenses", title: "Departman Bazlı Harcamalar", desc: "Bütçe kullanım oranları ve tasarruf odaklı maliyet dökümü.", icon: BarChart3 },
      { id: "sr_fin_system_guide", title: "Finans Sistem Tanıtım Dosyası", desc: "Mali kontrol, bütçe yönetimi ve finansal şeffaflık rehberi.", icon: BookOpen },
    ]
  },
  cma: { id: "cma", title: "Çalışan Memnuniyeti Anketi", icon: Bot, color: "purple", bg: "bg-purple-50", text: "text-purple-600", border: "border-purple-100", order: 3,
    reports: [
      { id: "sr_employee_sat", title: "Kurumsal Memnuniyet & Bağlılık Analizi", desc: "Anket sonuçlarına dayalı çalışan motivasyon ve kültür endeksi.", icon: PieChart },
      { id: "sr_cma_extra_questions", title: "Şirketlerin Sorduğu Ek Sorular", desc: "Şirket bazlı özel eklenen anket sorularının (soru, şirket, zaman) detaylı dökümü.", icon: FileText },
      { id: "sr_cma_system_guide", title: "ÇMA Sistem Tanıtım Dosyası", desc: "Modülün işleyişi, metodolojisi ve stratejik kullanım rehberi.", icon: BookOpen },
    ]
  },
  workflows: { id: "workflows", title: "Dijital Süreç & Akış", icon: GitCompare, color: "cyan", bg: "bg-cyan-50", text: "text-cyan-600", border: "border-cyan-100", order: 4,
    reports: [
      { id: "wf_status", title: "Süreç İzleme Raporu", desc: "Aktif iş akışlarının mevcut aşamaları ve darboğaz analizi.", icon: GitCompare },
      { id: "sr_wf_system_guide", title: "Süreç Tanıtım Dosyası", desc: "İş akış otomasyonu, onay mekanizmaları ve verimlilik kılavuzu.", icon: BookOpen },
    ]
  },
  assets: { id: "assets", title: "Varlık Yönetimi", icon: Package, color: "amber", bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-100", order: 5,
    reports: [
      { id: "asset_inventory", title: "Varlık Envanter Dökümü", desc: "Şirket demirbaşları ve zimmet durumları.", icon: ClipboardList },
      { id: "sr_assets_system_guide", title: "Varlık Tanıtım Dosyası", desc: "Demirbaş takip ve yönetim rehberi.", icon: BookOpen },
    ]
  },
  sales: { id: "sales", title: "Satış & Pazarlama", icon: ShoppingCart, color: "rose", bg: "bg-rose-50", text: "text-rose-600", border: "border-rose-100", order: 6,
    reports: [
      { id: "sales_pipeline", title: "Satış Hunisi Analizi", desc: "Potansiyel satışlar ve dönüşüm oranları.", icon: TrendingUp },
      { id: "sr_sales_system_guide", title: "Satış Tanıtım Dosyası", desc: "Satış süreçleri ve CRM entegrasyon kılavuzu.", icon: BookOpen },
    ]
  },
  announcements: { id: "announcements", title: "Duyuru & İletişim", icon: Megaphone, color: "blue", bg: "bg-blue-50", text: "text-blue-600", border: "border-blue-100", order: 7,
    reports: [
      { id: "announcement_stats", title: "Erişim İstatistikleri", desc: "Duyuruların okunma ve etkileşim oranları.", icon: Activity },
      { id: "sr_ann_system_guide", title: "İletişim Tanıtım Dosyası", desc: "Kurumsal iç iletişim yönetimi rehberi.", icon: BookOpen },
    ]
  },
  documents: { id: "documents", title: "Belge Yönetimi", icon: FolderTree, color: "slate", bg: "bg-slate-50", text: "text-slate-600", border: "border-slate-100", order: 8,
    reports: [
      { id: "doc_archive", title: "Arşiv Analizi", desc: "Belge kategorileri ve depolama istatistikleri.", icon: FileText },
      { id: "sr_doc_system_guide", title: "Belge Tanıtım Dosyası", desc: "Dijital arşivleme ve döküman yönetim rehberi.", icon: BookOpen },
    ]
  }
};
