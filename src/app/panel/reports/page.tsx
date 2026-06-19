"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { 
  BarChart3, PieChart, FileText, Download, Filter, 
  Search, ChevronRight, Loader2, GitCompare, 
  Users, Building2, Calendar, TrendingUp,
  LayoutDashboard, Settings, HelpCircle, Bot, Sparkles, BookOpen, Activity, X,
  ShieldCheck, Zap, Layers, Target, Info, Package, ShoppingCart, Briefcase, 
  Megaphone, FolderTree, ClipboardList, ArrowUp, ArrowDown, ArrowUpDown, RotateCcw
} from "lucide-react";
import { MODULE_META } from "./config";
import { 
  BarChart as ReBar, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, Cell
} from "recharts";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";

// ─── Sabitler ───
const CHART_COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#f43f5e", "#f59e0b", "#10b981", "#06b6d4"];

const getMockDataForReport = (reportId: string): any[] => {
  switch (reportId) {
    case "hr_demographics":
      return Array.from({ length: 25 }).map((_, i) => {
        const firstNames = ["Ahmet", "Mehmet", "Mustafa", "Ali", "Can", "Ayşe", "Fatma", "Zeynep", "Elif", "Merve"];
        const lastNames = ["Yılmaz", "Demir", "Kaya", "Şahin", "Çelik", "Aslan", "Öztürk", "Avcı", "Yıldız", "Kılıç"];
        const genders = ["Erkek", "Erkek", "Erkek", "Erkek", "Erkek", "Kadın", "Kadın", "Kadın", "Kadın", "Kadın"];
        const educations = ["Lisans", "Yüksek Lisans", "Doktora", "Önlisans", "Lise"];
        const depts = ["Yazılım", "Pazarlama", "Ar-Ge", "Finans", "Operasyon", "İnsan Kaynakları", "İdari İşler"];
        const fn = firstNames[i % firstNames.length];
        const ln = lastNames[(i + 3) % lastNames.length];
        const gender = genders[i % genders.length];
        return {
          "ID": `EMP-${100 + i}`,
          "Ad Soyad": `${fn} ${ln}`,
          "Cinsiyet": gender,
          "Yaş": 22 + (i * 37) % 28,
          "Eğitim Durumu": educations[i % educations.length],
          "Departman": depts[(i * 13) % depts.length],
          "Kıdem (Yıl)": 1 + (i * 7) % 15
        };
      });

    case "hr_turnover":
      return Array.from({ length: 12 }).map((_, i) => {
        const months = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
        const ins = [5, 8, 12, 6, 4, 7, 9, 3, 10, 8, 6, 5];
        const outs = [2, 4, 3, 5, 1, 3, 4, 2, 5, 4, 3, 2];
        const base = 140 + i * 2;
        const turnover = (((ins[i % 12] + outs[i % 12]) / 2) / base * 100).toFixed(2);
        return {
          "ID": `T-${10 + i}`,
          "Dönem": `${months[i % 12]} 2026`,
          "İşe Giriş": ins[i % 12],
          "İşten Çıkış": outs[i % 12],
          "Toplam Çalışan": base,
          "Turnover Oranı (%)": parseFloat(turnover)
        };
      });

    case "fin_cashflow":
      return Array.from({ length: 12 }).map((_, i) => {
        const months = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
        const inc = 1000000 + (i * 245000) % 800000;
        const exp = 900000 + (i * 180000) % 700000;
        const net = inc - exp;
        const cumulative = 2500000 + i * 150000;
        return {
          "Dönem": `${months[i % 12]} 2026`,
          "Nakit Girişi (₺)": inc.toLocaleString("tr-TR"),
          "Nakit Çıkışı (₺)": exp.toLocaleString("tr-TR"),
          "Net Akış (₺)": net.toLocaleString("tr-TR"),
          "Kümülatif Bakiye (₺)": cumulative.toLocaleString("tr-TR"),
          "Durum": net > 0 ? "Pozitif" : "Açık Var"
        };
      });

    case "fin_expenses":
      return [
        { "Departman": "Yazılım", "Bütçe (₺)": "500.000", "Harcanan (₺)": "420.000", "Kalan (₺)": "80.000", "Kullanım Oranı (%)": 84, "Durum": "Normal" },
        { "Departman": "Pazarlama", "Bütçe (₺)": "300.000", "Harcanan (₺)": "310.000", "Kalan (₺)": "-10.000", "Kullanım Oranı (%)": 103, "Durum": "Bütçe Aşımı" },
        { "Departman": "Ar-Ge", "Bütçe (₺)": "800.000", "Harcanan (₺)": "620.000", "Kalan (₺)": "180.000", "Kullanım Oranı (%)": 77.5, "Durum": "Normal" },
        { "Departman": "Finans", "Bütçe (₺)": "150.000", "Harcanan (₺)": "135.000", "Kalan (₺)": "15.000", "Kullanım Oranı (%)": 90, "Durum": "Kritik Limit" },
        { "Departman": "İnsan Kaynakları", "Bütçe (₺)": "200.000", "Harcanan (₺)": "165.000", "Kalan (₺)": "35.000", "Kullanım Oranı (%)": 82.5, "Durum": "Normal" },
        { "Departman": "Operasyon", "Bütçe (₺)": "400.000", "Harcanan (₺)": "390.000", "Kalan (₺)": "10.000", "Kullanım Oranı (%)": 97.5, "Durum": "Kritik Limit" },
        { "Departman": "Satış", "Bütçe (₺)": "600.000", "Harcanan (₺)": "520.000", "Kalan (₺)": "80.000", "Kullanım Oranı (%)": 86.6, "Durum": "Normal" }
      ];

    case "sr_employee_sat":
      return [
        { "Dönem": "Q1 2025", "Genel Memnuniyet (%)": 78, "Bağlılık Endeksi (%)": 74, "Katılım Oranı (%)": 85, "Öne Çıkan Konu": "Yan Haklar", "Aksiyon Planı": "Yol/Yemek Güncellemesi" },
        { "Dönem": "Q2 2025", "Genel Memnuniyet (%)": 80, "Bağlılık Endeksi (%)": 77, "Katılım Oranı (%)": 88, "Öne Çıkan Konu": "Çalışma Ortamı", "Aksiyon Planı": "Hibrit Çalışma Desteği" },
        { "Dönem": "Q3 2025", "Genel Memnuniyet (%)": 82, "Bağlılık Endeksi (%)": 80, "Katılım Oranı (%)": 91, "Öne Çıkan Konu": "Eğitim İmkanları", "Aksiyon Planı": "Udemy/Eğitim Bütçesi" },
        { "Dönem": "Q4 2025", "Genel Memnuniyet (%)": 85, "Bağlılık Endeksi (%)": 83, "Katılım Oranı (%)": 94, "Öne Çıkan Konu": "Takdir Kültürü", "Aksiyon Planı": "Ayın Elemanı Ödülleri" },
        { "Dönem": "Q1 2026", "Genel Memnuniyet (%)": 87, "Bağlılık Endeksi (%)": 86, "Katılım Oranı (%)": 95, "Öne Çıkan Konu": "Kariyer Gelişimi", "Aksiyon Planı": "Şirket İçi Mentorluk" }
      ];

    case "sr_cma_extra_questions":
      return [
        { "Soru": "Uzaktan çalışma düzeninden memnun musunuz?", "Şirket": "Hiipota Tech", "Oluşturma Tarihi": "12.01.2026", "Cevap Sayısı": 48, "Durum": "Aktif" },
        { "Soru": "Ofis içi sosyal etkinliklerin sıklığı yeterli mi?", "Şirket": "Demir A.Ş.", "Oluşturma Tarihi": "05.02.2026", "Cevap Sayısı": 112, "Durum": "Pasif" },
        { "Soru": "Kullanılan yazılım araçları işinizi kolaylaştırıyor mu?", "Şirket": "Yıldız Holding", "Oluşturma Tarihi": "22.02.2026", "Cevap Sayısı": 350, "Durum": "Aktif" },
        { "Soru": "Şirket içi dikey hareketlilik fırsatlarını nasıl değerlendiriyorsunuz?", "Şirket": "Hiipota Tech", "Oluşturma Tarihi": "10.03.2026", "Cevap Sayısı": 55, "Durum": "Aktif" },
        { "Soru": "Yemek kartı bütçesi beklentilerinizi karşılıyor mu?", "Şirket": "Doğan Lojistik", "Oluşturma Tarihi": "01.04.2026", "Cevap Sayısı": 95, "Durum": "Aktif" }
      ];

    case "wf_status":
      return Array.from({ length: 15 }).map((_, i) => {
        const wfs = ["Yıllık İzin Onayı", "Donanım Talep Süreci", "Masraf Bildirim Onayı", "Eğitim Bütçesi Talebi", "Fazla Mesai Onayı"];
        const starters = ["Ahmet Yılmaz", "Elif Avcı", "Mehmet Kaya", "Ayşe Demir", "Mustafa Çelik"];
        const dates = ["18.05.2026", "15.05.2026", "12.05.2026", "10.05.2026", "08.05.2026"];
        const steps = ["İK Onayı", "Satın Alma", "Tamamlandı", "Yönetici Onayı", "Finans Onayı"];
        const approvers = ["Zeynep Aslan", "Can Yıldız", "-", "Caner Tekin", "Fatma Şahin"];
        const statuses = ["İşlemde", "İşlemde", "Onaylandı", "Reddedildi", "İşlemde"];
        return {
          "ID": `WF-${200 + i}`,
          "Süreç Adı": wfs[i % wfs.length],
          "Başlatan": starters[(i * 3) % starters.length],
          "Başlangıç Tarihi": dates[i % dates.length],
          "Mevcut Aşama": steps[i % steps.length],
          "Bekleyen Onaycı": approvers[i % approvers.length],
          "Durum": statuses[i % statuses.length]
        };
      });

    case "asset_inventory":
      return Array.from({ length: 20 }).map((_, i) => {
        const assets = ["MacBook Pro 16\"", "Dell UltraSharp 27\"", "iPhone 15 Pro", "Ergonomik Ofis Koltuğu", "Test iPad Air", "Klavye & Mouse Seti"];
        const categories = ["Bilgisayar", "Monitör", "Telefon", "Mobilya", "Tablet", "Ekipman"];
        const people = ["Ahmet Yılmaz", "Elif Avcı", "Can Yıldız", "Zeynep Aslan", "-", "Mustafa Çelik"];
        const dates = ["01.03.2024", "15.04.2024", "10.10.2024", "22.11.2024", "-", "12.01.2025"];
        const statuses = ["Kullanımda", "Kullanımda", "Kullanımda", "Kullanımda", "Stokta", "Kullanımda"];
        const idx = i % assets.length;
        return {
          "Demirbaş Kodu": `AST-${10000 + i}`,
          "Varlık Adı": assets[idx],
          "Kategori": categories[idx],
          "Zimmetli Kişi": people[i % people.length],
          "Zimmet Tarihi": dates[i % dates.length],
          "Durum": statuses[i % statuses.length]
        };
      });

    case "sales_pipeline":
      return Array.from({ length: 10 }).map((_, i) => {
        const opportunities = ["SaaS Lisans Satışı", "Bulut Entegrasyon Projesi", "Yıllık Destek Paketi", "Özel Yazılım Geliştirme", "Güvenlik Danışmanlığı"];
        const clients = ["Acme Corp", "Globex Inc", "Initech", "Umbrella Corp", "Wayne Enterprises"];
        const steps = ["Teklif Aşaması", "Sözleşme Aşaması", "İhtiyaç Analizi", "Demolar Sunuldu", "Görüşmeler Sürüyor"];
        const amounts = [150000, 450000, 80000, 850000, 300000];
        const probs = [70, 90, 30, 50, 60];
        const dates = ["30.06.2026", "15.06.2026", "15.07.2026", "31.08.2026", "10.09.2026"];
        const idx = i % opportunities.length;
        return {
          "ID": `OPP-${500 + i}`,
          "Fırsat Adı": opportunities[idx],
          "Müşteri": clients[i % clients.length],
          "Aşama": steps[idx],
          "Tutar (₺)": amounts[idx].toLocaleString("tr-TR"),
          "Kazanma Olasılığı (%)": probs[idx],
          "Kapanış Tarihi": dates[idx]
        };
      });

    case "announcement_stats":
      return [
        { "Duyuru Başlığı": "Yeni Hibrit Çalışma Politikası", "Yayın Tarihi": "01.05.2026", "Okunma Sayısı": 148, "Etkileşim Oranı (%)": 98.2, "Hedef Kitle": "Tüm Çalışanlar" },
        { "Duyuru Başlığı": "Tamamlayıcı Sağlık Sigortası Yenileme", "Yayın Tarihi": "15.04.2026", "Okunma Sayısı": 132, "Etkileşim Oranı (%)": 84.5, "Hedef Kitle": "Tüm Çalışanlar" },
        { "Duyuru Başlığı": "Q1 Değerlendirme Toplantısı", "Yayın Tarihi": "05.04.2026", "Okunma Sayısı": 115, "Etkileşim Oranı (%)": 76.1, "Hedef Kitle": "Yalnızca Yöneticiler" },
        { "Duyuru Başlığı": "Ofis İçi Güvenlik Önlemleri", "Yayın Tarihi": "20.03.2026", "Okunma Sayısı": 140, "Etkileşim Oranı (%)": 92.7, "Hedef Kitle": "Tüm Çalışanlar" },
        { "Duyuru Başlığı": "Ramazan Bayramı Tatil Duyurusu", "Yayın Tarihi": "01.03.2026", "Okunma Sayısı": 155, "Etkileşim Oranı (%)": 100, "Hedef Kitle": "Tüm Çalışanlar" }
      ];

    case "doc_archive":
      return Array.from({ length: 15 }).map((_, i) => {
        const files = ["Personel_Yonetmeligi_2026.pdf", "Q1_Gelir_Tablosu_Detayli.xlsx", "Sirket_Logo_Seti.zip", "Is_Guvenligi_Egitim_Videosu.mp4", "KVKK_Aydinlatma_Metni.docx"];
        const types = ["PDF", "Excel", "ZIP", "MP4", "Word"];
        const sizes = [3.4, 12.8, 45.2, 280.5, 1.2];
        const uploaders = ["Zeynep Aslan", "Fatma Şahin", "Ayşe Demir", "Ali Öztürk", "Zeynep Aslan"];
        const depts = ["Herkes", "Finans Dep.", "Herkes", "Tüm Çalışanlar", "İnsan Kaynakları"];
        const idx = i % files.length;
        return {
          "Dosya Adı": files[idx],
          "Dosya Türü": types[idx],
          "Boyut (MB)": sizes[idx],
          "Yükleyen": uploaders[idx],
          "Yükleme Tarihi": `${10 + i}.04.2026`,
          "Erişim Seviyesi": depts[idx]
        };
      });

    default:
      return [];
  }
};

