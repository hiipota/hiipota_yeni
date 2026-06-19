"use client";

import { useEffect, useState, useRef } from "react";
import { useSession } from "next-auth/react";
import { Shield, Link2, FileText, CheckCircle2, AlertTriangle, Users, Award, ClipboardList, Trash2, Search, ExternalLink, Download, BarChart2, Check, ArrowUpDown, ArrowUp, ArrowDown, SlidersHorizontal, QrCode, Key, Lock, Unlock, Monitor, Clock, Copy, Plus, RefreshCw, Printer } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import TenantSelector from "@/components/TenantSelector";

export default function ExamsAdminPage() {
  const { data: session, status } = useSession();
  const [activeTab, setActiveTab] = useState<"results" | "create" | "permissions" | "questions" | "report" | "kiosk">("report");
  const [loading, setLoading] = useState(true);

  const isCompanyAdmin = (session?.user as any)?.role === "COMPANY_ADMIN";
  const hasExamsPermission = (session?.user as any)?.hasExamsPermission;
  const isSuperAdmin = (session?.user as any)?.role === "SUPER_ADMIN";

  const [results, setResults] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({ totalExams: 0, avgScore: 0, avgTrustScore: 100 });
  const [links, setLinks] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const [form, setForm] = useState({
    candidateName: "",
    candidateEmail: "",
    examType: "ENGLISH",
    purpose: "RECRUITMENT",
    durationHours: 24
  });
  const [generatedLinkInfo, setGeneratedLinkInfo] = useState<{url: string, expiresAt: string} | null>(null);

  const [tenantUsers, setTenantUsers] = useState<any[]>([]);

  const [selectedResult, setSelectedResult] = useState<any>(null);
  const [resultDetail, setResultDetail] = useState<any>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [tenants, setTenants] = useState<any[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState("");

  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [userSearchQuery, setUserSearchQuery] = useState("");
  
  const [allQuestions, setAllQuestions] = useState<any[]>([]);
  const [selectedPrintExamType, setSelectedPrintExamType] = useState<string>("");
  const [showCorrectAnswers, setShowCorrectAnswers] = useState<boolean>(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  // REPORT STATES
  const [reportList, setReportList] = useState<any[]>([]);
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportSearchQuery, setReportSearchQuery] = useState("");
  const [reportStatusFilter, setReportStatusFilter] = useState("");
  const [showColumnSettings, setShowColumnSettings] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Kiosk & OTP States
  const [kioskQr, setKioskQr] = useState<any>(null);
  const [kioskQrLoading, setKioskQrLoading] = useState(false);
  const [kioskQrDuration, setKioskQrDuration] = useState(8);
  const [otpList, setOtpList] = useState<any[]>([]);
  const [availableExams, setAvailableExams] = useState<any[]>([]);
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpSelectedExams, setOtpSelectedExams] = useState<string[]>([]);
  const [otpDuration, setOtpDuration] = useState(6);
  const [otpRestDuration, setOtpRestDuration] = useState(5);

  const fetchKioskQr = () => {
    setKioskQrLoading(true);
    const url = isSuperAdmin && selectedTenantId ? `/api/exams/kiosk/qr?tenantId=${selectedTenantId}` : "/api/exams/kiosk/qr";
    fetch(url)
      .then(res => res.ok ? res.json() : { success: false, qr: null })
      .then(data => {
        if (data.success) {
          setKioskQr(data.qr);
        } else {
          setKioskQr(null);
        }
      })
      .finally(() => setKioskQrLoading(false));
  };

  const fetchOtps = () => {
    setOtpLoading(true);
    const url = isSuperAdmin && selectedTenantId ? `/api/exams/kiosk/otp?tenantId=${selectedTenantId}` : "/api/exams/kiosk/otp";
    fetch(url)
      .then(res => {
        if (!res.ok) {
          return res.json().then(err => { throw new Error(err.error || "OTP yüklenirken hata oluştu"); });
        }
        return res.json();
      })
      .then(data => {
        if (data.success) {
          setOtpList(data.otps || []);
          setAvailableExams(data.exams || []);
        } else {
          toast.error("OTP yüklenirken hata oluştu.");
        }
      })
      .catch(err => {
        console.error(err);
        toast.error(err.message || "OTP yüklenirken hata oluştu.");
      })
      .finally(() => setOtpLoading(false));
  };

  const handleCreateKioskQr = async () => {
    try {
      const res = await fetch("/api/exams/kiosk/qr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          durationHours: kioskQrDuration,
          tenantIdOverride: isSuperAdmin ? selectedTenantId : undefined
        })
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Kiosk QR kodu başarıyla oluşturuldu.");
        fetchKioskQr();
      } else {
        toast.error(data.error || "QR kod oluşturulamadı.");
      }
    } catch (err) {
      toast.error("Bir hata oluştu.");
    }
  };

  const handleCreateOtp = async () => {
    if ((otpSelectedExams?.length ?? 0) === 0) {
      toast.error("Lütfen en az bir sınav seçiniz.");
      return;
    }
    try {
      const res = await fetch("/api/exams/kiosk/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examsSequence: otpSelectedExams,
          durationHours: otpDuration,
          restDurationMin: otpRestDuration,
          tenantIdOverride: isSuperAdmin ? selectedTenantId : undefined
        })
      });
      const data = await res.json();
      if (data.success) {
        toast.success("OTP şifresi başarıyla oluşturuldu.");
        setOtpSelectedExams([]);
        fetchOtps();
      } else {
        toast.error(data.error || "OTP oluşturulamadı.");
      }
    } catch (err) {
      toast.error("Bir hata oluştu.");
    }
  };

  const handleUnlockOtp = async (id: string) => {
    try {
      const res = await fetch("/api/exams/kiosk/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "unlock", id })
      });
      const data = await res.json();
      if (data.success) {
        toast.success("OTP kilidi başarıyla açıldı.");
        fetchOtps();
      } else {
        toast.error(data.error || "OTP kilidi açılamadı.");
      }
    } catch (err) {
      toast.error("Bir hata oluştu.");
    }
  };

  const handleDeleteOtp = async (id: string) => {
    if (!confirm("Bu OTP şifresini silmek istediğinize emin misiniz?")) return;
    try {
      const res = await fetch(`/api/exams/kiosk/otp?id=${id}`, {
        method: "DELETE"
      });
      const data = await res.json();
      if (data.success) {
        toast.success("OTP şifresi silindi.");
        fetchOtps();
      } else {
        toast.error(data.error || "OTP silinemedi.");
      }
    } catch (err) {
      toast.error("Bir hata oluştu.");
    }
  };

  const getOtpStatus = (otp: any) => {
    if (otp.isLocked) return { label: "Kilitli", style: "bg-red-500/10 text-red-400 border-red-500/20" };
    if (otp.isUsed) return { label: "Kullanıldı", style: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" };
    if (new Date(otp.expiresAt) < new Date()) return { label: "Süresi Doldu", style: "bg-amber-500/10 text-amber-400 border-amber-500/20" };
    return { label: "Aktif", style: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20" };
  };

  const handleCopyText = (text: string, msg: string) => {
    navigator.clipboard.writeText(text);
    toast.success(msg);
  };


  const handleSelectRow = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (filteredReport: any[]) => {
    const visibleRowIds = filteredReport.map(r => r.id);
    const allSelected = visibleRowIds.every(id => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds(prev => prev.filter(id => !visibleRowIds.includes(id)));
    } else {
      setSelectedIds(prev => {
        const next = [...prev];
        visibleRowIds.forEach(id => {
          if (!next.includes(id)) next.push(id);
        });
        return next;
      });
    }
  };

  const handleDeleteSelected = async () => {
    if (!confirm(`Seçilen ${(selectedIds?.length ?? 0)} sınav linkini ve ilişkili tüm sonuç/verilerini tamamen silmek istediğinize emin misiniz?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/exams/links?ids=${selectedIds.join(",")}`, {
        method: "DELETE"
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`${data.count} sınav linki ve ilişkili verileri silindi.`);
        setSelectedIds([]);
        fetchReportData(isSuperAdmin ? selectedTenantId : "");
        fetchResults();
      } else {
        toast.error(data.error || "Silme işlemi sırasında bir hata oluştu.");
      }
    } catch (err) {
      toast.error("Silme işlemi gerçekleştirilemedi.");
    }
  };

  const [columnDefs, setColumnDefs] = useState([
    { id: "candidateName", label: "Aday Adı" },
    { id: "candidateEmail", label: "Aday E-postası" },
    { id: "companyName", label: "Şirket" },
    { id: "examTitle", label: "Sınav" },
    { id: "createdAt", label: "Link Oluşturma" },
    { id: "expiresAt", label: "İlk Aktiflik Süresi" },
    { id: "status", label: "Sınav Durumu" },
    { id: "remainingTime", label: "Kalan / Geçen Süre" },
    { id: "linkUrl", label: "Sınav Giriş Linki" },
    { id: "completedAt", label: "Sonuçlanma Tarihi" },
    { id: "durationMinutes", label: "Çözüm Süresi" },
    { id: "score", label: "Puan" },
    { id: "correctCount", label: "Doğru" },
    { id: "wrongCount", label: "Yanlış" },
    { id: "emptyCount", label: "Boş" },
    { id: "trustScore", label: "Güvenlik Skoru" },
    { id: "aiAnalysis", label: "Güvenlik Yorumu (AI)" }
  ]);

  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({
    candidateName: 150,
    candidateEmail: 180,
    companyName: 120,
    examTitle: 150,
    createdAt: 130,
    expiresAt: 130,
    status: 120,
    remainingTime: 140,
    linkUrl: 150,
    completedAt: 130,
    durationMinutes: 90,
    score: 80,
    correctCount: 80,
    wrongCount: 80,
    emptyCount: 80,
    trustScore: 90,
    aiAnalysis: 200
  });

  const [visibleColumns, setVisibleColumns] = useState<string[]>([
    "candidateName", "companyName", "examTitle", "status", "remainingTime", "linkUrl", "score", "trustScore"
  ]);

  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" } | null>(null);

  // Resizing Ref
  const resizingRef = useRef<{ colId: string; startX: number; startWidth: number } | null>(null);

  const columnWidthsRef = useRef<Record<string, number>>(columnWidths);
  useEffect(() => {
    columnWidthsRef.current = columnWidths;
  }, [columnWidths]);

  const handleResizeStart = (e: React.MouseEvent, colId: string) => {
    e.preventDefault();
    e.stopPropagation();
    resizingRef.current = {
      colId,
      startX: e.clientX,
      startWidth: columnWidths[colId] || 150
    };
    document.addEventListener("mousemove", handleResizeMove);
    document.addEventListener("mouseup", handleResizeStop);
  };

  const handleResizeMove = (e: MouseEvent) => {
    if (!resizingRef.current) return;
    const { colId, startX, startWidth } = resizingRef.current;
    const deltaX = e.clientX - startX;
    const newWidth = Math.max(50, startWidth + deltaX);
    setColumnWidths(prev => {
      const updated = { ...prev, [colId]: newWidth };
      localStorage.setItem("exam_report_widths", JSON.stringify(updated));
      return updated;
    });
  };

  const handleResizeStop = () => {
    if (resizingRef.current) {
      savePreferencesToServer({ exam_report_widths: columnWidthsRef.current });
    }
    resizingRef.current = null;
    document.removeEventListener("mousemove", handleResizeMove);
    document.removeEventListener("mouseup", handleResizeStop);
  };

  // UI preferences'ı Sunucudan yükle
  useEffect(() => {
    if (status === "authenticated") {
      fetch("/api/user/preferences")
        .then(res => res.ok ? res.json() : { preferences: {} })
        .then(data => {
          const prefs = data.preferences || {};
          if (prefs.exam_report_widths) {
            setColumnWidths(prev => ({ ...prev, ...prefs.exam_report_widths }));
          }
          if (prefs.exam_report_visible_columns) {
            setVisibleColumns(prefs.exam_report_visible_columns);
          }
          if (prefs.exam_report_column_order) {
            const order = prefs.exam_report_column_order as string[];
            setColumnDefs(prev => {
              const sorted = [...prev].sort((a, b) => {
                const idxA = order.indexOf(a.id);
                const idxB = order.indexOf(b.id);
                if (idxA === -1 && idxB === -1) return 0;
                if (idxA === -1) return 1;
                if (idxB === -1) return -1;
                return idxA - idxB;
              });
              return sorted;
            });
          }
        });
    }
  }, [status]);

  const savePreferencesToServer = async (newPrefs: Record<string, any>) => {
    try {
      await fetch("/api/user/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferences: newPrefs })
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleMoveColumn = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= (columnDefs?.length ?? 0)) return;
    
    const updated = [...columnDefs];
    const temp = updated[index];
    updated[index] = updated[targetIdx];
    updated[targetIdx] = temp;
    
    setColumnDefs(updated);
    const order = updated.map(c => c.id);
    savePreferencesToServer({ exam_report_column_order: order });
  };

  const toggleColumn = (colId: string) => {
    let updated;
    if (visibleColumns.includes(colId)) {
      updated = visibleColumns.filter(id => id !== colId);
    } else {
      updated = [...visibleColumns, colId];
    }
    setVisibleColumns(updated);
    savePreferencesToServer({ exam_report_visible_columns: updated });
  };

  const getExpirationInfo = (row: any) => {
    const isUsed = row.isUsed;
    const expiresAt = new Date(row.expiresAt);
    const now = new Date();
    const isExpired = expiresAt < now;
    
    if (isUsed) {
      return {
        label: "Tamamlandı",
        badgeClass: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
        dateText: row.completedAt ? new Date(row.completedAt).toLocaleString("tr-TR") : "-",
        remainingText: "-"
      };
    }
    
    if (isExpired) {
      return {
        label: "Süresi Doldu",
        badgeClass: "bg-red-500/10 text-red-400 border-red-500/20",
        dateText: expiresAt.toLocaleString("tr-TR"),
        remainingText: "-"
      };
    }
    
    const diffMs = expiresAt.getTime() - now.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    let remainingText = "";
    if (diffDays > 0) remainingText += `${diffDays} gün `;
    if (diffHours > 0) remainingText += `${diffHours} sa `;
    remainingText += `${diffMins} dk kaldı`;

    return {
      label: "Aktif",
      badgeClass: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
      dateText: expiresAt.toLocaleString("tr-TR"),
      remainingText
    };
  };

  // FETCH APIS
  useEffect(() => {
    fetchResults();
    fetchLinks();
  }, []);

  useEffect(() => {
    if (isSuperAdmin) {
      fetch("/api/admin/tenants")
        .then(res => res.ok ? res.json() : { tenants: [] })
        .then(data => {
          if (data.tenants && Array.isArray(data.tenants)) {
            setTenants(data.tenants);
          }
        });
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    if (!isSuperAdmin) {
      fetchPermissions();
      fetchTenantUsers();
      fetchReportData();
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    if (isSuperAdmin) {
      fetchPermissions(selectedTenantId);
      fetchTenantUsers(selectedTenantId);
      fetchReportData(selectedTenantId);
    }
  }, [isSuperAdmin, selectedTenantId]);

  useEffect(() => {
    if (activeTab === "questions" && isSuperAdmin) {
      fetchAllQuestions();
    }
  }, [activeTab, isSuperAdmin, selectedTenantId]);

  const filteredUsers = (tenantUsers || []).filter((u: any) => {
    const fullName = `${u.firstName || ""} ${u.lastName || ""}`.toLowerCase();
    const query = userSearchQuery.toLowerCase();
    return fullName.includes(query) || (u.email && u.email.toLowerCase().includes(query)) || (u.username && u.username.toLowerCase().includes(query));
  });



      const handlePrintQuestionBank = () => {
    if (!selectedPrintExamType) {
      toast.error("Lütfen yazdırmak istediğiniz sınavı seçiniz.");
      return;
    }

    const getExamTypeName = (t: string) => {
      switch (t) {
        case "ENGLISH": return "İngilizce Dil Sınavı";
        case "GERMAN": return "Almanca Dil Sınavı";
        case "GENERAL_KNOWLEDGE": return "Genel Kültür Testi";
        case "GENERAL_ABILITY": return "Genel Yetenek Testi";
        default: return t;
      }
    };

    const typesToPrint = selectedPrintExamType === "ALL" 
      ? ["ENGLISH", "GERMAN", "GENERAL_KNOWLEDGE", "GENERAL_ABILITY"] 
      : [selectedPrintExamType];

    const allPagesHtml: string[] = [];
    const today = new Date().toLocaleDateString("tr-TR", { year: "numeric", month: "long", day: "numeric" });
    const examTitles: string[] = [];

    const renderQuestion = (q: any) => {
      const opts = ["A","B","C","D","E"].filter(o => q["option"+o]).map(o => {
        const isCorrect = showCorrectAnswers && q.correctOption === o;
        const markStyle = isCorrect ? ' style="border: 2px solid #2563eb; border-radius: 50%; width: 14px; height: 14px; display: inline-flex; align-items: center; justify-content: center; padding: 1px;"' : '';
        const textStyle = isCorrect ? ' style="color:#2563eb; font-weight:900;"' : '';
        return `<span class="opt"${textStyle}><b${markStyle}>${o}</b>) ${q["option"+o]}</span>`;
      }).join("");

      const para = q.paragraphText
        ? `<div class="qp">${q.paragraphText.length > 150 ? q.paragraphText.substring(0,150)+'…' : q.paragraphText}</div>`
        : "";

      return `<div class="q">
        <div class="qh"><span class="qn">S.${q.orderNo}</span><span class="qd">${q.difficulty==="EASY"?"K":q.difficulty==="MEDIUM"?"O":"Z"}</span></div>
        ${para}
        <div class="qt">${q.questionText}</div>
        <div class="qo">${opts}</div>
      </div>`;
    };

    for (const type of typesToPrint) {
      const examQuestions = allQuestions.filter(q => q.exam.type === type);
      if (examQuestions.length === 0) continue;
      
      const examTitle = getExamTypeName(type);
      examTitles.push(examTitle);
      const totalQ = examQuestions.length;
      
      const html = `<div class="questions-section">
        <div class="ph">
          <div class="phl"><span class="phb">${examTitle}</span><span class="php">Soru Havuzu</span></div>
          <span class="phr">Toplam ${totalQ} Soru</span>
        </div>
        <div class="questions-container">
          ${examQuestions.map(renderQuestion).join("\n")}
        </div>
      </div>`;
      
      const cover = `<div class="cover-page page-break">
        <div class="cv">
          <h1>SINAV SORU KİTAPÇIĞI</h1>
          <h2>${examTitle}</h2>
          <div class="m">${today} · ${totalQ} Soru</div>
        </div>
        <div class="cb">
          <div class="ic">
            <h3>Aday Kişisel Bilgileri</h3>
            <div class="ig">
              <div class="if"><label>Adı Soyadı</label><div class="bl"></div></div>
              <div class="if"><label>T.C. Kimlik No</label><div class="bl"></div></div>
              <div class="if"><label>E-posta Adresi</label><div class="bl"></div></div>
              <div class="if"><label>Telefon Numarası</label><div class="bl"></div></div>
              <div class="if"><label>Başvurulan Pozisyon</label><div class="bl"></div></div>
              <div class="if"><label>Sınav Tarihi</label><div class="bl"></div></div>
            </div>
          </div>
          <div class="kc">
            <h3>🛡️ SINAV VE SORU BANKASI MODÜLÜ KİŞİSEL VERİLERİN KORUNMASI AYDINLATMA METNİ</h3>
            <div class="kb kvkk-text">
              <p class="at">1. Veri Sorumlusunun Kimliği</p>
              <p>6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") kapsamında, kişisel verileriniz; veri sorumlusu sıfatıyla faaliyet gösteren ilgili işveren şirket, işe alım hizmeti alan kurum veya sınavı gerçekleştiren yetkili kuruluş tarafından aşağıda açıklanan kapsamda işlenmektedir. Bu Aydınlatma Metni, Hiipota İnsan Kaynakları ve İşe Alım Platformu üzerinde yürütülen sınav ve yetkinlik analiz süreçlerinde işlenen kişisel verileriniz hakkında sizleri bilgilendirmek amacıyla hazırlanmıştır.</p>
              <p class="at">2. İşlenen Kişisel Veriler</p>
              <p>Sınav ve değerlendirme süreçleri kapsamında işlenen veriler: <b>Kimlik Bilgileri:</b> Ad, Soyad, T.C. Kimlik No, Doğum tarihi, sicil numarası. <b>İletişim Bilgileri:</b> Telefon, E-posta, Adres. <b>İşe Alım ve İK Verileri:</b> Başvuru, pozisyon, özgeçmiş, eğitim ve yetkinlik sonuçları. <b>Sınav ve Değerlendirme Verileri:</b> Verilen cevaplar, sınav puanları, başarı düzeyleri, analiz raporları. <b>İşlem Güvenliği ve Sistem Kayıtları:</b> IP adresi, tarayıcı/cihaz bilgileri, sınava giriş/çıkış tarih ve saatleri, log kayıtları. <b>Sınav Güvenliği (Dijital İzler):</b> Sekme değiştirme, pencere odağı kaybı, tam ekran kullanım durumu, fare hareketleri, oturum süreleri, şüpheli işlem tespit verileri. <b>Görsel ve İşitsel Veriler:</b> Gerekli olması halinde; kamera görüntüsü, fotoğraf, ses kaydı.</p>
              <p class="at">3. İşlenme Amaçları</p>
              <p>Kişisel verileriniz; işe alım ve aday değerlendirme süreçlerinin yürütülmesi, sınav organizasyonlarının raporlanması, kurumsal eğitim planlaması, sınav güvenliğinin sağlanması, kopya/sahtecilik gibi suiistimallerin önlenmesi, hukuki yükümlülüklerin yerine getirilmesi, yetkili kurum taleplerinin karşılanması ve uyuşmazlıkların çözümü amaçlarıyla işlenmektedir.</p>
              <p class="at">4. Toplanma Yöntemi ve Hukuki Sebebi</p>
              <p>Kişisel verileriniz; online sınav platformu, İK sistemleri, kamera sistemleri aracılığıyla otomatik yöntemlerle toplanmaktadır. İşleme faaliyetleri, KVKK Madde 5/2 uyarınca "sözleşmenin ifası", "veri sorumlusunun meşru menfaatleri" ve "hukuki yükümlülüğün yerine getirilmesi" şartlarına dayanılarak yürütülmektedir. Bu şartlara girmeyen durumlar için açık rızanız alınır.</p>
              <p class="at">5. Kişisel Verilerin Aktarılması</p>
              <p>Verileriniz KVKK 8. ve 9. maddeleri kapsamında; yurtiçinde işveren şirketlere, İK yetkililerine, BT hizmet sağlayıcılarına ve yasal mercilere aktarılabilecektir. Bulut bilişim ve altyapı hizmetlerinin yurtdışında bulunması halinde, verileriniz KVKK'nın 9. maddesindeki güvenceler sağlanarak ve gerektiğinde açık rızanız alınarak yurtdışına aktarılabilecektir.</p>
              <p class="at">6. Saklanma Süresi ve İlgili Kişinin Hakları</p>
              <p>Verileriniz; işe alım ve mevzuattaki saklama süreleri boyunca (olası uyuşmazlıklara karşı en fazla 10 yıla kadar) muhafaza edilecek, süre bitiminde yok edilecektir. KVKK Madde 11 uyarınca; veri işlenip işlenmediğini öğrenme, bilgi talep etme, eksik verilerin düzeltilmesini isteme, silinme talep etme haklarına sahipsiniz.</p>
            </div>
            <div class="cr">
              <div class="ck"></div>
              <p><b>AÇIK RIZA BEYANI:</b> Yukarıda yer alan Kişisel Verilerin Korunması ve Aydınlatma Metni'ni okuduğumu ve anladığımı; kimlik, iletişim, sınav ve değerlendirme verilerimin, log ve dijital iz kayıtlarımın, sınav sonuçlarımın işe alım ve güvenlik süreçleri kapsamında işlenmesine; hizmetin sunulabilmesi amacıyla veri barındırma hizmet sağlayıcıları kullanılması halinde KVKK'nın 8. ve 9. maddelerine uygun şekilde yurtiçinde ve yurtdışında aktarılmasına özgür irademle açık rıza verdiğimi kabul ve beyan ederim.</p>
            </div>
          </div>
        </div>
        <div class="sr">
          <div class="sb"><label>Tarih</label><div class="bl"></div></div>
          <div class="sb"><label>İmza</label><div class="bl"></div></div>
        </div>
        <div class="cf">Hiipota İK Sınav Modülü · KVKK Uyumlu · ${today}</div>
      </div>`;

      allPagesHtml.push(cover + "\n" + html);
    }

    if (allPagesHtml.length === 0) {
      toast.error("Yazdırılacak soru bulunamadı.");
      return;
    }

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Popup engelleyici aktif. Lütfen izin veriniz.");
      return;
    }

    const docTitle = selectedPrintExamType === "ALL" ? "Tüm Sınavlar - Soru Bankası" : `${examTitles[0]} - Soru Bankası`;

    printWindow.document.write(`<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8"/>
<title>${docTitle}</title>
<style>
@media print{
  @page{size:A4 portrait;margin:12mm 10mm}
  .page-break{page-break-after:always}
  .questions-section { page-break-after: always; }
  body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
}
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Segoe UI',Tahoma,sans-serif;color:#1e293b;font-size:10px;line-height:1.4;background:#fff;}

.cover-page {
  display:flex;
  flex-direction:column;
  padding:0;
  height:auto;
  max-height:265mm;
  box-sizing:border-box;
}

/* COVER */
.cv{background:linear-gradient(135deg, #1e1e2f, #33334d);color:#fff;padding:15px;text-align:center;border-radius:12px;margin-bottom:12px;box-shadow:0 4px 6px rgba(0,0,0,0.1)}
.cv h1{font-size:22px;font-weight:900;letter-spacing:1px;text-transform:uppercase}
.cv h2{font-size:16px;font-weight:600;opacity:0.9;margin-top:8px}
.cv .m{font-size:11px;opacity:0.8;margin-top:12px}
.cb{flex:1;display:flex;flex-direction:column;gap:15px;margin-bottom:15px}
.ic{border:1px solid #cbd5e1;border-radius:12px;padding:20px}
.ic h3{font-size:14px;font-weight:800;margin-bottom:10px;border-bottom:2px solid #e2e8f0;padding-bottom:8px;color:#1e1e2f}
.ig{display:grid;grid-template-columns:1fr 1fr;gap:12px 15px}
.if label{display:block;font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;margin-bottom:4px}
.if .bl{border-bottom:1px solid #94a3b8;height:15px}
.kc{border:1px solid #e2e8f0;border-radius:12px;padding:12px;background:#f8fafc;flex:1}
.kc h3{font-size:13px;font-weight:800;color:#3b82f6;margin-bottom:12px}

.kvkk-text { column-count: 2; column-gap: 15px; text-align: justify; }
.kvkk-text p { font-size: 6px; line-height: 1.35; margin-bottom: 3px; color: #334155; }
.kvkk-text .at { font-weight: 800; color: #1e293b; font-size: 7px; margin-top: 5px; margin-bottom: 2px; text-transform: uppercase; }
.kvkk-text .at:first-child { margin-top: 0; }
.cr p { font-size: 7px; line-height: 1.4; color: #1e293b; }
.cr{display:flex;align-items:center;gap:10px;margin-top:12px;padding-top:10px;border-top:1px solid #cbd5e1}
.cr .ck{width:16px;height:16px;border:2px solid #94a3b8;border-radius:4px}
.cr p{font-size:10.5px;color:#334155;font-weight:700}
.sr{display:flex;justify-content:space-between;padding:15px 10px}
.sb{width:45%}
.sb label{font-size:11px;font-weight:800;color:#64748b;display:block}
.sb .bl{border-bottom:1px solid #64748b;height:25px}
.cf{text-align:center;padding:12px;font-size:9px;color:#94a3b8;border-top:1px solid #e2e8f0;font-weight:600}

/* QUESTIONS CONTINUOUS FLOW */
.questions-section {
  padding: 0;
}
.ph{display:flex;justify-content:space-between;align-items:center;padding-bottom:10px;border-bottom:3px solid #1e1e2f;margin-bottom:20px}
.phb{font-size:14px;font-weight:900;color:#1e1e2f;text-transform:uppercase}
.php{font-size:11px;color:#64748b;margin-left:12px;font-weight:600}
.phr{font-size:11px;font-weight:800;color:#475569;background:#f1f5f9;padding:4px 8px;border-radius:6px}

.questions-container {
  column-count: 2;
  column-gap: 20px;
  column-rule: 1px solid #e2e8f0;
}

.q{padding:12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;break-inside:avoid;page-break-inside:avoid;margin-bottom:10px;box-shadow:0 1px 3px rgba(0,0,0,0.04); display:inline-block; width:100%;}
.qh{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
.qn{font-size:10px;font-weight:900;color:#fff;background:#2563eb;padding:3px 8px;border-radius:5px}
.qd{font-size:9px;font-weight:800;color:#64748b;background:#f1f5f9;padding:3px 7px;border-radius:5px;border:1px solid #e2e8f0}
.qp{font-size:10px;color:#475569;padding:8px 10px;background:#f8fafc;border-radius:6px;margin-bottom:10px;border-left:4px solid #2563eb;font-style:italic;line-height:1.4}
.qt{font-size:11.5px;font-weight:700;color:#0f172a;margin-bottom:10px;line-height:1.5}
.qo{display:flex;flex-wrap:wrap;gap:6px 12px}
.opt{font-size:10.5px;color:#334155;line-height:1.4;display:flex;align-items:center;gap:4px;min-width:45%}
.opt b{color:#2563eb;font-weight:900}
</style>
</head>
<body>
${allPagesHtml.join("\n")}
</body>
</html>`);
    printWindow.document.close();
    setTimeout(() => { printWindow.print(); }, 800);
    toast.success("Yazdırma penceresi açıldı.");
  };

const fetchAllQuestions = () => {
    setLoadingQuestions(true);
    fetch(`/api/admin/exams/questions${selectedTenantId ? "?tenantId=" + selectedTenantId : ""}`)
      .then(res => {
        if (!res.ok) {
          return res.json().then(err => { throw new Error(err.error || "Sorular yüklenemedi"); });
        }
        return res.json();
      })
      .then(data => {
        if (data.success) {
          setAllQuestions(data.questions || []);
        } else {
          toast.error("Sorular yüklenemedi.");
        }
      })
      .catch(err => {
        console.error(err);
        toast.error(err.message || "Bir hata oluştu.");
      })
      .finally(() => setLoadingQuestions(false));
  };

  const fetchResults = () => {
    setLoading(true);
    fetch("/api/exams/results")
      .then(res => res.ok ? res.json() : { success: false, results: [], summary: { totalExams: 0, avgScore: 0, avgTrustScore: 100 } })
      .then(data => {
        if (data.success) {
          setResults(data.results || []);
          setSummary(data.summary);
        }
      })
      .finally(() => setLoading(false));
  };

  const fetchLinks = () => {
    fetch("/api/exams/links")
      .then(res => res.ok ? res.json() : { success: false, links: [] })
      .then(data => {
        if (data.success) {
          setLinks(data.links);
        }
      });
  };

  const fetchPermissions = (tId = "") => {
    const url = tId ? `/api/exams/permissions?tenantId=${tId}` : "/api/exams/permissions";
    fetch(url)
      .then(res => res.ok ? res.json() : { success: false, permissions: [] })
      .then(data => {
        if (data.success) {
          setPermissions(data.permissions || []);
        }
      });
  };

  const fetchTenantUsers = (tId = "") => {
    const url = tId ? `/api/admin/tenants/users?tenantId=${tId}` : "/api/admin/tenants/users";
    fetch(url)
      .then(res => res.ok ? res.json() : { users: [] })
      .then(data => {
        if (data.users && Array.isArray(data.users)) {
          // Sadece ACTIVE statüsündeki personelleri alfabetik sırala
          const activeSorted = data.users
            .filter((u: any) => u.status === "ACTIVE")
            .sort((a: any, b: any) => {
              const nameA = `${a.firstName || ""} ${a.lastName || ""}`.toLowerCase();
              const nameB = `${b.firstName || ""} ${b.lastName || ""}`.toLowerCase();
              return nameA.localeCompare(nameB, "tr");
            });
          setTenantUsers(activeSorted || []);
        }
      });
  };

  const fetchReportData = (tId = "") => {
    setLoadingReport(true);
    const url = isSuperAdmin && !tId ? "/api/exams/report" : `/api/exams/report?tenantId=${tId}`;
    fetch(url)
      .then(res => res.ok ? res.json() : { success: false, report: [] })
      .then(data => {
        if (data.success) {
          setReportList(data.report || []);
        }
      })
      .finally(() => setLoadingReport(false));
  };

  const handleCreateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        tenantId: isSuperAdmin ? selectedTenantId : undefined
      };

      const res = await fetch("/api/exams/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (data.error) {
        toast.error(data.error);
      } else {
        toast.success("Sınav giriş linki başarıyla oluşturuldu.");
        const fullLink = `${window.location.origin}/exam/start/${data.token}`;
          setGeneratedLinkInfo({ url: fullLink, expiresAt: data.expiresAt });
        fetchLinks();
        fetchReportData(isSuperAdmin ? selectedTenantId : "");
        setForm({
          candidateName: "",
          candidateEmail: "",
          examType: "ENGLISH",
          purpose: "RECRUITMENT",
          durationHours: 24
        });
      }
    } catch (err) {
      toast.error("İşlem başarısız.");
    }
  };

  const handleAddPermission = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((selectedUserIds?.length ?? 0) === 0) {
      toast.error("Lütfen en az bir personel seçin.");
      return;
    }

    try {
      const res = await fetch("/api/exams/permissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userIds: selectedUserIds,
          tenantId: isSuperAdmin ? selectedTenantId : undefined
        })
      });
      const data = await res.json();

      if (data.error) {
        toast.error(data.error);
      } else {
        toast.success("Modül sorumlusu yetkileri başarıyla tanımlandı.");
        setSelectedUserIds([]);
        fetchPermissions(isSuperAdmin ? selectedTenantId : "");
      }
    } catch (err) {
      toast.error("İşlem başarısız.");
    }
  };

  const handleDeletePermission = async (userId: string) => {
    if (!confirm("Bu kullanıcının modül sorumluluk yetkisini kaldırmak istediğinize emin misiniz?")) return;
    try {
      const url = isSuperAdmin 
        ? `/api/exams/permissions?userId=${userId}&tenantId=${selectedTenantId}` 
        : `/api/exams/permissions?userId=${userId}`;
      const res = await fetch(url, { method: "DELETE" });
      const data = await res.json();

      if (data.error) {
        toast.error(data.error);
      } else {
        toast.success("Yetki kaldırıldı.");
        fetchPermissions(isSuperAdmin ? selectedTenantId : "");
      }
    } catch (err) {
      toast.error("İşlem başarısız.");
    }
  };

  const handleCopyLink = (token: string) => {
    const fullLink = `${window.location.origin}/exam/start/${token}`;
    navigator.clipboard.writeText(fullLink);
    toast.success("Sınav linki panoya kopyalandı!");
  };

  const viewDetail = async (result: any) => {
    setSelectedResult(result);
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/exams/results?id=${result.id}`);
      const data = await res.json();
      if (data.success) {
        setResultDetail(data);
      } else {
        toast.error(data.error || "Detaylar yüklenemedi.");
      }
    } catch (e) {
      toast.error("Detaylar yüklenemedi.");
    } finally {
      setLoadingDetail(false);
    }
  };

  const downloadPDF = async (result: any) => {
    try {
      const doc = new jsPDF();
      doc.setFont("Helvetica");
      doc.setFontSize(22);
      doc.text("SINAV DEGERLENDIRME RAPORU", 15, 25);
      doc.setFontSize(10);
      doc.text("IK SINAV MODULU - SONUC RAPORU", 15, 33);

      doc.setTextColor(30, 41, 59);
      doc.setFontSize(14);
      doc.text("Aday Bilgileri", 15, 55);
      
      (autoTable as any)(doc, {
        startY: 60,
        head: [["Bilgi", "Deger"]],
        body: [
          ["Ad Soyad", result.candidateName],
          ["E-posta", result.candidateEmail],
          ["Sınav Türü", result.exam.title],
          ["Tarih", new Date(result.createdAt).toLocaleString("tr-TR")],
          ["Süre", `${Math.round(result.durationMinutes)} Dakika`],
        ],
        theme: "striped",
        headStyles: { fillColor: [79, 70, 229] }
      });

      doc.setFontSize(14);
      doc.text("Sınav Sonucu ve Skor Analizi", 15, (doc as any).lastAutoTable.finalY + 15);

      (autoTable as any)(doc, {
        startY: (doc as any).lastAutoTable.finalY + 20,
        head: [["Parametre", "Deger"]],
        body: [
          ["Dogru Sayısı", result.correctCount],
          ["Yanlış Sayısı", result.wrongCount],
          ["Boş Sayısı", result.emptyCount],
          ["Toplam Puan", `${result.score} / 100`],
          ["Güven Skoru", `%${result.trustScore}`],
        ],
        theme: "grid",
        headStyles: { fillColor: [79, 70, 229] }
      });

      doc.setFontSize(14);
      doc.text("AI Güvenlik ve Davranış Analizi", 15, (doc as any).lastAutoTable.finalY + 15);
      
      doc.setFontSize(10);
      doc.setTextColor(71, 85, 105);
      const splitText = doc.splitTextToSize(result.aiAnalysis || "Veri yok", 180);
      doc.text(splitText, 15, (doc as any).lastAutoTable.finalY + 22);

      doc.save(`${result.candidateName.replace(/\s+/g, "_")}_sinav_raporu.pdf`);
      toast.success("PDF Raporu başarıyla indirildi.");
    } catch (e) {
      console.error(e);
      toast.error("PDF oluşturulurken hata oluştu.");
    }
  };

  const getDifficultyColor = (score: number) => {
    if (score >= 80) return "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
    if (score >= 50) return "text-amber-400 bg-amber-500/10 border-amber-500/20";
    return "text-rose-400 bg-rose-500/10 border-rose-500/20";
  };

  const filteredResults = results.filter(r => {
    const matchesSearch = r.candidateName.toLowerCase().includes(searchQuery.toLowerCase()) || r.candidateEmail.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter ? r.exam.type === typeFilter : true;
    return matchesSearch && matchesType;
  });

  // DETAYLI RAPOR FILTRELERI VE SIRALAMA
  const handleSort = (key: string) => {
    let direction: "asc" | "desc" = "asc";
    if (sortConfig && sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const filteredReport = reportList.filter(row => {
    const nameMatch = row.candidateName.toLowerCase().includes(reportSearchQuery.toLowerCase()) ||
                     row.candidateEmail.toLowerCase().includes(reportSearchQuery.toLowerCase()) ||
                     row.companyName.toLowerCase().includes(reportSearchQuery.toLowerCase());
    
    if (reportStatusFilter === "Aktif") {
      return nameMatch && !row.isUsed && new Date(row.expiresAt) >= new Date();
    } else if (reportStatusFilter === "Tamamlandı") {
      return nameMatch && row.isUsed;
    } else if (reportStatusFilter === "Süresi Doldu") {
      return nameMatch && !row.isUsed && new Date(row.expiresAt) < new Date();
    }
    return nameMatch;
  });

  const getSortedReport = (dataList: any[]) => {
    if (!sortConfig) return dataList;
    const sorted = [...dataList].sort((a, b) => {
      let valA = a[sortConfig.key];
      let valB = b[sortConfig.key];

      if (valA === null || valA === undefined) return 1;
      if (valB === null || valB === undefined) return -1;

      if (typeof valA === "string") {
        return valA.localeCompare(valB, "tr");
      }
      return valA - valB;
    });

    if (sortConfig.direction === "desc") {
      sorted.reverse();
    }
    return sorted;
  };

  if (status === "loading") {
    return <div className="p-8 text-center text-xs text-slate-400">Yükleniyor...</div>;
  }

  if (!isSuperAdmin && !isCompanyAdmin && !hasExamsPermission) {
    return (
      <div className="p-8 text-center bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl max-w-md mx-auto my-12 space-y-4">
        <AlertTriangle className="w-12 h-12 text-rose-400 mx-auto" />
        <h3 className="text-lg font-black text-slate-900 dark:text-white">Yetkisiz Erişim</h3>
        <p className="text-xs text-slate-400">Bu sayfayı görüntülemek için yetkiniz bulunmamaktadır.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-slate-900 dark:text-white font-sans">
      <Toaster position="top-right" />

      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Sınav Modülü Yönetim Paneli</h1>
          <p className="text-slate-400 text-xs mt-1">Sınav linkleri oluşturun, aday güvenlik analizlerini ve sınav sonuçlarını detaylıca raporlayın.</p>
        </div>
        <div className="flex gap-2">
          {[
            { id: "report", label: "Detaylı Takip Raporu" },
            { id: "results", label: "Sınav Sonuçları" },
            { id: "create", label: "Sınav Linki Oluştur" },
            { id: "permissions", label: "Modül Sorumluları" },
            { id: "kiosk", label: "Kiosk & OTP" },
            ...(isSuperAdmin ? [{ id: "questions", label: "Soru Bankası" }] : [])
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={"px-4 py-2.5 rounded-xl font-bold text-xs transition-all " + (
                activeTab === tab.id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'bg-slate-100 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-white/5 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tenant Selector (Only Super Admin) */}
      {isSuperAdmin && activeTab !== "questions" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-500/10 rounded-xl flex items-center justify-center border border-indigo-500/20">
              <Shield className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Şirket Filtresi</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Süper Admin olarak veri görüntülemek istediğiniz şirketi seçin.</p>
            </div>
          </div>
          <TenantSelector
            variant="dark"
            tenants={tenants}
            selectedTenantId={selectedTenantId || null}
            onSelect={(id) => setSelectedTenantId(id || "")}
            allLabel="Tüm Şirketler (Tümü)"
            className="shrink-0"
          />
        </div>
      )}

      {/* 1. SEKME: DETAYLI TAKIP RAPORU */}
      {activeTab === "report" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-6 space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 dark:border-white/5 pb-4">
            <div>
              <h3 className="text-lg font-black tracking-tight">Detaylı Sınav Takip Raporu</h3>
              <p className="text-xs text-slate-400 mt-1">Oluşturulan sınav linklerini, aktiflik sürelerini ve detaylı aday sonuçlarını tek tabloda izleyin.</p>
            </div>
            
            <div className="flex items-center gap-3 w-full md:w-auto">
              {isSuperAdmin && (selectedIds?.length ?? 0) > 0 && (
                <button
                  onClick={handleDeleteSelected}
                  className="bg-red-600 hover:bg-red-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all flex items-center gap-1.5 shadow-lg shadow-red-600/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Seçilenleri Sil ({(selectedIds?.length ?? 0)})
                </button>
              )}
              <div className="relative flex-1 md:w-64">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Aday, e-posta veya şirket ara..."
                  value={reportSearchQuery}
                  onChange={(e) => setReportSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
                />
              </div>

              <select
                value={reportStatusFilter}
                onChange={(e) => setReportStatusFilter(e.target.value)}
                className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-xl px-3 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-all shrink-0"
              >
                <option value="">Tüm Durumlar</option>
                <option value="Aktif">Aktif (Kullanılmadı)</option>
                <option value="Tamamlandı">Tamamlandı</option>
                <option value="Süresi Doldu">Süresi Doldu</option>
              </select>

              <div className="relative">
                <button
                  onClick={() => setShowColumnSettings(!showColumnSettings)}
                  className="p-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 hover:border-indigo-500 hover:text-indigo-400 text-slate-400 rounded-xl transition-all"
                  title="Kolonları Özelleştir"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>

                {showColumnSettings && (
                  <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/10 rounded-2xl p-4 shadow-xl z-50 space-y-3">
                    <div className="text-xs font-black uppercase text-slate-400 pb-2 border-b border-slate-100 dark:border-white/5">
                      Kolonları Göster/Gizle
                    </div>
                    <div className="max-h-60 overflow-y-auto space-y-2 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-800">
                      {columnDefs.map((col, index) => {
                        const isChecked = visibleColumns.includes(col.id);
                        return (
                          <div key={col.id} className="flex items-center justify-between p-1 hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg transition-all">
                            <label className="flex items-center gap-3 cursor-pointer select-none flex-1">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleColumn(col.id)}
                                className="rounded border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-white dark:focus:ring-offset-slate-950"
                              />
                              <span className="text-xs text-slate-700 dark:text-slate-300">{col.label}</span>
                            </label>
                            
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleMoveColumn(index, -1)}
                                disabled={index === 0}
                                className="p-1 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded disabled:opacity-30 text-[10px]"
                                title="Sola Taşı"
                              >
                                &larr;
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveColumn(index, 1)}
                                disabled={index === (columnDefs?.length ?? 0) - 1}
                                className="p-1 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded disabled:opacity-30 text-[10px]"
                                title="Sağa Taşı"
                              >
                                &rarr;
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <button
                      onClick={() => setShowColumnSettings(false)}
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-lg transition-all"
                    >
                      Kapat
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {loadingReport ? (
            <div className="text-center py-12 text-slate-400 text-sm">Rapor yükleniyor...</div>
          ) : (filteredReport?.length ?? 0) === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm">Gösterilecek veri bulunamadı.</div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/5 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-800">
              <table className="w-full border-collapse text-left text-xs text-slate-700 dark:text-slate-300 table-fixed">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 text-slate-500 border-b border-slate-100 dark:border-white/5">
                    {isSuperAdmin && (
                      <th className="p-4 w-10 text-center select-none">
                        <input
                          type="checkbox"
                          checked={(filteredReport?.length ?? 0) > 0 && filteredReport.every(r => selectedIds.includes(r.id))}
                          onChange={() => handleSelectAll(filteredReport)}
                          className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-white dark:focus:ring-offset-slate-950"
                        />
                      </th>
                    )}
                    {columnDefs
                      .filter(col => visibleColumns.includes(col.id))
                      .map(col => {
                        const isSorted = sortConfig && sortConfig.key === col.id;
                        return (
                          <th
                            key={col.id}
                            style={{ width: columnWidths[col.id] || 150 }}
                            className="p-4 font-bold relative group select-none"
                          >
                            <div
                              onClick={() => handleSort(col.id)}
                              className="flex items-center gap-1.5 cursor-pointer hover:text-slate-900 dark:hover:text-white transition-colors"
                            >
                              <span>{col.label}</span>
                              {isSorted ? (
                                sortConfig.direction === "asc" ? (
                                  <ArrowUp className="w-3.5 h-3.5 text-indigo-400" />
                                ) : (
                                  <ArrowDown className="w-3.5 h-3.5 text-indigo-400" />
                                )
                              ) : (
                                <ArrowUpDown className="w-3 h-3 text-slate-700 group-hover:text-slate-500 transition-colors" />
                              )}
                            </div>
                            
                            <div
                              onMouseDown={(e) => handleResizeStart(e, col.id)}
                              className="absolute right-0 top-0 bottom-0 w-1 bg-white/5 hover:bg-indigo-500 cursor-col-resize z-10 select-none transition-colors"
                            />
                          </th>
                        );
                      })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5 bg-slate-50/80 dark:bg-slate-900/20">
                  {getSortedReport(filteredReport).map((row) => {
                    const info = getExpirationInfo(row);
                    
                    const cells: Record<string, () => React.ReactNode> = {
                      candidateName: () => <span className="font-bold text-slate-900 dark:text-white">{row.candidateName}</span>,
                      candidateEmail: () => <span className="text-slate-400">{row.candidateEmail}</span>,
                      companyName: () => <span className="text-slate-400">{row.companyName || "-"}</span>,
                      examTitle: () => <span className="text-slate-400">{row.examTitle}</span>,
                      createdAt: () => <span className="text-slate-500">{new Date(row.createdAt).toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span>,
                      expiresAt: () => {
                        const durationMs = new Date(row.expiresAt).getTime() - new Date(row.createdAt).getTime();
                        const durationHours = Math.round(durationMs / (1000 * 60 * 60));
                        let text = `${durationHours} saat`;
                        if (durationHours >= 24) {
                          const durationDays = Math.round(durationHours / 24);
                          text = `${durationDays} gün`;
                        } else if (durationHours === 0) {
                          const durationMins = Math.round(durationMs / (1000 * 60));
                          text = `${durationMins} dakika`;
                        }
                        return (
                          <div className="flex flex-col justify-center">
                            <span className="text-slate-700 dark:text-slate-300 font-bold">${text}</span>
                            <span className="text-[10px] text-slate-500">${new Date(row.expiresAt).toLocaleString("tr-TR")}</span>
                          </div>
                        );
                      },
                      status: () => (
                        <span className={"px-2 py-0.5 rounded text-[10px] font-bold border " + info.badgeClass}>
                          {info.label}
                        </span>
                      ),
                      remainingTime: () => (
                        <span className={info.label === "Aktif" ? "text-indigo-400 font-bold" : "text-slate-500"}>
                          {info.remainingText}
                        </span>
                      ),
                      linkUrl: () => (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleCopyLink(row.token)}
                            className="p-1 hover:bg-indigo-500/10 text-indigo-400 rounded transition-all hover:text-indigo-300 flex items-center gap-1.5"
                            title="Link Kopyala"
                          >
                            <Link2 className="w-3.5 h-3.5" /> <span className="text-[10px]">Kopyala</span>
                          </button>
                        </div>
                      ),
                      completedAt: () => <span className="text-slate-500">{info.dateText}</span>,
                      durationMinutes: () => <span>{row.durationMinutes !== null ? (row.durationMinutes.toFixed(1) + " dk") : "-"}</span>,
                      score: () => <span className="font-bold text-indigo-400">{row.score !== null ? row.score : "-"}</span>,
                      correctCount: () => <span className="text-emerald-400 font-bold">{row.isUsed ? row.correctCount : "-"}</span>,
                      wrongCount: () => <span className="text-rose-400 font-bold">{row.isUsed ? row.wrongCount : "-"}</span>,
                      emptyCount: () => <span className="text-slate-500">{row.isUsed ? row.emptyCount : "-"}</span>,
                      trustScore: () => {
                        if (row.trustScore === null) return "-";
                        const isSafe = row.trustScore >= 80;
                        return (
                          <span className={"font-bold " + (isSafe ? "text-emerald-400" : "text-rose-400")}>
                            {row.trustScore}%
                          </span>
                        );
                      },
                      aiAnalysis: () => {
                        if (!row.aiAnalysis) return <span className="text-slate-600 italic">Yorum Yok</span>;
                        return (
                          <span className="text-slate-400 line-clamp-2 hover:line-clamp-none transition-all block max-h-12 overflow-y-auto cursor-pointer" title={row.aiAnalysis}>
                            {row.aiAnalysis}
                          </span>
                        );
                      }
                    };

                    return (
                      <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                        {isSuperAdmin && (
                          <td className="p-4 text-center select-none align-middle">
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(row.id)}
                              onChange={() => handleSelectRow(row.id)}
                              className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-white dark:focus:ring-offset-slate-950"
                            />
                          </td>
                        )}
                        {columnDefs
                          .filter(col => visibleColumns.includes(col.id))
                          .map(col => {
                            const renderFn = cells[col.id];
                            return (
                              <td key={col.id} className="p-4 align-middle truncate">
                                {renderFn ? renderFn() : null}
                              </td>
                            );
                          })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Rapor Summary */}
      {activeTab === "results" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-2xl p-6 flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-500/10 rounded-xl flex items-center justify-center border border-indigo-500/20">
              <ClipboardList className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Toplam Tamamlanan Sınav</p>
              <h3 className="text-2xl font-black mt-0.5">{summary.totalExams}</h3>
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-2xl p-6 flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center border border-emerald-500/20">
              <Award className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Şirket Puan Ortalaması</p>
              <h3 className="text-2xl font-black mt-0.5">{summary.avgScore} / 100</h3>
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-2xl p-6 flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-500/10 rounded-xl flex items-center justify-center border border-amber-500/20">
              <Shield className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Ortalama Güven Skoru</p>
              <h3 className="text-2xl font-black mt-0.5">% {summary.avgTrustScore}</h3>
            </div>
          </div>
        </div>
      )}

      {/* 2. SEKME: SINAV SONUÇLARI */}
      {activeTab === "results" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row gap-4 justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Aday adı veya e-posta ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-xl px-4 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-all shrink-0"
            >
              <option value="">Tüm Sınavlar</option>
              <option value="ENGLISH">İngilizce</option>
              <option value="GERMAN">Almanca</option>
              <option value="GENERAL_KNOWLEDGE">Genel Kültür</option>
              <option value="GENERAL_ABILITY">Genel Yetenek</option>
            </select>
          </div>

          {loading ? (
            <div className="text-center py-12 text-slate-500">Sonuçlar yükleniyor...</div>
          ) : (filteredResults?.length ?? 0) === 0 ? (
            <div className="text-center py-12 text-slate-500">Sonuç bulunamadı.</div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/5">
              <table className="w-full border-collapse text-left text-xs text-slate-700 dark:text-slate-300">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 text-slate-500 border-b border-slate-100 dark:border-white/5 font-bold uppercase tracking-wider text-[10px]">
                    <th className="p-4">Aday Bilgisi</th>
                    <th className="p-4">Sınav</th>
                    <th className="p-4">Doğru / Yanlış / Boş</th>
                    <th className="p-4">Puan</th>
                    <th className="p-4">Güven Skoru</th>
                    <th className="p-4 text-right">İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5 bg-slate-50/80 dark:bg-slate-900/20">
                  {filteredResults.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="p-4">
                        <div className="font-bold text-slate-900 dark:text-white text-sm">{r.candidateName}</div>
                        <div className="text-[10px] text-slate-500">{r.candidateEmail}</div>
                      </td>
                      <td className="p-4">
                        <div className="font-semibold text-slate-700 dark:text-slate-300">{r.exam.title}</div>
                        <div className="text-[10px] text-slate-500">{new Date(r.createdAt).toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}</div>
                      </td>
                      <td className="p-4 font-medium">
                        <span className="text-emerald-400">{r.correctCount} D</span> • <span className="text-rose-400">{r.wrongCount} Y</span> • <span className="text-slate-500">{r.emptyCount} B</span>
                      </td>
                      <td className="p-4 font-black text-sm text-indigo-400">{r.score} / 100</td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${getDifficultyColor(r.trustScore)}`}>
                          % {r.trustScore}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => viewDetail(r)}
                            className="bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 px-3 py-2 rounded-xl border border-indigo-500/20 transition-all font-bold"
                          >
                            İncele
                          </button>
                          <button
                            onClick={() => downloadPDF(r)}
                            className="bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/5 transition-all flex items-center gap-1.5 font-bold"
                          >
                            <Download className="w-3.5 h-3.5" /> PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 3. SEKME: SINAV LINKI OLUSTUR */}
      {activeTab === "create" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-6 space-y-6">
          <div className="border-b border-slate-100 dark:border-white/5 pb-4">
            <h3 className="text-lg font-black tracking-tight">Yeni Aday Sınav Giriş Linki</h3>
            <p className="text-xs text-slate-400 mt-1">Belirlediğiniz sınav türü ve süre limitiyle kişiye özel güvenli sınav linki üretin.</p>
          </div>

          <form onSubmit={handleCreateLink} className="max-w-xl space-y-4">
            {isSuperAdmin && !selectedTenantId && (
              <p className="text-xs text-amber-600 dark:text-amber-400 italic">Link oluşturmak için yukarıdan bir şirket seçin.</p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-black uppercase text-slate-500">Aday Adı Soyadı</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Caner Yılmaz"
                  value={form.candidateName}
                  onChange={(e) => setForm({ ...form, candidateName: e.target.value })}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-xl px-4 py-3.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-[10px] font-black uppercase text-slate-500">Aday E-postası</label>
                <input
                  type="email"
                  required
                  placeholder="candidate@company.com"
                  value={form.candidateEmail}
                  onChange={(e) => setForm({ ...form, candidateEmail: e.target.value })}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-xl px-4 py-3.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-black uppercase text-slate-500">Sınav Türü</label>
                <select
                  value={form.examType}
                  onChange={(e) => setForm({ ...form, examType: e.target.value })}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-xl px-4 py-3.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-all"
                >
                  <option value="">Sınav Seçiniz...</option>
                  {Array.from(new Map((allQuestions || []).map(q => [q.exam?.type, q.exam])).values()).filter(Boolean).map((exam: any) => (
                    <option key={exam.type} value={exam.type}>{exam.title || exam.type}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-[10px] font-black uppercase text-slate-500">Kullanım Amacı</label>
                <select
                  value={form.purpose}
                  onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-xl px-4 py-3.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-all"
                >
                  <option value="RECRUITMENT">İşe Alım Süreci</option>
                  <option value="INTERNAL_ASSESSMENT">Şirket İçi Değerlendirme</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-[10px] font-black uppercase text-slate-500">Link Geçerlilik Süresi</label>
                <select
                  value={form.durationHours}
                  onChange={(e) => setForm({ ...form, durationHours: Number(e.target.value) })}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-xl px-4 py-3.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-all"
                >
                  <option value="2">2 Saat</option>
                  <option value="24">24 Saat (1 Gün)</option>
                  <option value="48">48 Saat (2 Gün)</option>
                  <option value="168">168 Saat (1 Hafta)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSuperAdmin && !selectedTenantId}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-indigo-600/20 transition-all text-xs"
            >
              Link Oluştur
            </button>
          </form>

          {generatedLinkInfo && (
            <div className="p-5 bg-emerald-50 dark:bg-slate-950 border border-emerald-500/30 rounded-2xl space-y-3 max-w-xl shadow-lg shadow-emerald-500/10">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black uppercase text-emerald-400">�retilen S�nav Giri� Linki</span>
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-900 px-2 py-1 rounded-md">Son Geçerlilik: {new Date(generatedLinkInfo.expiresAt).toLocaleString("tr-TR")}</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Aday bu linki kullanarak s�nav�na giri� yapabilir. Test etmek isterseniz linke �ift t�klayarak gidebilirsiniz.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={generatedLinkInfo.url}
                  onDoubleClick={() => window.open(generatedLinkInfo.url, "_blank")}
                  className="flex-1 bg-white dark:bg-slate-900 border border-emerald-500/20 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none cursor-pointer hover:border-emerald-500/50 transition-colors"
                  title="Yeni sekmede a�mak i�in �ift t�klay�n"
                />
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(generatedLinkInfo.url);
                    toast.success("Kopyalandı!");
                  }}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 rounded-xl text-xs transition-all"
                >
                  Kopyala
                </button>
                <a
                  href={generatedLinkInfo.url}
                  target="_blank"
                  className="flex items-center justify-center bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-bold px-4 rounded-xl text-xs transition-all"
                >
                  Git
                </a>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. SEKME: MODUL SORUMLULARI */}

      {/* 6. SEKME: KIOSK & OTP SEKME İÇERİĞİ */}
      {activeTab === "kiosk" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Bölüm A: Kiosk QR Kodu Yönetimi (Violet Tema) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-6 space-y-6 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-violet-500" />
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-violet-500/10 rounded-xl flex items-center justify-center border border-violet-500/20">
                  <QrCode className="w-5 h-5 text-violet-400" />
                </div>
                <div>
                  <h3 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">Kiosk QR Kodu</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Ortak salon cihazları için güvenli QR giriş tokenı oluşturun.</p>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-white/5 rounded-2xl p-5 space-y-4">
                {kioskQrLoading ? (
                  <div className="text-center py-6 text-xs text-slate-500">Kiosk QR yükleniyor...</div>
                ) : kioskQr ? (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Aktif QR Token:</span>
                      <span className="font-mono font-black text-violet-400 text-sm">{kioskQr.token}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Son Geçerlilik:</span>
                      <span className="text-slate-700 dark:text-slate-300 font-bold">{new Date(kioskQr.expiresAt).toLocaleString("tr-TR")}</span>
                    </div>
                    <div className="pt-2">
                      <button
                        onClick={() => handleCopyText(`${window.location.origin}/exam/kiosk?token=${kioskQr.token}`, "Kiosk URL kopyalandı!")}
                        className="w-full py-3 bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-violet-600/20"
                      >
                        <Copy className="w-4 h-4" /> Kiosk URL Kopyala
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <p className="text-xs text-slate-500 mb-4">Henüz aktif veya geçerli bir Kiosk QR kodu bulunmamaktadır.</p>
                    <div className="flex items-center gap-3 justify-center">
                      <label className="text-xs text-slate-400 shrink-0">Geçerlilik Süresi:</label>
                      <select
                        value={kioskQrDuration}
                        onChange={(e) => setKioskQrDuration(Number(e.target.value))}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/5 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
                      >
                        {[1, 2, 4, 8, 12, 24, 48, 72, 168].map(h => (
                          <option key={h} value={h}>{h} Saat</option>
                        ))}
                      </select>
                      <button
                        onClick={handleCreateKioskQr}
                        className="py-2 px-4 bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs rounded-xl transition-all shadow-lg"
                      >
                        QR Kodu Oluştur
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Bölüm B: OTP Oluşturma Formu (Amber Tema) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-6 space-y-6 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-amber-500" />
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center border border-amber-500/20">
                  <Key className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h3 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">Geçici OTP Oluştur</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Adayın sırayla çözmesi gereken sınav serisini belirleyip tek kullanımlık şifre üretin.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs text-slate-400 font-semibold block">Sınav Sıralaması (Sırayla Seçin):</label>
                    {isSuperAdmin && !selectedTenantId ? (
                      <p className="text-xs text-amber-400 italic">Lütfen yukarıdan bir şirket seçiniz.</p>
                    ) : (availableExams?.length ?? 0) === 0 ? (
                      <p className="text-xs text-slate-500 italic">Aktif sınav bulunamadı.</p>
                    ) : (
                      <div className="space-y-2 max-h-48 overflow-y-auto bg-slate-50 dark:bg-slate-950/60 p-3 rounded-2xl border border-slate-200 dark:border-white/5 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-800">
                        {availableExams.map(ex => {
                          const idx = otpSelectedExams.indexOf(ex.id);
                          const isSelected = idx !== -1;
                          return (
                            <label key={ex.id} className="flex items-center gap-3 cursor-pointer select-none py-1.5 hover:bg-slate-50 dark:hover:bg-white/[0.02] rounded-lg px-2">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {
                                  if (isSelected) {
                                    setOtpSelectedExams(prev => prev.filter(id => id !== ex.id));
                                  } else {
                                    setOtpSelectedExams(prev => [...prev, ex.id]);
                                  }
                                }}
                                className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-amber-600 focus:ring-amber-500"
                              />
                              <div className="text-xs flex-1 flex justify-between items-center pr-2">
                                <span className="text-slate-700 dark:text-slate-300 font-medium">{ex.name} ({ex.type})</span>
                                {isSelected && (
                                  <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1.5 py-0.5 rounded-md text-[9px] font-black">
                                    {idx + 1}. Sıradaki
                                  </span>
                                )}
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Giriş Süresi (Saat)</label>
                      <input
                        type="number"
                        min="6"
                        value={otpDuration}
                        onChange={(e) => setOtpDuration(Number(e.target.value))}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-xl px-3 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Mola Süresi (Dk)</label>
                      <input
                        type="number"
                        min="1"
                        max="30"
                        value={otpRestDuration}
                        onChange={(e) => setOtpRestDuration(Number(e.target.value))}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-xl px-3 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <button
                    onClick={handleCreateOtp}
                    className="w-full py-3 bg-amber-600 hover:bg-amber-500 text-slate-950 font-black text-xs rounded-xl transition-all shadow-lg shadow-amber-600/10 flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" /> OTP Şifresi Oluştur
                  </button>
                </div>

                {/* Nasıl Çalışır Bilgi Paneli */}
                <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-white/5 rounded-2xl p-5 space-y-3 flex flex-col justify-between">
                  <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest block">Nasıl Çalışır?</span>
                  <ol className="list-decimal pl-4 text-[11px] text-slate-400 space-y-2 flex-1 pt-2">
                    <li>Kiosk QR kodunu test salonundaki bilgisayara tam ekran olarak yansıtın.</li>
                    <li>Sınava girecek adaya bir veya birden fazla sınav seçip OTP şifresi üretin.</li>
                    <li>Aday, Kiosk ekranındaki QR kodu kendi telefonuyla taratarak onaylar.</li>
                    <li>Aday, bilgisayarda açılan ekrana adını, e-postasını ve bu OTP şifresini yazar.</li>
                    <li>Aday ardışık sınavlarını tamamlar; aralarda sizin belirlediğiniz sürede dinlenir.</li>
                  </ol>
                </div>
              </div>
            </div>

          </div>

          {/* Bölüm C: OTP Listesi ve Yönetimi (Indigo Tema) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-6 space-y-6 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-indigo-500" />
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-500/10 rounded-xl flex items-center justify-center border border-indigo-500/20">
                  <Key className="w-5 h-5 text-indigo-400" />
                </div>
                <div>
                  <h3 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">OTP Şifreleri ve Durum Takibi</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Üretilen tek kullanımlık aktif ve pasif şifrelerin durumunu izleyin ve yönetin.</p>
                </div>
              </div>

              <button
                onClick={fetchOtps}
                className="p-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 hover:border-indigo-500 hover:text-indigo-400 text-slate-400 rounded-xl transition-all"
                title="Şifreleri Yenile"
              >
                <RefreshCw className={`w-4 h-4 ${otpLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/5 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-800">
              <table className="w-full border-collapse text-left text-xs text-slate-700 dark:text-slate-300">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 text-slate-500 border-b border-slate-100 dark:border-white/5">
                    <th className="p-4 font-bold">Şifre</th>
                    <th className="p-4 font-bold">Durum</th>
                    <th className="p-4 font-bold">Sınav Sıralaması</th>
                    <th className="p-4 font-bold">Aday</th>
                    <th className="p-4 font-bold">Oluşturulma</th>
                    <th className="p-4 font-bold">Son Geçerlilik</th>
                    <th className="p-4 font-bold text-right">İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5 bg-slate-50/80 dark:bg-slate-900/20">
                  {otpLoading ? (
                    <tr>
                      <td colSpan={7} className="text-center p-8 text-slate-500">OTP listesi yükleniyor...</td>
                    </tr>
                  ) : (otpList?.length ?? 0) === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center p-8 text-slate-500">Gösterilecek OTP şifresi bulunmuyor.</td>
                    </tr>
                  ) : (
                    otpList.map((otp) => {
                      const statusInfo = getOtpStatus(otp);
                      let sequence = [];
                      try {
                        sequence = JSON.parse(otp.examsSequence);
                      } catch(e) {}
                      return (
                        <tr key={otp.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                          <td className="p-4 align-middle">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-black text-slate-900 dark:text-white text-sm bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-white/5 px-2.5 py-1 rounded-lg">
                                {otp.code}
                              </span>
                              <button
                                onClick={() => handleCopyText(otp.code, "OTP şifresi kopyalandı!")}
                                className="p-1.5 hover:bg-slate-100 dark:hover:bg-white/5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg transition-all"
                                title="Şifreyi Kopyala"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                          <td className="p-4 align-middle">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${statusInfo.style}`}>
                              {statusInfo.label}
                            </span>
                          </td>
                          <td className="p-4 align-middle max-w-[200px] truncate">
                            <div className="flex flex-wrap gap-1">
                              {sequence.map((examId: string, sIdx: number) => {
                                const matched = availableExams.find(ae => ae.id === examId);
                                return (
                                  <span key={examId} className="bg-slate-100 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-white/5 px-2 py-0.5 rounded text-[9px] font-bold">
                                    {sIdx + 1}. {matched ? matched.name : examId.substring(0,6)}
                                  </span>
                                );
                              })}
                            </div>
                          </td>
                          <td className="p-4 align-middle">
                            {otp.isUsed ? (
                              <div>
                                <div className="font-bold text-slate-700 dark:text-slate-300">{otp.candidateName}</div>
                                <div className="text-[10px] text-slate-500">{otp.candidateEmail}</div>
                              </div>
                            ) : (
                              <span className="text-slate-500 italic">Kullanılmadı</span>
                            )}
                          </td>
                          <td className="p-4 align-middle text-slate-500">
                            {new Date(otp.createdAt).toLocaleString("tr-TR")}
                          </td>
                          <td className="p-4 align-middle text-slate-500">
                            {new Date(otp.expiresAt).toLocaleString("tr-TR")}
                          </td>
                          <td className="p-4 align-middle">
                            <div className="flex gap-2 justify-end">
                              {otp.isLocked && (
                                <button
                                  onClick={() => handleUnlockOtp(otp.id)}
                                  className="p-2 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-400 rounded-xl border border-emerald-500/20 transition-all font-bold text-[10px] flex items-center gap-1"
                                  title="Kilidi Aç"
                                >
                                  <Unlock className="w-3.5 h-3.5" /> Aç
                                </button>
                              )}
                              <button
                                onClick={() => handleDeleteOtp(otp.id)}
                                className="p-2 bg-rose-600/10 hover:bg-rose-600/20 text-rose-400 rounded-xl border border-rose-500/20 transition-all"
                                title="OTP Sil"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}
      {activeTab === "permissions" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-6 space-y-6">
          <div className="border-b border-slate-100 dark:border-white/5 pb-4">
            <h3 className="text-lg font-black tracking-tight">Yeni Sınav Sorumlusu Ata</h3>
            <p className="text-xs text-slate-400 mt-1">Sınav modülünü yönetebilecek, link oluşturup sonuçları görebilecek şirket personel yetkilerini tanımlayın.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            <form onSubmit={handleAddPermission} className="space-y-4 bg-slate-50 dark:bg-slate-950/40 p-6 rounded-2xl border border-slate-200 dark:border-white/5">
              {isSuperAdmin && !selectedTenantId && (
                <p className="text-xs text-amber-600 dark:text-amber-400 italic">Yetki atamak için yukarıdan bir şirket seçin.</p>
              )}
              
              <div className="space-y-2">
                <label className="block text-[10px] font-black uppercase text-slate-500">
                  Şirket Çalışanlarını Seçin (Alfabetik / Aktif)
                </label>
                <input
                  type="text"
                  placeholder="Çalışan ara..."
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                  disabled={isSuperAdmin && !selectedTenantId}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-xl px-4 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-all disabled:opacity-50"
                />
                
                <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-xl p-3 max-h-48 overflow-y-auto space-y-1.5 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-800">
                  {isSuperAdmin && !selectedTenantId ? (
                    <div className="text-center text-xs text-slate-500 py-4 font-bold">Lütfen önce şirket seçin.</div>
                  ) : (filteredUsers?.length ?? 0) === 0 ? (
                    <div className="text-center text-xs text-slate-500 py-4 font-bold">Aktif çalışan bulunamadı.</div>
                  ) : (
                    filteredUsers.map((u: any) => {
                      const isChecked = selectedUserIds.includes(u.userId);
                      return (
                        <label key={u.userId} className="flex items-center gap-3 p-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg cursor-pointer transition-all">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              if (isChecked) {
                                setSelectedUserIds(selectedUserIds.filter(id => id !== u.userId));
                              } else {
                                setSelectedUserIds([...selectedUserIds, u.userId]);
                              }
                            }}
                            className="rounded border-white/10 bg-slate-900 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-slate-950"
                          />
                          <span className="text-xs text-slate-700 dark:text-slate-300">
                            {u.firstName} {u.lastName} <span className="text-slate-500">({"(" + (u.email || u.username) + ")"})</span>
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>
              
              <button
                type="submit"
                disabled={(isSuperAdmin && !selectedTenantId) || (selectedUserIds?.length ?? 0) === 0}
                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-indigo-600/20 transition-all text-xs"
              >
                {(selectedUserIds?.length ?? 0) > 0 ? `${(selectedUserIds?.length ?? 0)} Personel Ata` : "Sorumlu Olarak Ekle"}
              </button>
            </form>

            <div className="space-y-4">
              <h4 className="text-sm font-bold text-slate-400">Atanmış Yetkililer</h4>
              {(permissions?.length ?? 0) === 0 ? (
                <div className="text-xs text-slate-500 italic">Henüz atanmış sorumlu bulunmamaktadır.</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {permissions.map((p: any) => (
                    <div key={p.id} className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-2xl p-4 flex items-center justify-between gap-4">
                      <div>
                        <div className="font-bold text-xs text-slate-900 dark:text-white">
                          {p.user.firstName} {p.user.lastName}
                        </div>
                        <div className="text-[10px] text-slate-500">{p.user.username}</div>
                      </div>
                      <button
                        onClick={() => handleDeletePermission(p.userId)}
                        className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 p-2 rounded-xl border border-rose-500/20 transition-all"
                        title="Sorumluluk Yetkisini Kaldır"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. SEKME: SORU HAVUZU */}
      {activeTab === "questions" && isSuperAdmin && (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 dark:border-white/5 pb-4">
            <div>
              <h3 className="text-lg font-black tracking-tight">Soru Bankası</h3>
              <p className="text-xs text-slate-400 mt-1">Sistemdeki tüm sınav sorularını, zorluk derecelerini ve doğru cevap anahtarlarını inceleyin.</p>
            </div>
            <div className="flex items-center gap-3">
              <select
                value={selectedPrintExamType}
                onChange={(e) => setSelectedPrintExamType(e.target.value)}
                className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-all"
              >
                <option value="">Sınav Seçin (Yazdır)</option>
                <option value="ALL">Tüm Sınavlar (Başlıklar Dahil)</option>
                {Array.from(new Set((allQuestions || []).map(q => q.exam?.type))).filter(Boolean).map(type => {
                  const count = allQuestions.filter(q => q.exam?.type === type).length;
                  if (count === 0) return null;
                  const examTitle = allQuestions.find(q => q.exam?.type === type)?.exam?.title || type;
                  return <option key={type} value={type}>{examTitle} ({count} Soru)</option>;
                })}
              </select>
              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 px-3 py-2 rounded-xl transition-colors hover:bg-slate-50 dark:hover:bg-slate-900">
                <input 
                  type="checkbox" 
                  checked={showCorrectAnswers} 
                  onChange={(e) => setShowCorrectAnswers(e.target.checked)} 
                  className="rounded border-slate-700 bg-slate-800 text-indigo-500 focus:ring-indigo-500/20"
                />
                <span>Doğru cevabı belirt</span>
              </label>
              <button
                onClick={handlePrintQuestionBank}
                disabled={!selectedPrintExamType || (allQuestions?.length ?? 0) === 0}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-30 disabled:cursor-not-allowed text-white font-bold text-xs rounded-xl transition-all shadow-lg shadow-emerald-600/20 flex items-center gap-2"
              >
                <Printer className="w-3.5 h-3.5" />
                Yazdır
              </button>
              <button
                onClick={() => {
                  toast("Açılan pencerede hedef olarak 'PDF olarak kaydet' seçeneğini işaretleyiniz.", { icon: 'ℹ️' });
                  handlePrintQuestionBank();
                }}
                disabled={!selectedPrintExamType || (allQuestions?.length ?? 0) === 0}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-30 disabled:cursor-not-allowed text-white font-bold text-xs rounded-xl transition-all shadow-lg shadow-blue-600/20 flex items-center gap-2"
              >
                <Download className="w-3.5 h-3.5" />
                PDF Yap
              </button>
              <button
                onClick={fetchAllQuestions}
                disabled={loadingQuestions}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition-all shadow-lg shadow-indigo-600/20"
              >
                {loadingQuestions ? "Yükleniyor..." : "Yenile"}
              </button>
            </div>
          </div>

          {loadingQuestions ? (
            <div className="text-center py-12 text-slate-400 text-sm">Sorular yükleniyor...</div>
          ) : (allQuestions?.length ?? 0) === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm">Hiç soru bulunamadı.</div>
          ) : (
            <div className="space-y-8">
              {Array.from(new Set((allQuestions || []).map(q => q.exam?.type))).filter(Boolean).map(type => {
                const typeQuestions = allQuestions.filter(q => q.exam.type === type);
                if ((typeQuestions?.length ?? 0) === 0) return null;

                const getFriendlyTypeName = (t: string) => allQuestions.find(q => q.exam?.type === t)?.exam?.title || t;

                return (
                  <div key={type} className="space-y-4">
                    <h4 className="text-sm font-black text-indigo-400 uppercase tracking-wider border-l-4 border-indigo-500 pl-3">
                      {getFriendlyTypeName(type)} ({(typeQuestions?.length ?? 0)} Soru)
                    </h4>

                    <div className="grid grid-cols-1 gap-6">
                      {typeQuestions.map((q: any) => {
                        return (
                          <div key={q.id} className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-2xl p-6 space-y-4">
                            <div className="flex justify-between items-start gap-4">
                              <span className="text-[10px] font-black uppercase bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-1 rounded-lg">
                                Soru {q.orderNo}
                              </span>
                              <span className={"text-[10px] font-black uppercase px-2.5 py-1 rounded-lg border " + (
                                q.difficulty === "EASY" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                                q.difficulty === "MEDIUM" ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                                "bg-rose-500/10 text-rose-400 border-rose-500/20"
                              )}>
                                {q.difficulty === "EASY" ? "Kolay" : q.difficulty === "MEDIUM" ? "Orta" : "Zor"}
                              </span>
                            </div>

                            {q.paragraphText && (
                              <div className="bg-slate-100 dark:bg-slate-900/50 border border-slate-200 dark:border-white/5 rounded-xl p-4 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                                <div className="text-indigo-400 font-bold mb-2">Okuma Parçası / Paragraf:</div>
                                {q.paragraphText}
                              </div>
                            )}

                            <div className="text-sm font-bold text-slate-900 dark:text-white leading-relaxed">{q.questionText}</div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                              {["A", "B", "C", "D", "E"].map(option => {
                                const optionText = q["option" + option];
                                if (!optionText) return null;
                                const isCorrect = q.correctOption === option;

                                return (
                                  <div
                                    key={option}
                                    className={"flex items-center gap-3 p-3.5 rounded-xl border transition-all text-xs " + (
                                      isCorrect 
                                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300 font-bold" 
                                        : "bg-slate-100 dark:bg-slate-900/40 border-slate-200 dark:border-white/5 text-slate-600 dark:text-slate-400"
                                    )}
                                  >
                                    <span className={"w-6 h-6 rounded-lg flex items-center justify-center font-black text-[10px] " + (
                                      isCorrect 
                                        ? "bg-emerald-500 text-slate-950" 
                                        : "bg-slate-200 dark:bg-slate-950 text-slate-600 dark:text-slate-500 border border-slate-300 dark:border-white/5"
                                    )}>
                                      {option}
                                    </span>
                                    <span>{optionText}</span>
                                    {isCorrect && (
                                      <Check className="w-4 h-4 text-emerald-400 ml-auto flex-shrink-0" />
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* DETAY MODALI (INCELE) */}
      {selectedResult && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6 overflow-y-auto">
          <div className="max-w-3xl w-full bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-8 shadow-2xl relative my-8">
            <button
              onClick={() => {
                setSelectedResult(null);
                setResultDetail(null);
              }}
              className="absolute right-6 top-6 bg-slate-100 dark:bg-slate-950 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 p-2.5 rounded-xl transition-all border border-slate-200 dark:border-white/5 font-bold text-xs"
            >
              Kapat
            </button>

            <div className="mb-6">
              <h2 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">{selectedResult.candidateName} - Detay Analiz</h2>
              <p className="text-slate-500 text-xs mt-0.5">{selectedResult.exam.title} • {selectedResult.candidateEmail}</p>
            </div>

            {loadingDetail ? (
              <div className="py-12 text-center text-slate-500">Aday verileri ve davranış analizi yükleniyor...</div>
            ) : resultDetail ? (
              <div className="space-y-6">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-2xl p-4 space-y-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Şirket Benchmark Kıyası</span>
                    <div className="flex justify-between items-center text-xs mt-1">
                      <span className="text-slate-400">Aday Puanı</span>
                      <span className="font-extrabold text-slate-900 dark:text-white">{selectedResult.score} / 100</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Şirket Ortalama Puanı</span>
                      <span className="font-extrabold text-indigo-400">{resultDetail?.benchmark?.companyAverage} / 100</span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-900 h-2.5 rounded-full overflow-hidden mt-3 relative">
                      <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${selectedResult.score}%` }} />
                      <div className="absolute top-0 bottom-0 w-1 bg-red-500" style={{ left: `${resultDetail?.benchmark?.companyAverage}%` }} title="Şirket Ortalaması" />
                    </div>
                  </div>
                  
                  <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-2xl p-4 space-y-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Güvenlik Durumu</span>
                    <div className="flex justify-between items-center text-xs mt-1">
                      <span className="text-slate-400">Güven Skoru</span>
                      <span className={`font-black ${selectedResult.trustScore >= 80 ? 'text-emerald-400' : selectedResult.trustScore >= 50 ? 'text-amber-400' : 'text-rose-400'}`}>
                        % {selectedResult.trustScore}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">İhlal Log Sayısı</span>
                      <span className="font-bold text-slate-900 dark:text-white">{(resultDetail?.result?.securityLogs?.length ?? 0)}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-2xl p-5 space-y-2">
                  <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" /> AI Şüpheli Davranış Analiz Raporu
                  </span>
                  <p className="text-slate-700 dark:text-slate-300 text-xs leading-relaxed whitespace-pre-line bg-slate-100 dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-white/5">
                    {resultDetail?.result?.aiAnalysis || "Herhangi bir anomali bulunmamaktadır. Aday sınav kurallarına uygun davranmıştır."}
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-2xl p-5 space-y-3">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <BarChart2 className="w-3.5 h-3.5" /> Soru Başına Harcanan Süre (Saniye)
                  </span>
                  <div className="flex gap-1 items-end h-28 pt-4 overflow-x-auto">
                    {resultDetail?.result?.answers?.map((ans: any, idx: number) => {
                      const maxDuration = 120;
                      const percent = Math.min(100, (ans.timeSpentSeconds / maxDuration) * 100);
                      const isCorrect = ans.isCorrect;

                      return (
                        <div key={ans.id} className="flex-1 flex flex-col items-center min-w-[12px] group relative">
                          <div 
                            className={`w-full rounded-t ${isCorrect ? 'bg-indigo-500' : 'bg-slate-700'} hover:opacity-80 transition-all`}
                            style={{ height: `${percent || 2}%` }}
                          />
                          <div className="opacity-0 group-hover:opacity-100 absolute bottom-full mb-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 text-[9px] p-2 rounded-lg z-10 whitespace-nowrap">
                            Soru {idx + 1}: {ans.timeSpentSeconds} sn ({isCorrect ? 'Doğru' : 'Yanlış/Boş'})
                          </div>
                          <span className="text-[8px] text-slate-600 mt-1">{idx + 1}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {(resultDetail?.result?.securityLogs?.length ?? 0) > 0 && (
                  <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/5 rounded-2xl p-5 space-y-3">
                    <span className="text-[10px] font-bold text-red-400 uppercase tracking-wider flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" /> Güvenlik İhlal Günlüğü
                    </span>
                    <div className="space-y-2 max-h-[150px] overflow-y-auto">
                      {resultDetail?.result?.securityLogs?.map((log: any) => (
                        <div key={log.id} className="text-[11px] bg-slate-100 dark:bg-slate-900 border border-red-500/10 rounded-xl p-3 flex justify-between items-center text-slate-700 dark:text-slate-300">
                          <div>
                            <span className="font-extrabold text-red-400">{log.violationType}</span>: {log.details}
                          </div>
                          <span className="text-[9px] text-slate-600">{new Date(log.createdAt).toLocaleTimeString("tr-TR")}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            ) : null}
          </div>
        </div>
      )}

    </div>
  );
}
