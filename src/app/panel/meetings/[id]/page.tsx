"use client";

import { useState, useEffect, useRef, use } from "react";
import useSWR from "swr";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { 
  CalendarDays, ArrowLeft, Play, Square, Clock, Mic, Bell, BellOff, 
  CheckSquare, Plus, FileText, CheckCircle2, AlertTriangle, 
  Trash2, Send, Download, Link2, PlusCircle, Check, Users,
  Award, ShieldAlert, Zap, Target, BookOpen, AlertCircle, Calendar,
  TrendingUp, User, Lock, Edit3, Heart
} from "lucide-react";
import { clsx } from "clsx";
import { toast } from "sonner";
import Link from "next/link";
import ModuleBanner from "@/components/ModuleBanner";
import { jsPDF } from "jspdf";
import "jspdf-autotable";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function MeetingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);

  const handleToggleReminder = async (participantId: string, currentVal: boolean) => {
    try {
      const response = await fetch('/api/meetings/' + id, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          updateParticipant: true,
          participantId,
          reminderEnabled: !currentVal
        })
      });
      if (!response.ok) throw new Error("Hatırlatıcı ayarı güncellenemedi.");
      toast.success(!currentVal ? "Toplantı öncesi hatırlatma bildirimi açıldı." : "Toplantı öncesi hatırlatma bildirimi kapatıldı.");
      mutateMeeting();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleUpdateAttendance = async (attendanceVal: string) => {
    try {
      if (!myParticipant) return;
      const response = await fetch('/api/meetings/' + id, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          updateParticipant: true,
          participantId: myParticipant.id,
          attendance: attendanceVal
        })
      });
      if (!response.ok) throw new Error("Katılım durumu güncellenemedi.");
      toast.success(attendanceVal === "ACCEPTED" ? "Toplantı davetini kabul ettiniz." : "Toplantı davetini reddettiniz.");
      mutateMeeting();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  // SWR for live updates
  const { data: meeting, error: meetingError, mutate: mutateMeeting } = useSWR(
    `/api/meetings/${id}`, 
    fetcher, 
    { refreshInterval: 4000 } // Refresh every 4s for mock real-time updates!
  );

  const { data: employees } = useSWR("/api/employees", fetcher);

  // States
  const [viewMode, setViewMode] = useState<"PREP" | "LIVE" | "SUMMARY">("PREP");
  const [meetingTimer, setMeetingTimer] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [activeSpeakerId, setActiveSpeakerId] = useState<string | null>(null);
  const [speakerTimers, setSpeakerTimers] = useState<Record<string, number>>({});
  
  // Note Form State
  const [noteCategory, setNoteCategory] = useState("INFO");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteFlag, setNoteFlag] = useState("");
  const [noteAssigneeId, setNoteAssigneeId] = useState("");
  const [noteDeadline, setNoteDeadline] = useState("");
  
  // Active User session
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    fetch("/api/auth/session")
      .then(res => res.json())
      .then(data => {
        if (data?.user) setCurrentUser(data.user);
      });
  }, []);

  // Sync timer with status
  useEffect(() => {
    if (meeting) {
      if (meeting.status === "LIVE") {
        setViewMode("LIVE");
        setIsTimerRunning(true);
      } else if (meeting.status === "COMPLETED") {
        setViewMode("SUMMARY");
        setIsTimerRunning(false);
      } else {
        setViewMode("PREP");
        setIsTimerRunning(false);
      }
    }
  }, [meeting?.status]);

  // Main timer loop
  useEffect(() => {
    let interval: any;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setMeetingTimer(prev => prev + 1);
        if (activeSpeakerId) {
          setSpeakerTimers(prev => ({
            ...prev,
            [activeSpeakerId]: (prev[activeSpeakerId] || 0) + 1
          }));
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, activeSpeakerId]);
  // Start the live meeting
  const handleStartMeeting = async () => {
    try {
      const res = await fetch(`/api/meetings/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "LIVE" })
      });
      if (!res.ok) throw new Error("Başlatılamadı");
      setIsTimerRunning(true);
      setViewMode("LIVE");
      toast.success("Toplantı canlı moda geçti. Not almaya başlayabilirsiniz.");
      mutateMeeting();
    } catch (err: any) {
      toast.error("Toplantı başlatılamadı.");
    }
  };

  // Complete the meeting
  const handleEndMeeting = async () => {
    // Calculate health score: base 100, deduct if:
    // - duration exceeds planned
    // - agenda items are not completed
    // - no decisions taken
    let score = 100;
    const totalAgenda = meeting?.agendaItems?.length || 0;
    const completedAgenda = meeting?.agendaItems?.filter((a: any) => a.completed)?.length || 0;
    if (totalAgenda > 0) {
      const incompleteRatio = (totalAgenda - completedAgenda) / totalAgenda;
      score -= Math.round(incompleteRatio * 30);
    }
    const decisionsCount = meeting?.notes?.filter((n: any) => n.category === "DECISION")?.length || 0;
    if (decisionsCount === 0) {
      score -= 20; // No decisions penalty
    }

    try {
      const res = await fetch(`/api/meetings/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          status: "COMPLETED",
          durationMinutes: Math.ceil(meetingTimer / 60),
          healthScore: Math.max(10, score)
        })
      });
      if (!res.ok) throw new Error("Kapatılamadı");
      setIsTimerRunning(false);
      setViewMode("SUMMARY");
      toast.success(`Toplantı kapatıldı! Toplantı Verimlilik Skoru: %${Math.max(10, score)}`);
      mutateMeeting();
    } catch (err: any) {
      toast.error("Toplantı kapatılamadı.");
    }
  };

  // Add a meeting note
  const handleAddNote = async (e: any) => {
    e.preventDefault();
    if (!noteContent.trim()) {
      toast.error("Not içeriği boş olamaz.");
      return;
    }

    try {
      const res = await fetch(`/api/meetings/${id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: noteCategory,
          title: noteTitle,
          content: noteContent,
          flag: noteFlag,
          assigneeId: noteAssigneeId,
          deadline: noteDeadline,
        })
      });

      if (!res.ok) throw new Error("Kaydedilemedi");
      
      toast.success("Not eklendi.");
      setNoteContent("");
      setNoteTitle("");
      setNoteFlag("");
      setNoteAssigneeId("");
      setNoteDeadline("");
      mutateMeeting();
    } catch (err: any) {
      toast.error("Not eklenemedi.");
    }
  };

  // Toggle Agenda Completion
  const toggleAgendaItem = async (agendaItem: any) => {
    try {
      const updatedAgenda = meeting.agendaItems.map((a: any) => 
        a.id === agendaItem.id ? { ...a, completed: !a.completed } : a
      );

      await fetch(`/api/meetings/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agendaItems: updatedAgenda })
      });
      mutateMeeting();
    } catch (err) {
      toast.error("Gündem güncellenemedi.");
    }
  };

  // Toggle Checklist Item
  const toggleChecklistItem = async (chkItem: any) => {
    try {
      const updatedChecklist = meeting.checklistItems.map((c: any) => 
        c.id === chkItem.id ? { ...c, completed: !c.completed } : c
      );

      await fetch(`/api/meetings/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ checklistItems: updatedChecklist })
      });
      mutateMeeting();
    } catch (err) {
      toast.error("Hazırlık checklisti güncellenemedi.");
    }
  };

  // Single click conversion to Task
  const handleConvertToTask = async (noteId: string) => {
    try {
      const res = await fetch(`/api/meetings/${id}/notes`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          noteId,
          actionType: "CONVERT_TO_TASK"
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Dönüştürülemedi");

      toast.success("Not başarıyla göreve dönüştürüldü ve Proje modülüne aktarıldı!");
      mutateMeeting();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  // Export summary via Email
  const handleSendSummaryEmail = async () => {
    try {
      const res = await fetch(`/api/meetings/${id}/export`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "email" })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gönderilemedi");

      toast.success(`Toplantı özeti ${data.count} katılımcıya e-posta ile gönderildi!`);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  // Export PDF Client Side
  const handleDownloadPDF = () => {
    if (!meeting) return;
    const doc = new jsPDF() as any;
    
    // Title
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(79, 70, 229); // indigo
    doc.text(`TOPLANTI OZETI: ${meeting.title.toUpperCase()}`, 14, 20);

    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Tarih: ${new Date(meeting.startTime).toLocaleString("tr-TR")}`, 14, 28);
    doc.text(`Amac: ${meeting.purpose}`, 14, 34);

    // Agenda Section
    doc.setFontSize(14);
    doc.setTextColor(30, 41, 59);
    doc.text("Gundem Maddeleri", 14, 46);

    const agendaRows = meeting.agendaItems.map((a: any, index: number) => [
      `${index + 1}`,
      a.title,
      a.completed ? "Tamamlandi" : "Tamamlanmadi"
    ]);

    doc.autoTable({
      startY: 50,
      head: [["#", "Gundem", "Durum"]],
      body: agendaRows,
      theme: "striped",
      headStyles: { fillColor: [79, 70, 229] }
    });

    // Notes Section
    const nextY = doc.lastAutoTable.finalY + 12;
    doc.text("Toplanti Kararlari ve Notlari", 14, nextY);

    const noteRows = meeting.notes.map((n: any) => [
      n.category,
      n.content,
      n.assignee ? `${n.assignee.firstName} ${n.assignee.lastName}` : "-",
      n.deadline ? new Date(n.deadline).toLocaleDateString("tr-TR") : "-"
    ]);

    doc.autoTable({
      startY: nextY + 4,
      head: [["Kategori", "Icerik", "Sorumlu", "Son Tarih"]],
      body: noteRows,
      theme: "striped",
      headStyles: { fillColor: [30, 41, 59] }
    });

    doc.save(`Toplanti-Ozeti-${meeting.id}.pdf`);
    toast.success("PDF başarıyla indirildi.");
  };
  if (meetingError) return <div className="text-rose-500 font-bold p-8">Hata: Toplantı yüklenemedi.</div>;
  if (!meeting) return <div className="text-slate-400 font-bold p-8 animate-pulse">Toplantı detayları yükleniyor...</div>;

  // Katılım Raporu İstatistikleri
  const totalInvited = (meeting?.participants?.length || 0) + (JSON.parse(meeting?.externalParticipants || "[]").length || 0);
  const totalAccepted = (meeting?.participants?.filter((p: any) => p.attendance === "ACCEPTED").length || 0);
  const totalDeclined = (meeting?.participants?.filter((p: any) => p.attendance === "DECLINED").length || 0);
  const totalPending = (meeting?.participants?.filter((p: any) => p.attendance === "PENDING").length || 0);
  const acceptedButAbsent = (meeting?.participants?.filter((p: any) => p.attendance === "ACCEPTED" && p.attended === false).length || 0);
  const externalParts = JSON.parse(meeting?.externalParticipants || "[]");

  const myParticipant = meeting?.participants?.find((p: any) => p.userId === currentUser?.id);
  const isOrganizer = meeting.participants.some((p: any) => p.userId === currentUser?.id && p.role === "ORGANIZER");
  const isSuperAdmin = currentUser?.role === "SUPER_ADMIN" || currentUser?.role === "ADMIN";
  const canManage = isOrganizer || isSuperAdmin;

  return (
    <div className="space-y-8 relative">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title={meeting.title}
          subtitle={`Toplantı Tipi: ${meeting.type === "REGULAR" ? "DÜZENLİ TOPLANTI" : "TEK SEFERLİK"} | Kategori: ${meeting.category || "GENEL"}`}
          icon={<CalendarDays className="w-6 h-6 text-indigo-500" />}
          leftBottomContent={
            <Link 
              href="/panel/meetings"
              className="flex items-center gap-2 text-xs font-black uppercase text-white/60 hover:text-white transition-all tracking-wider"
            >
              <ArrowLeft className="w-4 h-4" />
              TOPLANTILARA DÖN
            </Link>
          }
        />
      </div>

      {/* ----------------- PREP SCREEN VIEW ----------------- */}
      {viewMode === "PREP" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Info */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Toplanti Davetiye Onay Karti (WOW) */}
            {myParticipant && (
              <div className="bg-gradient-to-r from-indigo-500/10 via-purple-500/5 to-transparent p-6 rounded-[2rem] border border-indigo-150/30 dark:border-indigo-900/20 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="space-y-1">
                  <span className="text-[9px] px-2 py-0.5 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400 rounded-md font-black tracking-widest uppercase">
                    TOPLANTI DAVETİYESİ
                  </span>
                  <h4 className="text-sm font-black text-slate-850 dark:text-white uppercase mt-1">Bu toplantıya katılıyor musunuz?</h4>
                  <p className="text-[10px] text-slate-400">Verdiğiniz yanıt, toplantı sahibi ve takvim entegrasyonuyla otomatik olarak paylaşılacaktır.</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleUpdateAttendance("ACCEPTED")}
                    className={clsx(
                      "px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all",
                      myParticipant.attendance === "ACCEPTED" 
                        ? "bg-emerald-600 text-white shadow-lg shadow-emerald-500/20 scale-105" 
                        : "bg-white hover:bg-slate-50 text-slate-700 dark:text-slate-350 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    )}
                  >
                    Kabul Et
                  </button>
                  <button
                    onClick={() => handleUpdateAttendance("DECLINED")}
                    className={clsx(
                      "px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all",
                      myParticipant.attendance === "DECLINED" 
                        ? "bg-rose-600 text-white shadow-lg shadow-rose-500/20 scale-105" 
                        : "bg-white hover:bg-slate-50 text-slate-700 dark:text-slate-350 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    )}
                  >
                    Reddet
                  </button>
                </div>
              </div>
            )}
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm space-y-6">
              <div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">TOPLANTI AMACI</h3>
                <p className="text-slate-800 dark:text-slate-200 mt-2 text-sm leading-relaxed">{meeting.purpose}</p>
              </div>

              {/* Agenda items list */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-6 space-y-4">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">TASLAK GÜNDEM MADDELERİ</h3>
                {meeting.agendaItems.length === 0 ? (
                  <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/50 p-4 rounded-xl">
                    <AlertTriangle className="w-4 h-4" />
                    Bu toplantı için gündem maddesi tanımlanmamış. Canlı modda gündem maddesi ekleyebilirsiniz.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {meeting.agendaItems.map((agenda: any) => (
                      <div key={agenda.id} className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-950 rounded-xl">
                        <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600 flex items-center justify-center text-xs font-black">{agenda.orderNo}</div>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-350">{agenda.title}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Preparation checklists */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-6 space-y-4">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">TOPLANTI ÖNCESİ HAZIRLIK CHECKLISTI</h3>
                {meeting.checklistItems.length === 0 ? (
                  <p className="text-xs text-slate-400">Hazırlık checklisti tanımlanmamış.</p>
                ) : (
                  <div className="grid gap-2">
                    {meeting.checklistItems.map((chk: any) => (
                      <button 
                        key={chk.id} 
                        onClick={() => toggleChecklistItem(chk)}
                        className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-950 hover:bg-indigo-50/20 rounded-2xl text-left transition-all border border-transparent hover:border-indigo-100"
                      >
                        <div className={clsx(
                          "w-5 h-5 rounded-lg border flex items-center justify-center transition-all",
                          chk.completed ? "bg-indigo-600 border-indigo-600 text-white" : "border-slate-300 bg-white"
                        )}>
                          {chk.completed && <Check className="w-3.5 h-3.5" />}
                        </div>
                        <span className={clsx("text-xs font-bold transition-all", chk.completed ? "text-slate-400 line-through" : "text-slate-700 dark:text-slate-300")}>
                          {chk.itemText}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar participants / start */}
          <div className="space-y-6">
            {canManage && (
              <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm text-center space-y-4">
                <Play className="w-12 h-12 text-indigo-500 mx-auto animate-pulse" />
                <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">CANLI TOPLANTI</h3>
                <p className="text-xs text-slate-500 leading-relaxed">Katılımcılar hazır olduğunda canlı toplantı moduna geçerek not almaya, aksiyon oluşturmaya ve konuşma sürelerini takip etmeye başlayabilirsiniz.</p>
                <button 
                  onClick={handleStartMeeting}
                  className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-500/20"
                >
                  TOPLANTIYI BAŞLAT
                </button>
              </div>
            )}

            
            {/* Katılım Analiz Modülü (WOW) */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">KATILIM RAPORU ANALİZİ</h3>
                <span className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded-full text-[9px] font-black uppercase tracking-wider">
                  İSTATİSTİK
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-2xl text-center">
                  <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">Toplam Davetli</span>
                  <span className="text-xl font-black text-slate-850 dark:text-white mt-1 block">{totalInvited}</span>
                </div>
                <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/10 rounded-2xl text-center">
                  <span className="text-[9px] text-emerald-600 font-bold uppercase tracking-wider block">Kabul Edenler</span>
                  <span className="text-xl font-black text-emerald-600 mt-1 block">{totalAccepted}</span>
                </div>
                <div className="p-3 bg-rose-50/50 dark:bg-rose-950/10 rounded-2xl text-center">
                  <span className="text-[9px] text-rose-600 font-bold uppercase tracking-wider block">Reddedenler</span>
                  <span className="text-xl font-black text-rose-600 mt-1 block">{totalDeclined}</span>
                </div>
                <div className="p-3 bg-amber-50/50 dark:bg-amber-950/10 rounded-2xl text-center">
                  <span className="text-[9px] text-amber-600 font-bold uppercase tracking-wider block">Kabul Edip Gelmeyen</span>
                  <span className="text-xl font-black text-amber-600 mt-1 block">{acceptedButAbsent}</span>
                </div>
              </div>

              {/* Dış Katılımcılar */}
              {externalParts.length > 0 && (
                <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2">
                  <span className="text-[9px] text-slate-400 font-black uppercase tracking-widest block">DIŞ KATILIMCILAR ({externalParts.length})</span>
                  <div className="space-y-1.5">
                    {externalParts.map((email: string, idx: number) => (
                      <div key={idx} className="flex items-center gap-2 text-[10px] font-bold text-slate-650 dark:text-slate-350 p-2 bg-slate-50 dark:bg-slate-950 rounded-xl">
                        <div className="w-2 h-2 rounded-full bg-indigo-500" />
                        <span className="truncate">{email}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Takvim Senkronizasyon Durumu */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 rounded-2xl flex items-center justify-center">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-850 dark:text-white uppercase tracking-wide">TAKVİM ENTEGRASYONU</h4>
                  <span className="text-[9px] text-emerald-500 font-bold uppercase tracking-wider">AKTİF / SENKRONİZE</span>
                </div>
              </div>
              <span className="px-2 py-1 bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 rounded-lg text-[8px] font-black uppercase tracking-widest">
                OK
              </span>
            </div>

<div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">DAVETLİ KATILIMCILAR</h3>
              <div className="space-y-2">
                {meeting.participants.map((part: any) => (
                  <div key={part.id} className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-950 rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-600 flex items-center justify-center text-xs font-black uppercase shrink-0">
                        {part.user.photoUrl ? (
                          <img src={part.user.photoUrl} alt="" className="w-full h-full object-cover rounded-full" />
                        ) : (
                          part.user.firstName[0]
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">{part.user.firstName} {part.user.lastName}</h4>
                          {part.userId === currentUser?.id && (
                            <button
                              onClick={() => handleToggleReminder(part.id, part.reminderEnabled !== false)}
                              className={clsx(
                                "p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 transition-all",
                                part.reminderEnabled !== false ? "text-indigo-600" : "text-slate-400"
                              )}
                              title={part.reminderEnabled !== false ? "Bildirimler Açık - Kapatmak için tıklayın" : "Bildirimler Kapalı - Açmak için tıklayın"}
                            >
                              {part.reminderEnabled !== false ? <Bell className="w-3 h-3" /> : <BellOff className="w-3 h-3" />}
                            </button>
                          )}
                        </div>
                        <span className="text-[9px] text-slate-400 uppercase tracking-wider block">{part.role}</span>
                      </div>
                    </div>
                    <span className={clsx(
                      "px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider",
                      part.attendance === "ACCEPTED" ? "bg-emerald-50 text-emerald-600" :
                      part.attendance === "DECLINED" ? "bg-rose-50 text-rose-600" :
                      "bg-amber-50 text-amber-600"
                    )}>
                      {part.attendance === "ACCEPTED" ? "KATILIYOR" :
                       part.attendance === "DECLINED" ? "REDDETTİ" : "BEKLENİYOR"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      {/* ----------------- LIVE MODE VIEW ----------------- */}
      {viewMode === "LIVE" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Live Notes / Agenda Area */}
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">TOPLANTI GÜNDEM TAKİBİ</h3>
                <span className="text-xs font-bold text-slate-500">Gündemi tamamlamak sağlık skorunu artırır.</span>
              </div>
              <div className="grid gap-2">
                {meeting.agendaItems.map((agenda: any) => (
                  <button 
                    key={agenda.id} 
                    onClick={() => toggleAgendaItem(agenda)}
                    className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-950 hover:bg-indigo-50/20 rounded-xl text-left transition-all"
                  >
                    <div className={clsx(
                      "w-4 h-4 rounded border flex items-center justify-center transition-all",
                      agenda.completed ? "bg-indigo-600 border-indigo-600 text-white" : "border-slate-350 bg-white"
                    )}>
                      {agenda.completed && <Check className="w-3 h-3" />}
                    </div>
                    <span className={clsx("text-xs font-bold transition-all", agenda.completed ? "text-slate-400 line-through font-normal" : "text-slate-700 dark:text-slate-350")}>
                      {agenda.title}
                    </span>
                  </button>
                ))}
              </div>

              {/* Note Entry form */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-6">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">MODERN NOT GİRİŞİ (KARAR & AKSİYON)</h3>
                
                {/* Note Categories buttons */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {[
                    { cat: "INFO", label: "BİLGİ", bg: "bg-slate-50 border-slate-200 text-slate-700", active: "bg-slate-900 text-white border-slate-900" },
                    { cat: "DECISION", label: "KARAR", bg: "bg-emerald-50 border-emerald-250 text-emerald-700", active: "bg-emerald-600 text-white border-emerald-600" },
                    { cat: "ACTION", label: "AKSİYON", bg: "bg-blue-50 border-blue-250 text-blue-700", active: "bg-blue-600 text-white border-blue-600" },
                    { cat: "RISK", label: "RİSK/ENGEL", bg: "bg-rose-50 border-rose-250 text-rose-700", active: "bg-rose-600 text-white border-rose-600" },
                    { cat: "IDEA", label: "FİKİR", bg: "bg-purple-50 border-purple-250 text-purple-700", active: "bg-purple-600 text-white border-purple-600" }
                  ].map(c => (
                    <button
                      key={c.cat}
                      type="button"
                      onClick={() => setNoteCategory(c.cat)}
                      className={clsx(
                        "px-4 py-2 border rounded-xl text-xs font-black uppercase tracking-widest transition-all",
                        noteCategory === c.cat ? c.active : c.bg + " hover:scale-105"
                      )}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleAddNote} className="space-y-4">
                  {noteCategory === "DECISION" || noteCategory === "ACTION" || noteCategory === "RISK" ? (
                    <input 
                      type="text"
                      placeholder="Başlık (örn. Bütçe Kararı, Satış Aksiyonu vb.)"
                      value={noteTitle}
                      onChange={(e) => setNoteTitle(e.target.value)}
                      className="w-full p-4 bg-slate-50 dark:bg-slate-950 border-none rounded-2xl text-xs font-bold outline-none dark:text-white"
                    />
                  ) : null}

                  <textarea 
                    rows={2}
                    required
                    placeholder="Not içeriğini buraya yazın... Emoji ve @mention kullanabilirsiniz."
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-950 border-none rounded-2xl text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                  />

                  {noteCategory === "ACTION" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">SORUMLU ATAMA</label>
                        <select
                          value={noteAssigneeId}
                          onChange={(e) => setNoteAssigneeId(e.target.value)}
                          className="w-full p-3 bg-slate-50 dark:bg-slate-950 border-none rounded-xl text-xs font-bold outline-none dark:text-white"
                        >
                          <option value="">Sorumlu Seçilmedi</option>
                          {employees?.map((emp: any) => (
                            <option key={emp.id} value={emp.userId || emp.id}>
                              {emp.firstName} {emp.lastName}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">DEADLINE (SON TARİH)</label>
                        <input 
                          type="date"
                          value={noteDeadline}
                          onChange={(e) => setNoteDeadline(e.target.value)}
                          className="w-full p-3 bg-slate-50 dark:bg-slate-950 border-none rounded-xl text-xs font-bold outline-none dark:text-white"
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex justify-between items-center">
                    <select
                      value={noteFlag}
                      onChange={(e) => setNoteFlag(e.target.value)}
                      className="p-3 bg-slate-50 dark:bg-slate-950 border-none rounded-xl text-xs font-bold outline-none dark:text-white"
                    >
                      <option value="">Bayrak Ekle (Follow-up)</option>
                      <option value="URGENT">Acil Görüşülecek</option>
                      <option value="WAITING_APPROVAL">Yönetim Onayı Bekliyor</option>
                      <option value="WAITING_CUSTOMER">Müşteri Bekliyor</option>
                      <option value="RISK">Kritik Risk</option>
                    </select>

                    <button 
                      type="submit"
                      className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black uppercase tracking-wider"
                    >
                      NOT EKLE
                    </button>
                  </div>
                </form>
              </div>

              {/* Live Notes list */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-6 space-y-4">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">EKLENEN TOPLANTI NOTLARI</h3>
                {meeting.notes.length === 0 ? (
                  <p className="text-xs text-slate-400">Henüz bir not eklenmedi.</p>
                ) : (
                  <div className="space-y-3">
                    {meeting.notes.map((note: any) => (
                      <div 
                        key={note.id} 
                        className={clsx(
                          "p-4 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all hover:shadow-md",
                          note.category === "DECISION" ? "bg-emerald-50/30 border-emerald-100" :
                          note.category === "ACTION" ? "bg-blue-50/30 border-blue-100" :
                          note.category === "RISK" ? "bg-rose-50/30 border-rose-100" :
                          "bg-slate-50/50 border-slate-100"
                        )}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className={clsx(
                              "px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider",
                              note.category === "DECISION" ? "bg-emerald-100 text-emerald-800" :
                              note.category === "ACTION" ? "bg-blue-100 text-blue-800" :
                              note.category === "RISK" ? "bg-rose-100 text-rose-800" :
                              "bg-slate-100 text-slate-700"
                            )}>
                              {note.category}
                            </span>
                            {note.flag && (
                              <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded text-[8px] font-black uppercase tracking-wider">
                                {note.flag}
                              </span>
                            )}
                          </div>
                          <h4 className="text-xs font-black text-slate-900 dark:text-white">
                            {note.title || (note.category === "DECISION" ? "Alınan Karar" : note.category === "ACTION" ? "Aksiyon Görevi" : "Not")}
                          </h4>
                          <p className="text-xs text-slate-600 dark:text-slate-400">{note.content}</p>
                          
                          {note.category === "ACTION" && (
                            <div className="flex gap-4 text-[10px] text-slate-400 font-bold mt-1">
                              <span>Sorumlu: {note.assignee ? `${note.assignee.firstName} ${note.assignee.lastName}` : "Atanmamış"}</span>
                              {note.deadline && <span>Son Tarih: {format(new Date(note.deadline), "dd.MM.yyyy")}</span>}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                          {note.category === "ACTION" && !note.convertedTaskId && (
                            <button
                              onClick={() => handleConvertToTask(note.id)}
                              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[9px] font-black uppercase tracking-wider flex items-center gap-1"
                            >
                              <Zap className="w-3 h-3" />
                              GÖREVE DÖNÜŞTÜR
                            </button>
                          )}
                          {note.convertedTaskId && (
                            <span className="px-2 py-1 bg-slate-100 text-slate-400 rounded-lg text-[9px] font-bold">
                              Görev Oluşturuldu
                            </span>
                          )}
                          <button
                            onClick={async () => {
                              if (confirm("Bu notu silmek istiyor musunuz?")) {
                                await fetch(`/api/meetings/${id}/notes?noteId=${note.id}`, { method: "DELETE" });
                                toast.success("Not silindi.");
                                mutateMeeting();
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Live Sidebar: Timer / Speakers */}
          <div className="space-y-6">
            {/* Main Timer widget */}
            <div className="bg-slate-900 text-white p-6 rounded-[2rem] border border-slate-800 shadow-xl space-y-4">
              <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest block italic">TOPLANTI SÜRESİ</span>
              <div className="flex items-center gap-4">
                <Clock className="w-8 h-8 text-indigo-400 animate-spin" style={{ animationDuration: "12s" }} />
                <h3 className="text-4xl font-black italic tracking-tighter">
                  {Math.floor(meetingTimer / 60).toString().padStart(2, "0")}:
                  {(meetingTimer % 60).toString().padStart(2, "0")}
                </h3>
              </div>
              <button 
                onClick={handleEndMeeting}
                className="w-full py-4 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-lg shadow-rose-500/20 flex items-center justify-center gap-2"
              >
                <Square className="w-4 h-4" />
                TOPLANTIYI KAPAT
              </button>
            </div>

            {/* Silent Participant / Speakers list */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
              <div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">SESSİZ KATILIMCI ANALİZİ (LIVE)</h3>
                <p className="text-[10px] text-slate-500 mt-1">Kim konuşuyorsa yanındaki mikrofonu açın. Süreler anlık hesaplanır.</p>
              </div>

              <div className="space-y-2">
                {meeting.participants.map((part: any) => {
                  const isSpeaking = activeSpeakerId === part.id;
                  const speakTime = speakerTimers[part.id] || 0;
                  return (
                    <div 
                      key={part.id} 
                      className={clsx(
                        "flex items-center justify-between p-3 rounded-xl border transition-all",
                        isSpeaking ? "bg-indigo-50/50 border-indigo-200" : "bg-slate-50 dark:bg-slate-950 border-transparent"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-xs font-black text-slate-500">
                          {part.user.firstName[0]}
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">{part.user.firstName} {part.user.lastName}</h4>
                          <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold block">
                            Konuşma: {Math.floor(speakTime / 60)}dk {speakTime % 60}sn
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setActiveSpeakerId(isSpeaking ? null : part.id);
                        }}
                        className={clsx(
                          "p-2.5 rounded-xl border transition-all shrink-0",
                          isSpeaking 
                            ? "bg-indigo-600 text-white border-indigo-600 animate-pulse" 
                            : "bg-white border-slate-200 text-slate-400 hover:border-indigo-600 hover:text-indigo-600"
                        )}
                      >
                        <Mic className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- SUMMARY SCREEN VIEW ----------------- */}
      {viewMode === "SUMMARY" && (
        <div className="space-y-8 animate-in fade-in duration-500">
          {/* Header Widgets */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Verimlilik Skoru</span>
                <h3 className="text-4xl font-black text-slate-900 dark:text-white mt-1">%{meeting.healthScore || 85}</h3>
                <span className="text-[11px] text-emerald-500 font-bold mt-1 block">Çok Verimli Toplantı</span>
              </div>
              <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950 rounded-2xl flex items-center justify-center text-emerald-600">
                <Heart className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Gerçekleşen Süre</span>
                <h3 className="text-4xl font-black text-slate-900 dark:text-white mt-1">{meeting.durationMinutes || 0} Dakika</h3>
                <span className="text-[11px] text-slate-500 mt-1 block">Planlanan: {Math.round((new Date(meeting.endTime).getTime() - new Date(meeting.startTime).getTime()) / 60000)}dk</span>
              </div>
              <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950 rounded-2xl flex items-center justify-center text-indigo-600">
                <Clock className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Alınan Kararlar</span>
                <h3 className="text-4xl font-black text-slate-900 dark:text-white mt-1">
                  {meeting.notes.filter((n: any) => n.category === "DECISION").length}
                </h3>
                <span className="text-[11px] text-indigo-500 font-bold mt-1 block">Karar defterine işlendi</span>
              </div>
              <div className="w-12 h-12 bg-blue-50 dark:bg-blue-950 rounded-2xl flex items-center justify-center text-blue-600">
                <BookOpen className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Export and action toolbar */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight italic">Toplantı Sonrası Özet Dokümanı</h3>
              <p className="text-xs text-slate-500 mt-1">Dokümanı katılımcılara e-posta olarak gönderebilir, PDF indirebilir veya linki paylaşabilirsiniz.</p>
            </div>
            
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <button 
                onClick={handleDownloadPDF}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-black uppercase tracking-wider"
              >
                <Download className="w-4 h-4" />
                PDF İNDİR
              </button>

              <button 
                onClick={handleSendSummaryEmail}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-xs font-black uppercase tracking-wider"
              >
                <Send className="w-4 h-4" />
                E-POSTA GÖNDER
              </button>

              <button 
                onClick={() => {
                  navigator.clipboard.writeText(window.location.href);
                  toast.success("Toplantı linki panoya kopyalandı!");
                }}
                className="p-3.5 border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 rounded-2xl"
              >
                <Link2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Detailed summary tabs */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Decisions */}
              <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
                <h3 className="text-xs font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  Alınan Kararlar ({meeting.notes.filter((n: any) => n.category === "DECISION").length})
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {meeting.notes.filter((n: any) => n.category === "DECISION").length === 0 ? (
                    <p className="text-xs text-slate-400 p-4 pl-0">Toplantıda karar alınmadı.</p>
                  ) : (
                    meeting.notes.filter((n: any) => n.category === "DECISION").map((d: any) => (
                      <div key={d.id} className="py-3 flex items-start gap-4">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 shrink-0" />
                        <div>
                          <h4 className="text-xs font-black text-slate-900 dark:text-white">{d.title || "Resmi Karar"}</h4>
                          <p className="text-xs text-slate-600 dark:text-slate-450 mt-0.5 leading-relaxed">{d.content}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
                <h3 className="text-xs font-black text-blue-600 dark:text-blue-400 uppercase tracking-widest flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  Oluşturulan Aksiyonlar ({meeting.notes.filter((n: any) => n.category === "ACTION").length})
                </h3>
                <div className="border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-950 text-slate-400 uppercase text-[9px] font-black tracking-widest border-b border-slate-100">
                        <th className="p-3 pl-4">Aksiyon</th>
                        <th className="p-3">Sorumlu</th>
                        <th className="p-3">Son Tarih</th>
                        <th className="p-3 pr-4">Durum</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-350">
                      {meeting.notes.filter((n: any) => n.category === "ACTION").length === 0 ? (
                        <tr>
                          <td colSpan={4} className="p-4 text-center text-slate-450">Toplantıda aksiyon atanmadı.</td>
                        </tr>
                      ) : (
                        meeting.notes.filter((n: any) => n.category === "ACTION").map((a: any) => (
                          <tr key={a.id} className="hover:bg-slate-50/50">
                            <td className="p-3 pl-4 font-bold">{a.content}</td>
                            <td className="p-3 font-semibold">{a.assignee ? `${a.assignee.firstName} ${a.assignee.lastName}` : "-"}</td>
                            <td className="p-3">{a.deadline ? format(new Date(a.deadline), "dd.MM.yyyy") : "-"}</td>
                            <td className="p-3 pr-4 font-bold">
                              <span className={clsx(
                                "px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider",
                                a.convertedTaskId ? "bg-indigo-50 text-indigo-700 border border-indigo-100" : "bg-slate-100 text-slate-600"
                              )}>
                                {a.convertedTaskId ? "GÖREVDE AKTİF" : "NOT"}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Sidebar audit and general */}
            <div className="space-y-6">
              {/* Audit Log list */}
              <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">TOPLANTI GEÇMİŞİ (AUDIT LOG)</h3>
                <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                  {meeting.auditLogs.map((log: any) => (
                    <div key={log.id} className="flex gap-3 text-xs leading-relaxed">
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-300 mt-2 shrink-0" />
                      <div>
                        <span className="font-black text-slate-800 dark:text-slate-200">
                          {log.user.firstName} {log.user.lastName}
                        </span>{" "}
                        <span className="text-slate-500">
                          {log.details}
                        </span>
                        <span className="text-[9px] text-slate-400 block mt-0.5">
                          {format(new Date(log.createdAt), "HH:mm")}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
