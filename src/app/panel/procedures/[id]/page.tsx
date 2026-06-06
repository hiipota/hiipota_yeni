"use client";

import { useState, useEffect, useRef, use } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import {
  BookOpen, FileText, Calendar, User, Clock, AlertTriangle, CheckCircle2,
  ChevronLeft, ExternalLink, ShieldCheck, Download, History, Activity, Check, Link2, Lock
} from "lucide-react";

export default function ProcedureDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();

  // Authentication states
  const isLoaded = sessionStatus === "authenticated";
  const user = session?.user as any;
  const isManager = user?.role === "SUPER_ADMIN" || user?.role === "COMPANY_ADMIN" || user?.role === "HR_ADMIN" || user?.isAlsoEmployee;

  // Data States
  const [procedure, setProcedure] = useState<any>(null);
  const [versions, setVersions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Security Screen State (Blur when lost focus)
  const [isScreenFocused, setIsScreenFocused] = useState(true);

  // Read Tracker States
  const [timeSpent, setTimeSpent] = useState(0);
  const [hasConfirmed, setHasConfirmed] = useState(false);
  const [savingRead, setSavingRead] = useState(false);

  // References for tracking duration
  const timeSpentRef = useRef(0);
  const intervalId = useRef<NodeJS.Timeout | null>(null);

  // Security / Anti-Theft Protection Event Listeners
  useEffect(() => {
    if (!isLoaded || !procedure) return;

    // 1. Disable Right-Click Context Menu
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      alert("🔒 Güvenli Doküman Modu: Bu belgede sağ tıklama devre dışı bırakılmıştır.");
    };

    // 2. Disable Keyboard Shortcuts (Ctrl+P, Ctrl+S, Ctrl+U, F12, Ctrl+Shift+I etc.)
    const handleKeyDown = (e: KeyboardEvent) => {
      // Print (Ctrl + P)
      if ((e.ctrlKey || e.metaKey) && e.key === "p") {
        e.preventDefault();
        alert("🔒 Güvenli Doküman Modu: Bu belge yazdırılamaz.");
      }
      // Save Page (Ctrl + S)
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        alert("🔒 Güvenli Doküman Modu: Bu belge kaydedilemez.");
      }
      // View Source (Ctrl + U)
      if ((e.ctrlKey || e.metaKey) && e.key === "u") {
        e.preventDefault();
      }
      // DevTools (F12 or Ctrl+Shift+I / Ctrl+Shift+J / Ctrl+Shift+C)
      if (
        e.key === "F12" || 
        (e.ctrlKey && e.shiftKey && (e.key === "I" || e.key === "J" || e.key === "C" || e.key === "i" || e.key === "j" || e.key === "c"))
      ) {
        e.preventDefault();
        alert("🔒 Güvenli Doküman Modu: Geliştirici araçları engellenmiştir.");
      }
      // PrintScreen key check
      if (e.key === "PrintScreen") {
        navigator.clipboard.writeText("⚠️ GÜVENLİK UYARISI: Bu belgenin ekran görüntüsünün alınması yasaktır!");
        alert("🔒 Güvenli Doküman Modu: Ekran görüntüsü alma uyarısı tetiklendi.");
      }
    };

    // 3. Disable Text Copy / Cut
    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      alert("🔒 Güvenli Doküman Modu: Belge içeriği kopyalanamaz.");
    };

    // 4. Track Focus/Blur to prevent Snipping Tool capture
    const handleFocus = () => setIsScreenFocused(true);
    const handleBlur = () => setIsScreenFocused(false);

    window.addEventListener("contextmenu", handleContextMenu);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("copy", handleCopy);
    window.addEventListener("cut", handleCopy);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("blur", handleBlur);

    // Dynamic print blocking stylesheet
    const styleElement = document.createElement("style");
    styleElement.id = "anti-print-styles";
    styleElement.innerHTML = `
      @media print {
        body { display: none !important; }
        html { display: none !important; }
      }
    `;
    document.head.appendChild(styleElement);

    return () => {
      window.removeEventListener("contextmenu", handleContextMenu);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("copy", handleCopy);
      window.removeEventListener("cut", handleCopy);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("blur", handleBlur);
      const printStyle = document.getElementById("anti-print-styles");
      if (printStyle) printStyle.remove();
    };
  }, [isLoaded, procedure]);

  // Fetch procedure details
  const fetchProcedure = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/procedures/${id}`);
      if (res.ok) {
        const data = await res.json();
        setProcedure(data);
        const userRead = data.reads?.[0];
        if (userRead) {
          setHasConfirmed(userRead.isConfirmed);
          setTimeSpent(userRead.readDuration);
          timeSpentRef.current = userRead.readDuration;
        }
      } else {
        alert("Prosedüre erişim yetkiniz bulunmamaktadır veya prosedür silinmiştir.");
        router.push("/panel/procedures");
      }

      // Fetch versions if manager
      if (isManager) {
        const verRes = await fetch(`/api/procedures/${id}/versions`);
        if (verRes.ok) {
          const verData = await verRes.json();
          setVersions(verData);
        }
      }
      setLoading(false);
    } catch (e) {
      console.error(e);
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isLoaded) {
      fetchProcedure();
    }
  }, [isLoaded, id]);

  // Read Time Tracker Timer
  useEffect(() => {
    if (procedure && !hasConfirmed && isScreenFocused) {
      // Start timer
      intervalId.current = setInterval(() => {
        timeSpentRef.current += 1;
        setTimeSpent(prev => prev + 1);

        // Auto-save read duration to API every 10 seconds
        if (timeSpentRef.current % 10 === 0) {
          saveProgress(10, false);
        }
      }, 1000);
    }

    return () => {
      // Clear timer and save final progress when unmounting
      if (intervalId.current) {
        clearInterval(intervalId.current);
      }
      if (procedure && !hasConfirmed) {
        const remainder = timeSpentRef.current % 10;
        if (remainder > 0) {
          saveProgress(remainder, false);
        }
      }
    };
  }, [procedure, hasConfirmed, isScreenFocused]);

  // Save progress to API
  const saveProgress = async (durationSec: number, confirmRead: boolean) => {
    if (durationSec === 0 && !confirmRead) return;
    try {
      setSavingRead(true);
      const res = await fetch(`/api/procedures/${id}/read`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          readDuration: durationSec,
          isConfirmed: confirmRead
        })
      });
      if (res.ok) {
        if (confirmRead) {
          setHasConfirmed(true);
          if (intervalId.current) {
            clearInterval(intervalId.current);
          }
        }
      }
      setSavingRead(false);
    } catch (e) {
      console.error(e);
      setSavingRead(false);
    }
  };

  // Click handler for confirmation checkbox
  const handleConfirmRead = () => {
    if (hasConfirmed) return;
    const lastChunk = timeSpentRef.current % 10;
    saveProgress(lastChunk, true);
  };

  if (!isLoaded || loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950 text-white">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
          <span className="text-sm font-black tracking-widest uppercase">Doküman Yükleniyor...</span>
        </div>
      </div>
    );
  }

  // Calculate read time requirements
  const targetReadTime = procedure.readTimeEstimate || 0;
  const remainingTime = Math.max(0, targetReadTime - timeSpent);
  const isReadTimeSatisfied = timeSpent >= targetReadTime;

  // Diagonal Watermark text generation containing reader identity (Deterrent for physical camera leaks)
  const watermarkText = `${user?.email || 'SECURE'} - TEKNOPARK - ${format(new Date(), "dd.MM.yyyy")}`;
  const svgWatermark = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="250" height="150" viewBox="0 0 250 150"><text x="20" y="80" fill="gray" font-size="9" font-family="sans-serif" transform="rotate(-28 20 80)" opacity="0.08" font-weight="bold">${watermarkText}</text></svg>`;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8 flex flex-col gap-6 select-none">
      
      {/* Back to list */}
      <div className="flex justify-between items-center border-b border-white/5 pb-4 shrink-0">
        <Link
          href="/panel/procedures"
          className="flex items-center gap-2 text-xs font-black uppercase text-slate-400 hover:text-white transition-all"
        >
          <ChevronLeft className="w-4 h-4" /> Prosedür Listesi
        </Link>
        <div className="flex items-center gap-2">
          {procedure.isMandatory && (
            <span className="px-3 py-1.5 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-xl text-[9px] font-black uppercase tracking-wider flex items-center gap-1.5 animate-pulse">
              <AlertTriangle className="w-3.5 h-3.5" /> ZORUNLU OKUMA
            </span>
          )}
          <span className="px-3 py-1.5 bg-slate-500/10 text-slate-400 border border-white/5 rounded-xl text-[9px] font-black uppercase tracking-wider">
            Versiyon V{procedure.version}
          </span>
        </div>
      </div>

      {/* Main Grid */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        
        {/* Left Column: Notion-like minimal reading view with watermarking and anti-screenshot blurs */}
        <div className="lg:col-span-3 bg-white/[0.01] border border-white/5 rounded-3xl p-6 md:p-8 flex flex-col gap-6 relative overflow-hidden">
          
          {/* SECURE WATERMARK COVER OVER THE READING AREA */}
          <div 
            className="absolute inset-0 pointer-events-none z-30 select-none"
            style={{ backgroundImage: `url('${svgWatermark}')`, backgroundRepeat: 'repeat' }}
          />

          {/* Header Title */}
          <div>
            <h1 className="text-xl md:text-3xl font-black uppercase tracking-tight text-white leading-tight">
              {procedure.title}
            </h1>
            
            <div className="flex flex-wrap items-center gap-4 mt-4 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              <span className="flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-indigo-400" />
                {procedure.author?.firstName} {procedure.author?.lastName}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                Son Güncelleme: {format(new Date(procedure.updatedAt), "dd MMMM yyyy", { locale: tr })}
              </span>
              {procedure.department && (
                <>
                  <span>•</span>
                  <span>Departman: {procedure.department}</span>
                </>
              )}
            </div>
          </div>

          {/* Warning Banner for Unread Mandatory */}
          {procedure.isMandatory && !hasConfirmed && (
            <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-start gap-3 relative z-10">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-black text-white uppercase">Bu Prosedürü Okumanız Zorunludur</h4>
                <p className="text-[10px] text-slate-300 mt-1">
                  Bu belge şirket iç tüzüğü / operasyon gereği zorunlu okuma sınıfındadır. 
                  {procedure.mandatoryDeadline && ` Son okuma tarihi: ${format(new Date(procedure.mandatoryDeadline), "dd MMMM yyyy", { locale: tr })}.`}
                  Okumayı tamamladıktan sonra alt kısımdaki onay butonunu işaretleyiniz.
                </p>
              </div>
            </div>
          )}

          {/* Reading content block with Blur/Secure state */}
          <div className="relative border-t border-b border-white/5 py-6 min-h-[250px] flex flex-col justify-center">
            
            {/* Blurr overlay shown if focus is lost (Prevents Snipping tools, Alt-Tab screenshorts) */}
            {!isScreenFocused ? (
              <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xl z-20 flex flex-col items-center justify-center text-center p-6 transition-all duration-300 border border-white/5 rounded-2xl">
                <Lock className="w-8 h-8 text-indigo-400 animate-bounce mb-3" />
                <h4 className="text-sm font-black text-white uppercase tracking-wider">🔒 GÜVENLİ OKUMA AKTİF</h4>
                <p className="text-[10px] text-slate-400 max-w-sm mt-1 leading-relaxed">
                  Ekran odağını kaybettiği veya arka plana alındığı için içerik gizlenmiştir. Okumaya devam etmek için lütfen pencereye odaklanın.
                </p>
              </div>
            ) : null}

            {procedure.content ? (
              <div 
                className="text-xs md:text-sm text-slate-200 leading-relaxed font-sans whitespace-pre-line select-none"
                style={{ WebkitUserSelect: 'none', userSelect: 'none' }} // Hard lock copy/paste selection
                dangerouslySetInnerHTML={{ __html: procedure.content }}
              ></div>
            ) : (
              <div className="text-xs text-slate-500 italic py-4">Metin içeriği bulunmuyor.</div>
            )}
          </div>

          {/* PDF Preview (No download for normal users, only for managers) */}
          {procedure.fileUrl && (
            <div className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl flex items-center justify-between gap-4 relative z-10">
              <div className="flex items-center gap-2">
                <FileText className="w-6 h-6 text-indigo-400" />
                <div>
                  <h4 className="text-xs font-bold text-white uppercase">Ek Doküman Mevcut (PDF)</h4>
                  <p className="text-[9px] text-slate-400">Bu belgenin e-imzalı PDF dokümanı bulunmaktadır.</p>
                </div>
              </div>
              
              {isManager ? (
                <a
                  href={procedure.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" /> Dokümanı İndir (Yönetici)
                </a>
              ) : (
                <span className="px-3.5 py-2 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-xl text-[9px] font-black uppercase tracking-wider flex items-center gap-1">
                  🔒 İndirme Kısıtlandı
                </span>
              )}
            </div>
          )}

          {/* Read Confirmation Checker (Timer based) */}
          <div className="mt-4 p-5 bg-white/[0.01] border border-white/5 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative z-10">
            <div>
              <h4 className="text-xs font-black text-white uppercase flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-indigo-400" /> Okuma Doğrulaması
              </h4>
              <p className="text-[10px] text-slate-400 mt-1">
                {hasConfirmed 
                  ? "Bu prosedürü okuduğunuzu onayladınız." 
                  : `Prosedürü en az ${Math.ceil(targetReadTime / 60)} dakika incelemeniz beklenmektedir. Sayaç aktif çalışıyor.`}
              </p>
            </div>

            {hasConfirmed ? (
              <span className="px-4 py-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> OKUNDU İŞARETLENDİ
              </span>
            ) : (
              <div className="flex flex-col sm:items-end gap-2 w-full sm:w-auto">
                {!isReadTimeSatisfied && (
                  <span className="text-[10px] font-bold text-amber-500 flex items-center gap-1 uppercase tracking-wide">
                    <Clock className="w-3.5 h-3.5 animate-spin" /> Kalan Okuma Süresi: {remainingTime} Saniye
                  </span>
                )}
                
                <button
                  onClick={handleConfirmRead}
                  disabled={!isReadTimeSatisfied || savingRead || !isScreenFocused}
                  className={`w-full sm:w-auto px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
                    isReadTimeSatisfied && isScreenFocused
                      ? "bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer shadow-lg shadow-indigo-600/25" 
                      : "bg-white/5 text-slate-500 border border-white/5 cursor-not-allowed"
                  }`}
                >
                  <Check className="w-4 h-4" /> Okudum ve Anladım
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Relations, Logs, Versions */}
        <div className="flex flex-col gap-6 relative z-10">
          
          {/* Related Procedures (Relations) */}
          <div className="p-5 bg-white/[0.01] border border-white/5 rounded-3xl flex flex-col gap-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-indigo-400 flex items-center gap-1.5 border-b border-white/5 pb-2">
              <Link2 className="w-4 h-4" /> İlişkili Prosedürler
            </h3>
            
            <div className="flex flex-col gap-2.5">
              {procedure.relationsFrom?.map((rel: any) => (
                <Link
                  href={`/panel/procedures/${rel.toProcedureId}`}
                  key={rel.id}
                  className="p-3 bg-white/[0.01] hover:bg-white/[0.02] border border-white/5 hover:border-white/10 rounded-xl flex justify-between items-center transition-all group"
                >
                  <span className="text-xs font-bold text-white uppercase truncate max-w-[150px]">{rel.toProcedure?.title}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-white transition-colors" />
                </Link>
              ))}
              {procedure.relationsFrom?.length === 0 && (
                <p className="text-[10px] text-slate-500 italic py-2">İlişkili bir prosedür bulunmuyor.</p>
              )}
            </div>
          </div>

          {/* Revision History (For Managers Only) */}
          {isManager && (
            <div className="p-5 bg-white/[0.01] border border-white/5 rounded-3xl flex flex-col gap-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-indigo-400 flex items-center gap-1.5 border-b border-white/5 pb-2">
                <History className="w-4 h-4" /> Revizyon Geçmişi
              </h3>
              
              <div className="flex flex-col gap-3 max-h-48 overflow-y-auto pr-1">
                {versions.map((ver) => (
                  <div key={ver.id} className="p-3 bg-white/[0.01] border border-white/5 rounded-xl text-[10px] flex flex-col gap-1">
                    <div className="flex justify-between items-center font-bold text-white">
                      <span>Versiyon V{ver.version}</span>
                      <span className="text-slate-400">{format(new Date(ver.createdAt), "dd.MM.yyyy")}</span>
                    </div>
                    <p className="text-slate-400 mt-1 italic">"{ver.changeLog || 'Revizyon yapıldı.'}"</p>
                    <span className="text-[9px] text-slate-500 mt-0.5">Yazar: {ver.updatedBy?.firstName} {ver.updatedBy?.lastName}</span>
                  </div>
                ))}
                {versions.length === 0 && (
                  <p className="text-[10px] text-slate-500 italic py-2">Eski bir revizyon bulunmuyor.</p>
                )}
              </div>
            </div>
          )}

          {/* Audit Logs (For Managers Only) */}
          {isManager && (
            <div className="p-5 bg-white/[0.01] border border-white/5 rounded-3xl flex flex-col gap-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-indigo-400 flex items-center gap-1.5 border-b border-white/5 pb-2">
                <Activity className="w-4 h-4" /> Son Hareketler
              </h3>
              
              <div className="flex flex-col gap-2.5 max-h-48 overflow-y-auto pr-1">
                {procedure.logs?.slice(0, 5).map((log: any) => (
                  <div key={log.id} className="p-2.5 bg-white/[0.01] border border-white/5 rounded-lg text-[9px] flex flex-col gap-0.5">
                    <div className="flex justify-between text-slate-500">
                      <span className="font-bold text-indigo-400 uppercase">{log.action}</span>
                      <span>{format(new Date(log.createdAt), "dd.MM.yyyy HH:mm")}</span>
                    </div>
                    <span className="text-slate-300 mt-0.5 font-bold">{log.user?.username || 'Sistem'}</span>
                  </div>
                ))}
                {procedure.logs?.length === 0 && (
                  <p className="text-[10px] text-slate-500 italic py-2">Log kaydı bulunmuyor.</p>
                )}
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