export default function ReportsPage() {
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [isCompanyAdmin, setIsCompanyAdmin] = useState(false);
  const [isEmployee, setIsEmployee] = useState(false);
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  const [activeModules, setActiveModules] = useState<string[]>([]);
  const [selectedModule, setSelectedModule] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<string | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportData, setReportData] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRow, setSelectedRow] = useState<any | null>(null);
  const [orderedColumns, setOrderedColumns] = useState<string[]>([]);
  const [tenants, setTenants] = useState<{ id: string, name: string, activeModules?: string }[]>([]);
  const [colWidths, setColWidths] = useState<Record<string, number>>({});
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" } | null>(null);

  const itemsPerPage = 10;

  const searchParams = useSearchParams();
  const tenantIdFromUrl = searchParams.get("tenantId");

  const { data: session } = useSession();
  const user = session?.user as any;

  const selectedTenant = tenants.find(t => t.id === selectedTenantId);

  const activeReportRef = useRef(activeReport);
  useEffect(() => {
    activeReportRef.current = activeReport;
  }, [activeReport]);

  useEffect(() => {
    if (!session) return;
    
    const userRole = user?.role;
    const tenantId = user?.tenantId;
    const activeModulesFromSession = JSON.parse(user?.activeModules || "[]");
    
    setActiveModules(activeModulesFromSession);
    const superAdmin = userRole === "SUPER_ADMIN";
    setIsSuperAdmin(superAdmin);
    setIsCompanyAdmin(userRole === "COMPANY_ADMIN");
    setIsEmployee(userRole === "EMPLOYEE");
    
    if (superAdmin) {
      setSelectedTenantId(tenantIdFromUrl);
      fetchTenants();
    } else if (tenantId) {
      setSelectedTenantId(tenantId);
    }
  }, [session, user, tenantIdFromUrl]);

  const fetchTenants = async () => {
    try {
      const res = await fetch("/api/companies");
      if (res.ok) {
        const data = await res.json();
        setTenants(data);
      }
    } catch (e) {
      console.error("Şirketler yüklenemedi", e);
    }
  };

  // Görünür modülleri filtreleme ve sıralama
  const visibleModulesList = useMemo(() => {
    let modules = Object.values(MODULE_META);
    
    // Aktif modülleri belirle
    let currentActiveModules = activeModules;
    if (isSuperAdmin && selectedTenant) {
      currentActiveModules = JSON.parse(selectedTenant.activeModules || "[]");
    }

    if (!isSuperAdmin || (isSuperAdmin && selectedTenant)) {
      // Sadece aktif olanları filtrele
      modules = modules.filter((m: any) => currentActiveModules.includes(m.id));
    }
    
    // Her durumda 'order' değerine göre sırala (Şirket Admini sırası)
    modules.sort((a: any, b: any) => a.order - b.order);
    
    return modules;
  }, [isSuperAdmin, selectedTenant, activeModules]);

  // Varsayılan modül seçimi
  useEffect(() => {
    if (visibleModulesList.length > 0 && !selectedModule) {
      setSelectedModule((visibleModulesList[0] as any).id);
    }
  }, [visibleModulesList, selectedModule]);

  // Rapor seçildiğinde/değiştiğinde ayarları sıfırla/yükle
  useEffect(() => {
    setCurrentPage(1);
    setSearchTerm("");
    
    if (activeReport) {
      const savedSort = localStorage.getItem(`reports_sort_${activeReport}`);
      if (savedSort) {
        try {
          setSortConfig(JSON.parse(savedSort));
        } catch (e) {
          setSortConfig(null);
        }
      } else {
        setSortConfig(null);
      }

      if (!activeReport.includes("system_guide")) {
        fetchReportData();
      }
    }
  }, [activeReport, selectedTenantId]);

  const fetchReportData = async () => {
    if (!activeReport) return;
    setLoadingReport(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 600));
      const data = getMockDataForReport(activeReport);
      setReportData(data);
      if (data.length > 0) {
        const cols = Object.keys(data[0]);
        setOrderedColumns(cols);

        // Load or initialize column widths
        const savedWidths = localStorage.getItem(`reports_widths_${activeReport}`);
        if (savedWidths) {
          try {
            setColWidths(JSON.parse(savedWidths));
          } catch (e) {
            const initialWidths: Record<string, number> = {};
            cols.forEach(c => {
              initialWidths[c] = 180;
            });
            setColWidths(initialWidths);
          }
        } else {
          const initialWidths: Record<string, number> = {};
          cols.forEach(c => {
            initialWidths[c] = 180;
          });
          setColWidths(initialWidths);
        }
      } else {
        setOrderedColumns([]);
        setColWidths({});
      }
    } finally {
      setLoadingReport(false);
    }
  };

  const filteredData = useMemo(() => {
    return reportData.filter(row => 
      Object.values(row).some(val => String(val).toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [reportData, searchTerm]);

  const sortedData = useMemo(() => {
    if (!sortConfig) return filteredData;
    const { key, direction } = sortConfig;
    return [...filteredData].sort((a, b) => {
      const valA = a[key];
      const valB = b[key];

      const numA = Number(valA);
      const numB = Number(valB);
      if (!isNaN(numA) && !isNaN(numB)) {
        return direction === "asc" ? numA - numB : numB - numA;
      }

      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();
      if (strA < strB) return direction === "asc" ? -1 : 1;
      if (strA > strB) return direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [filteredData, sortConfig]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedData.slice(start, start + itemsPerPage);
  }, [sortedData, currentPage]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  const currentModuleMeta = selectedModule ? MODULE_META[selectedModule] : null;
  const currentColor = currentModuleMeta || { bg: "bg-slate-50", text: "text-slate-600", border: "border-slate-100" };
  const reportTitle = activeReport ? currentModuleMeta?.reports.find((r: any) => r.id === activeReport)?.title : "Rapor Paneli";

  // Resizing event handlers
  const resizingCol = useRef<string | null>(null);
  const startX = useRef<number>(0);
  const startWidth = useRef<number>(0);

  const onMouseDown = (colName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    resizingCol.current = colName;
    startX.current = e.pageX;
    startWidth.current = colWidths[colName] || 180;
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  };

  const onMouseMove = (e: MouseEvent) => {
    if (!resizingCol.current) return;
    const diff = e.pageX - startX.current;
    const newWidth = Math.max(80, startWidth.current + diff);
    setColWidths(prev => ({ ...prev, [resizingCol.current!]: newWidth }));
  };

  const onMouseUp = () => {
    const reportId = activeReportRef.current;
    if (resizingCol.current && reportId) {
      setColWidths(prev => {
        localStorage.setItem(`reports_widths_${reportId}`, JSON.stringify(prev));
        return prev;
      });
    }
    resizingCol.current = null;
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", onMouseUp);
    document.body.style.cursor = "default";
    document.body.style.userSelect = "auto";
  };

  const handleSort = (key: string) => {
    let direction: "asc" | "desc" = "asc";
    if (sortConfig && sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    const newSort = { key, direction };
    setSortConfig(newSort);
    if (activeReport) {
      localStorage.setItem(`reports_sort_${activeReport}`, JSON.stringify(newSort));
    }
  };

  const handleResetTableSettings = () => {
    if (!activeReport) return;
    localStorage.removeItem(`reports_widths_${activeReport}`);
    localStorage.removeItem(`reports_sort_${activeReport}`);
    setSortConfig(null);
    if (reportData.length > 0) {
      const initialWidths: Record<string, number> = {};
      Object.keys(reportData[0]).forEach(c => {
        initialWidths[c] = 180;
      });
      setColWidths(initialWidths);
    }
    toast.success("Tablo görünüm ayarları sıfırlandı.");
  };

  const [companySearch, setCompanySearch] = useState("");
  const filteredTenants = tenants.filter(t => t.name.toLowerCase().includes(companySearch.toLowerCase()));

  if (isEmployee) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6">
        <div className="p-6 bg-rose-50 rounded-3xl border border-rose-100 shadow-xl"><ShieldCheck className="w-12 h-12 text-rose-500 animate-pulse" /></div>
        <h2 className="text-xl font-black text-slate-800 uppercase italic">Yetkisiz Erişim</h2>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="KURUMSAL RAPOR MERKEZİ"
          subtitle={isSuperAdmin 
            ? (selectedTenant 
                ? `Seçili Organizasyon: ${selectedTenant.name}` 
                : "Tüm sistem modüllerine ait global raporlar ve analizler.")
            : "Yetkili modül raporları ve departman bazlı veri analizleri."
          }
          icon={<LayoutDashboard className="w-6 h-6 text-indigo-500" />}
          rightContent={isSuperAdmin && selectedTenant && (
            <button 
              onClick={() => setSelectedTenantId(null)}
              className="px-6 py-3 bg-white/10 hover:bg-white/20 border border-white/20 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all backdrop-blur-xl"
            >
              Şirketi Değiştir
            </button>
          )}
        />
      </div>

      <div id="module-stats" className="-mt-4">
        <DashboardStats 
          isSuperAdmin={isSuperAdmin}
          stats={[
            {
              id: 'reports_generated',
              title: 'Üretilen Raporlar',
              value: 124,
              subtitle: 'Son 30 Gün',
              icon: <FileText className="w-5 h-5" />,
              colorClass: 'bg-indigo-600',
              detailType: 'table',
              columns: [
                { key: 'name', label: 'Rapor Başlığı' },
                { key: 'module', label: 'Modül' },
                { key: 'format', label: 'Format' },
                { key: 'created_by', label: 'Oluşturan' },
                { key: 'date', label: 'Tarih' }
              ],
              data: [
                { name: 'Yıllık İK Demografi Raporu', module: 'İnsan Kaynakları', format: 'PDF', created_by: 'Zeynep Aslan', date: '19.05.2026' },
                { name: 'Nakit Akış Analizi Q1', module: 'Finans & Bütçe', format: 'Excel', created_by: 'Fatma Şahin', date: '18.05.2026' },
                { name: 'Genel Memnuniyet Raporu', module: 'Çalan Memnuniyeti', format: 'PDF', created_by: 'Caner Tekin', date: '15.05.2026' },
                { name: 'Varlık Envanter Listesi', module: 'Varlık Yönetimi', format: 'Excel', created_by: 'Ahmet Yılmaz', date: '12.05.2026' },
                { name: 'Süreç Darboğaz Analizi', module: 'Süreç & Akış', format: 'PDF', created_by: 'Elif Avcı', date: '10.05.2026' }
              ]
            },
            {
              id: 'scheduled_reports',
              title: 'Zamanlanmış Raporlar',
              value: 12,
              subtitle: 'Aktif Raporlama',
              icon: <Calendar className="w-5 h-5" />,
              colorClass: 'bg-emerald-500',
              detailType: 'table',
              columns: [
                { key: 'name', label: 'Rapor Adı' },
                { key: 'frequency', label: 'Gönderim Sıklığı' },
                { key: 'channel', label: 'Kanal' },
                { key: 'recipients', label: 'Alıcılar' },
                { key: 'status', label: 'Durum' }
              ],
              data: [
                { name: 'Aylık Ciro & Masraf Özeti', frequency: 'Her Ayın 1\'i', channel: 'E-Posta', recipients: 'Yönetim Kurulu', status: 'Aktif' },
                { name: 'Haftalık İzin & Devamsızlık', frequency: 'Her Cuma 17:00', channel: 'Slack', recipients: 'İK Departmanı', status: 'Aktif' },
                { name: 'Günlük Varlık Değişim Raporu', frequency: 'Her Gün 23:59', channel: 'E-Posta', recipients: 'Bilgi İşlem Müdürü', status: 'Aktif' },
                { name: 'ÇMA Katılım Oranları', frequency: '2 Haftada Bir', channel: 'Slack / E-Posta', recipients: 'İK Direktörü', status: 'Aktif' }
              ]
            },
            {
              id: 'system_health',
              title: 'Sistem Sağlığı & Servisler',
              value: '%99.8',
              subtitle: 'Uptime Oranı',
              icon: <Activity className="w-5 h-5" />,
              colorClass: 'bg-blue-500',
              detailType: 'table',
              columns: [
                { key: 'service', label: 'Servis Adı' },
                { key: 'uptime', label: 'Çalışma Süresi (Uptime)' },
                { key: 'latency', label: 'Gecikme (Latency)' },
                { key: 'status', label: 'Durum' }
              ],
              data: [
                { service: 'Giriş-Çıkış ve Oturum API\'leri', uptime: '%99.98', latency: '45ms', status: 'Stabil' },
                { service: 'Raporlama ve Analiz Motoru', uptime: '%99.75', latency: '120ms', status: 'Stabil' },
                { service: 'Dosya Depolama ve Arşivleme (S3)', uptime: '%100.00', latency: '80ms', status: 'Stabil' },
                { service: 'Duyuru Dağıtım ve Bildirim Servisi', uptime: '%99.90', latency: '30ms', status: 'Stabil' }
              ]
            },
            {
              id: 'data_quality',
              title: 'Veri Analiz Kalitesi',
              value: '%94',
              subtitle: 'Doluluk Oranı',
              icon: <TrendingUp className="w-5 h-5" />,
              colorClass: 'bg-purple-500',
              detailType: 'table',
              columns: [
                { key: 'module', label: 'Modül Adı' },
                { key: 'fillRate', label: 'Veri Doluluk Oranı' },
                { key: 'emptyFields', label: 'Önemli Eksik Alanlar' },
                { key: 'status', label: 'Sağlık Durumu' }
              ],
              data: [
                { module: 'İnsan Kaynakları', fillRate: '%96', emptyFields: 'Acil Durum Kişisi, Mezuniyet Belgesi', status: 'Mükemmel' },
                { module: 'Varlık Yönetimi', fillRate: '%92', emptyFields: 'Fatura Tarihi, Barkod Kodu', status: 'İyi' },
                { module: 'Finans & Bütçe', fillRate: '%98', emptyFields: 'Fatura KDV Detayı', status: 'Mükemmel' },
                { module: 'Belge Yönetimi', fillRate: '%90', emptyFields: 'Dosya Kategori Etiketi', status: 'İyi' }
              ]
            }
          ]}
        />
      </div>

      {isSuperAdmin && !selectedTenantId ? (
        <div className="flex-1 flex flex-col items-center justify-center min-h-[65vh] bg-white dark:bg-slate-900 rounded-[3rem] border border-slate-100 dark:border-white/5 shadow-sm dark:shadow-2xl p-12 animate-in fade-in zoom-in duration-700 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/5 rounded-full -mr-48 -mt-48 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-500/5 rounded-full -ml-48 -mb-48 blur-3xl" />

          <div className="relative z-10 w-full max-w-4xl space-y-10 text-center">
            <div className="space-y-4">
              <div className="w-20 h-20 bg-indigo-600 rounded-[2rem] flex items-center justify-center text-white mx-auto shadow-2xl shadow-indigo-600/30">
                <Building2 className="w-10 h-10" />
              </div>
              <h2 className="text-3xl font-black text-slate-900 uppercase italic tracking-tighter">Organizasyon Seçimi</h2>
              <p className="text-slate-500 font-medium italic max-w-md mx-auto leading-relaxed">
                Raporları ve analizleri görüntülemek için lütfen bir şirket seçin. Tüm veriler seçtiğiniz organizasyona göre filtrelenecektir.
              </p>
            </div>

            <div className="relative max-w-md mx-auto">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Şirket ara..." 
                value={companySearch}
                onChange={(e) => setCompanySearch(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-6 text-sm font-bold focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all shadow-inner"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-left">
              {filteredTenants.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSelectedTenantId(t.id)}
                  className="group p-5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl hover:border-indigo-500 hover:shadow-2xl hover:shadow-indigo-500/10 transition-all duration-300 flex items-center gap-4 text-left"
                >
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-lg font-black shrink-0 shadow-lg group-hover:scale-110 transition-transform">
                    {t.name[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 dark:text-white uppercase italic truncate group-hover:text-indigo-600 transition-colors">{t.name}</p>
                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Analizleri Gör</p>
                  </div>
                </button>
              ))}
              {filteredTenants.length === 0 && (
                <div className="col-span-full py-10 text-center opacity-40">
                  <p className="text-[10px] font-black uppercase italic tracking-widest">Şirket bulunamadı</p>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex gap-6 min-h-[70vh] w-full">
          {/* Sol Dinamik Modül Menüsü */}
          <div className="w-72 shrink-0 space-y-4">
            <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-6 border border-slate-100 dark:border-white/5 shadow-sm space-y-6">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-2">Modüller</h3>
              <nav className="space-y-1.5">
                {visibleModulesList.map((meta: any) => {
                  const isActive = selectedModule === meta.id;
                  return (
                    <button 
                      key={meta.id} 
                      onClick={() => { setSelectedModule(meta.id); setActiveReport(null); }}
                      className={`w-full group flex items-center gap-3 px-5 py-4 rounded-2xl transition-all duration-300 ${isActive ? `${meta.bg} ${meta.text} shadow-lg shadow-current/5` : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"}`}
                    >
                      <meta.icon className={`w-5 h-5 transition-transform group-hover:scale-110 ${isActive ? "text-current" : "text-slate-400"}`} />
                      <span className="text-xs font-black uppercase italic tracking-tight">{meta.title}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="bg-slate-100 dark:bg-slate-900 rounded-[2.5rem] p-6 text-slate-700 dark:text-white shadow-sm dark:shadow-xl space-y-4">
               <Bot className="w-10 h-10 text-indigo-600 dark:text-indigo-400" />
               <p className="text-[11px] font-medium italic opacity-80 dark:opacity-70">Sistemdeki modül sırası şirketinizin aktif yetkilerine göre senkronize edilmiştir.</p>
            </div>
          </div>

          {/* Rapor İçerik Alanı */}
          <div className="flex-1 space-y-6">
            {currentModuleMeta && (
              <div className="space-y-6">
                <div className="bg-white dark:bg-slate-900 p-8 rounded-[3rem] border border-slate-100 dark:border-white/5 shadow-sm space-y-8">
                  <div className="flex items-center gap-4">
                    <div className={`p-4 ${currentColor.bg} ${currentColor.text} rounded-2xl shadow-lg shadow-current/5`}><currentModuleMeta.icon className="w-7 h-7" /></div>
                    <div>
                      <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase italic tracking-tight">{currentModuleMeta.title}</h2>
                      <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1">Veri Analiz & Operasyon Paneli</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {currentModuleMeta.reports.map((report: any) => {
                      const isActive = activeReport === report.id;
                      return (
                        <button 
                          key={report.id} 
                          onClick={() => setActiveReport(report.id)}
                          className={`group relative p-6 rounded-[2.5rem] border transition-all duration-500 text-left ${isActive ? `${currentColor.border} bg-white dark:bg-slate-800 shadow-2xl scale-[1.02]` : "bg-white/50 dark:bg-slate-800/30 border-slate-100 dark:border-white/5 hover:border-slate-200 dark:hover:border-white/10 hover:bg-white dark:hover:bg-slate-800"}`}
                        >
                          <div className="flex flex-col gap-4">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${isActive ? currentColor.bg + " " + currentColor.text : "bg-slate-50 text-slate-400"}`}><report.icon className="w-6 h-6" /></div>
                            <div>
                              <h3 className={`text-[11px] font-black uppercase tracking-tight mb-1 ${isActive ? currentColor.text : "text-slate-800"}`}>{report.title}</h3>
                              <p className="text-[10px] text-slate-400 leading-relaxed font-medium line-clamp-2">{report.desc}</p>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {activeReport && activeReport.includes("system_guide") ? (
                  <SystemGuide moduleKey={selectedModule} />
                ) : activeReport ? (
                  <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-white/5 shadow-sm dark:shadow-2xl overflow-hidden">
                    <div className="p-8 border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-slate-800/30 flex flex-wrap items-center justify-between gap-8">
                       <h3 className="font-black text-slate-800 dark:text-white uppercase text-sm italic">{reportTitle}</h3>
                       <div className="flex items-center gap-4">
                          <button 
                            onClick={handleResetTableSettings}
                            className="px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-2xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-sm"
                            title="Görünüm ve Sıralamayı Sıfırla"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Görünümü Sıfırla
                          </button>
                          <div className="relative">
                             <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                             <input type="text" placeholder="Filtrele..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-12 pr-6 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-2xl text-xs font-bold text-slate-900 dark:text-white focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-500/20 outline-none w-64" />
                          </div>
                       </div>
                    </div>
                    <div className="overflow-x-auto">
                      {loadingReport ? (
                        <div className="p-24 flex justify-center"><Loader2 className="w-10 h-10 animate-spin text-indigo-500" /></div>
                      ) : (
                        <table className="w-full text-left table-fixed border-collapse">
                          <thead className="bg-slate-50/50 dark:bg-slate-800/50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                            <tr>
                              {orderedColumns.map(c => {
                                const width = colWidths[c] || 180;
                                const isSorted = sortConfig?.key === c;
                                const direction = sortConfig?.direction;

                                return (
                                  <th 
                                    key={c} 
                                    style={{ width }} 
                                    className="px-8 py-5 relative group border-r border-slate-100 last:border-r-0 select-none"
                                  >
                                    <div 
                                      onClick={() => handleSort(c)}
                                      className="flex items-center gap-2 cursor-pointer hover:text-indigo-600 transition-colors"
                                    >
                                      <span className="truncate">{c}</span>
                                      {isSorted ? (
                                        direction === "asc" ? (
                                          <ArrowUp className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                        ) : (
                                          <ArrowDown className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                        )
                                      ) : (
                                        <ArrowUpDown className="w-3 h-3 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                                      )}
                                    </div>
                                    <div 
                                      onMouseDown={(e) => onMouseDown(c, e)}
                                      className="absolute right-0 top-0 bottom-0 w-2 hover:w-3 bg-transparent hover:bg-indigo-500/30 cursor-col-resize transition-all z-10"
                                      title="Kolonu Genişlet/Daralt"
                                    />
                                  </th>
                                );
                              })}
                              <th style={{ width: 100 }} className="px-8 py-5 select-none">Aksiyon</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50">
                            {paginatedData.map((row, i) => (
                              <tr key={i} onClick={() => setSelectedRow(row)} className="hover:bg-indigo-50/30 transition-all cursor-pointer group">
                                {orderedColumns.map(c => (
                                  <td key={c} className="px-8 py-4 text-sm text-slate-600 font-bold truncate">
                                    {row[c]}
                                  </td>
                                ))}
                                <td className="px-8 py-4"><ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-600" /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>

                    {/* Pagination */}
                    {!loadingReport && totalPages > 1 && (
                      <div className="p-6 border-t border-slate-100 bg-slate-50/30 flex flex-wrap items-center justify-between gap-4">
                        <span className="text-xs font-bold text-slate-500 uppercase">
                          Toplam {filteredData.length} kayıttan {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filteredData.length)} arası gösteriliyor
                        </span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                            disabled={currentPage === 1}
                            className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-black uppercase hover:bg-slate-50 disabled:opacity-50 disabled:hover:bg-transparent transition-all"
                          >
                            Önceki
                          </button>
                          {Array.from({ length: totalPages }).map((_, idx) => {
                            const pageNum = idx + 1;
                            const isCurrent = currentPage === pageNum;
                            return (
                              <button
                                key={pageNum}
                                onClick={() => setCurrentPage(pageNum)}
                                className={`w-8 h-8 rounded-xl text-xs font-black transition-all flex items-center justify-center ${isCurrent ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20" : "border border-slate-200 text-slate-600 hover:bg-slate-50"}`}
                              >
                                {pageNum}
                              </button>
                            );
                          })}
                          <button
                            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                            disabled={currentPage === totalPages}
                            className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-black uppercase hover:bg-slate-50 disabled:opacity-50 disabled:hover:bg-transparent transition-all"
                          >
                            Sonraki
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center min-h-[40vh] bg-white dark:bg-slate-900 rounded-[3rem] border border-slate-100 dark:border-white/5 p-12 text-center space-y-4">
                    <BarChart3 className="w-12 h-12 text-slate-200" />
                    <h3 className="text-xl font-black text-slate-800 dark:text-white uppercase italic">Rapor Seçiniz</h3>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {selectedRow && (
        <div className="fixed inset-0 z-[100] flex justify-end">
          <div className="absolute inset-0 bg-slate-900/20 dark:bg-slate-900/40 backdrop-blur-md" onClick={() => setSelectedRow(null)} />
          <div className="relative h-full w-full max-w-lg bg-white dark:bg-slate-900 shadow-2xl animate-in slide-in-from-right duration-500 flex flex-col p-10 space-y-8">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-6">
              <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase italic">Kayıt Detayı</h3>
              <button onClick={() => setSelectedRow(null)} className="p-2 hover:bg-rose-50 rounded-xl text-rose-500"><X className="w-6 h-6" /></button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-4">
              {Object.entries(selectedRow).map(([k, v]) => (
                <div key={k} className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{k}</p>
                  <p className="text-sm font-black text-slate-700 dark:text-slate-200">{String(v)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SystemGuide({ moduleKey }: { moduleKey: string | null }) {
  const content: any = {
    hr: { title: "İnsan Kaynakları", vision: "Yetenek yönetiminde dijital mükemmellik.", desc: "İK süreçlerinin veri odaklı analizi.", icon: Users },
    finance: { title: "Finans & Bütçe", vision: "Mali şeffaflık ve bütçe disiplini.", desc: "Harcama ve nakit akış takibi.", icon: TrendingUp },
    cma: { title: "Çalışan Memnuniyeti Anketi", vision: "Kurumsal bağlılığın veriyle ölçümü.", desc: "Anonim anket ve duygu analizi.", icon: Bot },
    workflows: { title: "Süreç & Akış", vision: "Operasyonel hız ve otomasyon.", desc: "Dijital iş akış yönetimi.", icon: GitCompare },
    assets: { title: "Varlık Yönetimi", vision: "Demirbaş takip ve kontrolü.", desc: "Envanter ve zimmet yönetimi.", icon: Package },
    sales: { title: "Satış & Pazarlama", vision: "Satış hunisi ve CRM analitiği.", desc: "Potansiyel satışların yönetimi.", icon: ShoppingCart },
    announcements: { title: "Duyuru & İletişim", vision: "Kesintisiz kurumsal iletişim.", desc: "Duyuru etkileşim istatistikleri.", icon: Megaphone },
    documents: { id: "documents", title: "Belge Yönetimi", vision: "Dijital arşiv ve belge disiplini.", desc: "Güvenli döküman yönetimi.", icon: FolderTree }
  };

  const data = moduleKey ? content[moduleKey] : content.hr;

  return (
    <div className="space-y-12 pb-20 animate-in fade-in slide-in-from-bottom-8 duration-700">
      <div className="relative overflow-hidden rounded-[3.5rem] bg-gradient-to-br from-slate-100 to-indigo-50 dark:from-slate-900 dark:to-indigo-950 p-16 text-slate-900 dark:text-white shadow-sm dark:shadow-2xl border border-slate-200 dark:border-white/5">
        <div className="relative z-10 space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-100 dark:bg-white/10 border border-indigo-200 dark:border-white/20 text-indigo-700 dark:text-indigo-200 text-[10px] font-black tracking-widest uppercase"><Sparkles className="w-4 h-4" /> Sistem Rehberi</div>
          <h2 className="text-5xl font-black italic tracking-tighter leading-none">{data.title} <br /> Tanıtım Dosyası</h2>
          <p className="text-xl text-slate-600 dark:text-slate-300 italic max-w-xl">{data.vision}</p>
        </div>
      </div>
      <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-12 border border-slate-100 dark:border-white/5 shadow-sm dark:shadow-xl space-y-8">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white rounded-2xl flex items-center justify-center"><BookOpen className="w-8 h-8" /></div>
          <h3 className="text-3xl font-black text-slate-800 dark:text-white italic uppercase">Sistem İşleyişi</h3>
        </div>
        <p className="text-lg text-slate-500 dark:text-slate-400 font-medium leading-relaxed">{data.desc} Bu modül, kurumsal süreçlerinizi dijitalleştirerek manuel veri girişini minimize eder ve AI destekli öngörülerle karar destek mekanizmanızı güçlendirir.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
          <div className="p-8 bg-slate-50 dark:bg-slate-800/50 rounded-[2.5rem] border border-slate-100 dark:border-white/5 space-y-4">
            <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase flex items-center gap-2"><Zap className="w-4 h-4 text-amber-500" /> Temel Özellikler</h4>
            <ul className="space-y-3">
              <li className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-indigo-500" /> Real-time veri senkronizasyonu</li>
              <li className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-indigo-500" /> Departman bazlı yetki kontrolü</li>
              <li className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-indigo-500" /> Otomatik PDF/Excel raporlama</li>
            </ul>
          </div>
          <div className="p-8 bg-indigo-50 dark:bg-indigo-950/40 rounded-[2.5rem] border border-indigo-100 dark:border-indigo-500/20 space-y-4">
             <h4 className="text-xs font-black text-indigo-600 dark:text-indigo-400 uppercase flex items-center gap-2"><HelpCircle className="w-4 h-4" /> SSS & Destek</h4>
             <p className="text-[11px] font-bold text-indigo-700/70 dark:text-indigo-300/80 italic">Sistemdeki veriler nasıl korunur?</p>
             <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Tüm veriler ISO 27001 standartlarında şifrelenir ve yedeklenir.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
