"use client";

import { useState, useEffect, use } from "react";
import { useSession } from "next-auth/react";
import { 
  ArrowLeft, Plus, Clock, User as UserIcon, 
  Tag, Calendar, MoreVertical, Search,
  Filter, BarChart3, List, Kanban as KanbanIcon,
  CheckCircle2, AlertCircle, GripVertical, MessageSquare,
  History, Play, Pause, Square, Trash2, Edit,
  Paperclip, Send, AtSign, CheckSquare, Layers,
  Users, Share2, Settings, Download, Zap,
  ChevronRight, CalendarDays, BarChart, FileText,
  AlertTriangle, Check, X, LayoutGrid
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { clsx } from "clsx";
import { format } from "date-fns";
import { tr } from "date-fns/locale";

interface Task {
  id: string;
  gorev_adi: string;
  aciklama: string;
  durum: string;
  oncelik: string;
  tamamlanma_orani: number;
  atananlar: any[];
  olusturan: any;
  bitis_tarihi: string;
  baslangic_tarihi?: string;
  bagimli_gorev_id?: string;
  alt_gorevler?: any[];
  ekler?: string;
  _count?: {
    yorumlar: number;
    alt_gorevler: number;
  };
  yorumlar?: any[];
}

const DEFAULT_STATUSES = [
  { id: "Yapılacak", name: "YAPILACAK", color: "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400", border: "border-slate-300 dark:border-slate-700" },
  { id: "Devam Ediyor", name: "DEVAM EDİYOR", color: "bg-blue-500 text-white", border: "border-blue-600" },
  { id: "Beklemede", name: "BEKLEMEDE", color: "bg-amber-500 text-white", border: "border-amber-600" },
  { id: "Tamamlandı", name: "TAMAMLANDI", color: "bg-emerald-500 text-white", border: "border-emerald-600" },
];

export default function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: session } = useSession();
  
  const [project, setProject] = useState<any>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"board" | "timeline" | "team" | "files" | "discussions" | "ai">("board");
  const [highlightCritical, setHighlightCritical] = useState(false);
  const [moduleSettings, setModuleSettings] = useState<any>({
    ai_destegi_aktif: true,
    zaman_cizelgesi_aktif: true,
    ekip_yuk_analizi_aktif: true,
    dosya_paylasimi_aktif: true
  });

  // Modal States
  const [showAddTask, setShowAddTask] = useState(false);
  const [showTaskDetail, setShowTaskDetail] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [subtasks, setSubtasks] = useState<any[]>([]);
  const [newSubtask, setNewSubtask] = useState("");
  const [newTask, setNewTask] = useState({ 
    gorev_adi: "", 
    aciklama: "", 
    atanan_id: "", 
    oncelik: "Orta", 
    bitis_tarihi: "", 
    durum: "Yapılacak" 
  });

  const fetchData = async () => {
    try {
      const [pRes, tRes, sRes, eRes] = await Promise.all([
        fetch(`/api/projects/${id}`),
        fetch(`/api/tasks?proje_id=${id}`),
        fetch(`/api/projects/settings/mail`),
        fetch(`/api/employees?limit=100`)
      ]);
      
      if (pRes.ok) setProject(await pRes.json());
      if (tRes.ok) setTasks(await tRes.json());
      if (sRes.ok) setModuleSettings(await sRes.json());
      if (eRes.ok) {
        const eData = await eRes.json();
        setEmployees(eData.employees || []);
      }
    } catch (err) {
      toast.error("Veriler yüklenemedi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    if (id && session) fetchData(); 
  }, [id, session]);

  const fetchTaskDetails = async (task: Task) => {
    setSelectedTask(task);
    setShowTaskDetail(true);
    try {
      const [commRes, subRes] = await Promise.all([
        fetch(`/api/tasks/comments?taskId=${task.id}`),
        fetch(`/api/tasks/subtasks?taskId=${task.id}`)
      ]);
      if (commRes.ok) setComments(await commRes.json());
      if (subRes.ok) setSubtasks(await subRes.json());
    } catch (err) {
      console.error("Detaylar yüklenemedi");
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newTask, proje_id: id })
      });
      if (res.ok) {
        toast.success("Görev oluşturuldu");
        setShowAddTask(false);
        setNewTask({ 
          gorev_adi: "", 
          aciklama: "", 
          atanan_id: "", 
          oncelik: "Orta", 
          bitis_tarihi: "", 
          durum: "Yapılacak" 
        });
        fetchData();
      }
    } catch (err) {
      toast.error("Görev oluşturulamadı");
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !selectedTask) return;
    try {
      const res = await fetch("/api/tasks/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gorev_id: selectedTask.id, yorum_metni: newComment })
      });
      if (res.ok) {
        const added = await res.json();
        setComments([added, ...comments]);
        setNewComment("");
        toast.success("Yorum eklendi");
      }
    } catch (err) {
      toast.error("Yorum gönderilemedi");
    }
  };

  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtask.trim() || !selectedTask) return;
    try {
      const res = await fetch("/api/tasks/subtasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gorev_id: selectedTask.id, alt_gorev_adi: newSubtask })
      });
      if (res.ok) {
        const added = await res.json();
        setSubtasks([...subtasks, added]);
        setNewSubtask("");
        toast.success("Alt görev eklendi");
      }
    } catch (err) {
      toast.error("Alt görev eklenemedi");
    }
  };

  const toggleSubtask = async (subId: string, currentDurum: string) => {
    const newDurum = currentDurum === "Tamamlandı" ? "Beklemede" : "Tamamlandı";
    const previousSubtasks = [...subtasks];
    
    // OPTIMISTIC UI: Anında UI'ı güncelle
    setSubtasks(prev => prev.map(s => s.id === subId ? { ...s, durum: newDurum } : s));

    try {
      const res = await fetch("/api/tasks/subtasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: subId, durum: newDurum })
      });
      if (!res.ok) throw new Error();
    } catch (err) {
      // ROLLBACK: Hata varsa eski duruma dön
      setSubtasks(previousSubtasks);
      toast.error("Güncellenemedi, geri alındı");
    }
  };

  const updateTaskStatus = async (taskId: string, newStatus: string) => {
    const previousTasks = [...tasks];
    
    // OPTIMISTIC UI: Bekleme hissini yok et, anında değiştir
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, durum: newStatus } : t));

    try {
      const res = await fetch("/api/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: taskId, durum: newStatus })
      });
      if (!res.ok) throw new Error();
    } catch (err) {
      // ROLLBACK
      setTasks(previousTasks);
      toast.error("Sunucu hatası: Değişiklik geri alındı");
    }
  };

  const getCriticalPath = () => {
    const criticalTasks = new Set<string>();
    const sortedByEnd = [...tasks].sort((a, b) => 
      new Date(b.bitis_tarihi || 0).getTime() - new Date(a.bitis_tarihi || 0).getTime()
    );

    if (sortedByEnd.length > 0) {
      let current = sortedByEnd[0];
      criticalTasks.add(current.id);
      
      while (current && current.bagimli_gorev_id) {
        const parent = tasks.find(t => t.id === current.bagimli_gorev_id);
        if (parent) {
          criticalTasks.add(parent.id);
          current = parent;
        } else {
          break;
        }
      }
    }
    return criticalTasks;
  };

  const criticalPathIds = getCriticalPath();

  const exportGanttCSV = () => {
    const headers = ["Task Name", "Start Date", "End Date", "Progress", "Priority", "Assignees"];
    const rows = tasks.map(t => [
      t.gorev_adi,
      t.baslangic_tarihi ? format(new Date(t.baslangic_tarihi), "yyyy-MM-dd") : "",
      t.bitis_tarihi ? format(new Date(t.bitis_tarihi), "yyyy-MM-dd") : "",
      `${t.tamamlanma_orani}%`,
      t.oncelik,
      t.atananlar?.map((a: any) => a.kullanici.username).join(", ")
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `${project?.proje_adi || "proje"}_gantt.csv`);
    link.click();
    toast.success("Gantt verisi dışa aktarıldı");
  };

  const onDragStart = (e: React.DragEvent, taskId: string) => e.dataTransfer.setData("taskId", taskId);
  const onDragOver = (e: React.DragEvent) => e.preventDefault();
  const onDrop = (e: React.DragEvent, status: string) => {
    const taskId = e.dataTransfer.getData("taskId");
    updateTaskStatus(taskId, status);
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-screen bg-slate-50 dark:bg-slate-950">
      <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4" />
      <h2 className="text-sm font-black text-slate-400 uppercase tracking-widest animate-pulse italic">ANALİZ EDİLİYOR...</h2>
    </div>
  );

  const tabs = [
    { id: "board", label: "KANBAN", icon: <LayoutGrid className="w-4 h-4" />, visible: true },
    { id: "timeline", label: "ZAMAN ÇİZELGESİ", icon: <Calendar className="w-4 h-4" />, visible: moduleSettings.zaman_cizelgesi_aktif },
    { id: "team", label: "EKİP & YÜK", icon: <Users className="w-4 h-4" />, visible: moduleSettings.ekip_yuk_analizi_aktif },
    { id: "files", label: "DOSYALAR", icon: <FileText className="w-4 h-4" />, visible: moduleSettings.dosya_paylasimi_aktif },
    { id: "discussions", label: "TARTIŞMALAR", icon: <MessageSquare className="w-4 h-4" />, visible: true },
  ];

  return (
    <div className="flex flex-col h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-900 dark:text-white transition-colors duration-500">
      {/* Header */}
      <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/60 dark:border-white/5 p-8 z-30 sticky top-0">
        <div className="max-w-[1600px] mx-auto space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-center gap-6">
              <button onClick={() => router.back()} className="w-12 h-12 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-white/5 flex items-center justify-center text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all shadow-sm">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                 <div className="flex items-center gap-3 mb-1 text-[10px] font-black uppercase italic tracking-widest text-slate-400 dark:text-slate-500">
                    <span className="text-indigo-600 dark:text-indigo-400">PROJE</span> / {project?.durum}
                 </div>
                 <h1 className="text-3xl font-black text-slate-900 dark:text-white uppercase italic tracking-tighter">{project?.proje_adi}</h1>
              </div>
            </div>

            <div className="flex items-center gap-3">
               <button 
                 onClick={() => setHighlightCritical(!highlightCritical)}
                 className={clsx(
                   "flex items-center gap-2 px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest italic transition-all shadow-sm border-2",
                   highlightCritical 
                     ? "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-550/30 text-red-600 dark:text-red-400 shadow-red-500/10" 
                     : "bg-white dark:bg-slate-900 border-slate-100 dark:border-white/5 text-slate-400 dark:text-slate-500 hover:border-indigo-100 dark:hover:border-indigo-500/30"
                 )}
               >
                  <AlertTriangle className="w-4 h-4" /> KRİTİK YOL {highlightCritical ? "AKTİF" : "GÖSTER"}
               </button>
               <button 
                 onClick={exportGanttCSV}
                 className="flex items-center gap-2 px-6 py-3 bg-white dark:bg-slate-900 border-2 border-slate-100 dark:border-white/5 rounded-2xl font-black text-[10px] text-slate-600 dark:text-slate-400 uppercase tracking-widest hover:border-indigo-100 dark:hover:border-indigo-500/30 transition-all shadow-sm"
               >
                  <Download className="w-4 h-4" /> GANTT EXPORT
               </button>
               <button 
                 onClick={() => setShowAddTask(true)}
                 className="flex items-center gap-2 px-8 py-3.5 bg-indigo-600 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest italic shadow-xl shadow-indigo-600/20 hover:bg-indigo-700 hover:-translate-y-1 transition-all"
               >
                  <Plus className="w-4 h-4" /> YENİ GÖREV
               </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100/50 dark:bg-slate-900/50 p-1.5 rounded-2xl w-fit border border-slate-200/50 dark:border-white/5">
             {tabs.filter(t => t.visible).map((tab) => (
               <button
                 key={tab.id}
                 onClick={() => setActiveTab(tab.id as any)}
                 className={clsx(
                   "flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all italic",
                   activeTab === tab.id 
                     ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-lg shadow-indigo-500/10" 
                     : "text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
                 )}
               >
                 {tab.icon} {tab.label}
               </button>
             ))}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-8 lg:p-10">
         <div className="max-w-[1600px] mx-auto">
            {activeTab === "board" && (
               <div className="flex gap-8 overflow-x-auto pb-12 scrollbar-hide">
                  {DEFAULT_STATUSES.map((status) => (
                    <div 
                      key={status.id}
                      onDragOver={onDragOver}
                      onDrop={(e) => onDrop(e, status.id)}
                      className="w-80 shrink-0 flex flex-col gap-6"
                    >
                       <div className="flex items-center justify-between px-4">
                          <div className="flex items-center gap-3">
                             <div className={clsx("w-2.5 h-2.5 rounded-full shadow-sm", status.color.split(" ")[0])} />
                             <h3 className="text-[11px] font-black text-slate-900 dark:text-white tracking-widest uppercase italic">{status.name}</h3>
                             <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 italic bg-slate-100 dark:bg-slate-900 px-2.5 py-0.5 rounded-lg border border-transparent dark:border-white/5">
                                {tasks.filter(t => t.durum === status.id).length}
                             </span>
                          </div>
                       </div>

                       <div className="flex-1 space-y-4 min-h-[400px]">
                          {tasks.filter(t => t.durum === status.id).length === 0 ? (
                            <div className="border-2 border-dashed border-slate-200 dark:border-white/5 rounded-[2.5rem] py-16 text-center text-slate-400 dark:text-slate-600 text-xs italic font-bold">
                              Görev Bulunmuyor
                            </div>
                          ) : (
                            tasks.filter(t => t.durum === status.id).map((task) => (
                              <div 
                                key={task.id}
                                draggable
                                onDragStart={(e) => onDragStart(e, task.id)}
                                onClick={() => fetchTaskDetails(task)}
                                className={clsx(
                                  "group bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] border border-slate-200/60 dark:border-white/5 shadow-sm hover:shadow-2xl hover:shadow-indigo-500/5 hover:-translate-y-1 transition-all duration-300 cursor-pointer relative overflow-hidden",
                                  highlightCritical && criticalPathIds.has(task.id) && "ring-2 ring-red-400 ring-offset-4 dark:ring-offset-slate-950"
                                )}
                              >
                                 <div className="space-y-4">
                                    <div className="flex items-start justify-between">
                                       <span className={clsx(
                                         "px-2.5 py-1 text-[9px] font-black rounded-lg uppercase tracking-tighter border",
                                         task.oncelik === "Yüksek" ? "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border-red-100 dark:border-red-900/30" : "bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-100 dark:border-white/5"
                                       )}>
                                          {task.oncelik}
                                       </span>
                                       <button className="text-slate-300 hover:text-slate-600 dark:hover:text-slate-400 transition-colors" onClick={(e) => e.stopPropagation()}><MoreVertical className="w-4 h-4" /></button>
                                    </div>

                                    <h4 className="font-black text-slate-900 dark:text-white uppercase italic text-sm leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">{task.gorev_adi}</h4>
                                    
                                    <div className="flex items-center gap-3 pt-2">
                                       <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200/40 dark:border-white/5">
                                          <div className="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full transition-all duration-700" style={{ width: `${task.tamamlanma_orani}%` }} />
                                       </div>
                                       <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 italic">%{task.tamamlanma_orani}</span>
                                    </div>

                                    <div className="flex items-center justify-between pt-6 border-t border-slate-50 dark:border-white/5 mt-4">
                                       <div className="flex -space-x-2">
                                          {task.atananlar?.map((a: any, i: number) => (
                                            <div key={i} className="w-8 h-8 rounded-xl border-2 border-white dark:border-slate-900 bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[9px] font-black text-slate-500 dark:text-slate-400 shadow-sm">
                                               {a.kullanici?.username?.charAt(0).toUpperCase()}
                                            </div>
                                          ))}
                                       </div>
                                       <div className="flex items-center gap-3 text-slate-400 dark:text-slate-500">
                                          <div className="flex items-center gap-1 text-[10px] font-bold"><MessageSquare className="w-3.5 h-3.5" /> {task._count?.yorumlar || 0}</div>
                                          <div className="flex items-center gap-1 text-[10px] font-bold"><Layers className="w-3.5 h-3.5" /> {task._count?.alt_gorevler || 0}</div>
                                       </div>
                                    </div>
                                 </div>
                              </div>
                            ))
                          )}
                       </div>
                    </div>
                  ))}
               </div>
            )}

            {activeTab === "timeline" && (
               <div className="bg-white dark:bg-slate-900 rounded-[3.5rem] border border-slate-200/60 dark:border-white/5 p-12 shadow-sm">
                  <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase italic tracking-tighter flex items-center gap-3 mb-12">
                     <CalendarDays className="text-indigo-600 dark:text-indigo-400" /> PROJE ZAMAN PLANI
                  </h2>
                  <div className="space-y-6">
                     {tasks.map((task) => (
                       <div key={task.id} className="relative flex items-center gap-10 group">
                          <div className="w-56 shrink-0 text-right">
                             <div className="text-[11px] font-black text-slate-900 dark:text-white uppercase italic truncate">{task.gorev_adi}</div>
                             <div className="text-[9px] text-slate-400 dark:text-slate-500 font-bold italic uppercase tracking-tighter mt-1">{task.bitis_tarihi ? format(new Date(task.bitis_tarihi), "d MMMM yyyy", { locale: tr }) : "-"}</div>
                          </div>
                          <div className="flex-1 h-12 bg-slate-50/50 dark:bg-slate-800/30 rounded-2xl relative overflow-hidden group-hover:bg-slate-100 dark:group-hover:bg-slate-800/80 transition-colors border border-slate-100/50 dark:border-white/5">
                             <div 
                               className={clsx(
                                 "absolute h-full rounded-2xl flex items-center px-4 transition-all duration-1000",
                                 highlightCritical && criticalPathIds.has(task.id) ? "bg-red-400/20 dark:bg-red-500/10 border-l-4 border-red-400 dark:border-red-500" : "bg-indigo-600/10 dark:bg-indigo-500/10 border-l-4 border-indigo-600 dark:border-indigo-500"
                                )}
                               style={{ width: `${task.tamamlanma_orani}%` }}
                             >
                                <span className={clsx(
                                  "text-[10px] font-black italic",
                                  highlightCritical && criticalPathIds.has(task.id) ? "text-red-600 dark:text-red-400" : "text-indigo-600 dark:text-indigo-400"
                                )}>%{task.tamamlanma_orani}</span>
                             </div>
                          </div>
                       </div>
                     ))}
                  </div>
               </div>
            )}
            
            {activeTab === "team" && (
               <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="bg-white dark:bg-slate-900 rounded-[3rem] border border-slate-200/60 dark:border-white/5 p-10 shadow-sm">
                     <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase italic mb-8 tracking-tight flex items-center gap-3"><Users className="text-indigo-600 dark:text-indigo-400" /> EKİP KAPASİTE ANALİZİ</h2>
                     <div className="space-y-8">
                        {employees.slice(0, 5).map((member, i) => (
                           <div key={i} className="space-y-3">
                              <div className="flex items-center justify-between">
                                 <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-white/5 flex items-center justify-center font-black text-slate-400 dark:text-slate-500">{member.firstName.charAt(0)}</div>
                                    <div>
                                       <div className="text-sm font-black text-slate-900 dark:text-white italic">{member.firstName} {member.lastName}</div>
                                       <div className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest">{member.title || "Personel"}</div>
                                    </div>
                                 </div>
                                 <span className="text-xs font-black text-slate-900 dark:text-white italic">%{(i+1)*15}</span>
                              </div>
                              <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200/40 dark:border-white/5">
                                 <div className="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full" style={{ width: `${(i+1)*15}%` }} />
                              </div>
                           </div>
                        ))}
                     </div>
                  </div>
               </div>
            )}

            {activeTab === "discussions" && (
               <div className="max-w-3xl mx-auto space-y-8">
                  <div className="bg-white dark:bg-slate-900 p-8 rounded-[3rem] border border-slate-200/60 dark:border-white/5 shadow-sm space-y-6">
                     <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase italic tracking-tight">GENEL TARTIŞMALAR</h2>
                     <div className="space-y-6">
                        {tasks.flatMap(t => t.yorumlar || []).length === 0 ? (
                           <div className="p-12 text-center text-slate-400 dark:text-slate-500 italic font-medium">Henüz bir tartışma başlatılmamış.</div>
                        ) : (
                           tasks.flatMap(t => t.yorumlar || []).map((comm, i) => (
                              <div key={i} className="flex gap-4">
                                 <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center font-black text-slate-400 dark:text-slate-500 shrink-0">{comm.kullanici?.firstName?.charAt(0)}</div>
                                 <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-3xl flex-1 border border-transparent dark:border-white/5">
                                    <div className="flex items-center justify-between mb-1">
                                       <span className="text-[11px] font-black uppercase italic">{comm.kullanici?.firstName} {comm.kullanici?.lastName}</span>
                                       <span className="text-[9px] text-slate-400 dark:text-slate-500 font-bold">{format(new Date(comm.createdAt), "HH:mm", { locale: tr })}</span>
                                    </div>
                                    <p className="text-xs text-slate-600 dark:text-slate-350 italic leading-relaxed">{comm.yorum_metni}</p>
                                 </div>
                              </div>
                           ))
                        )}
                     </div>
                  </div>
               </div>
            )}
         </div>
      </div>

      {/* MODALS */}
      
      {/* Add Task Modal */}
      {showAddTask && (
         <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 w-full max-w-xl rounded-[3rem] shadow-2xl border border-slate-100 dark:border-white/5 animate-in zoom-in-95 duration-300">
               <form onSubmit={handleAddTask} className="p-10 space-y-8">
                  <div className="flex items-center justify-between">
                     <h2 className="text-3xl font-black text-slate-900 dark:text-white uppercase italic tracking-tighter">YENİ GÖREV</h2>
                     <button type="button" onClick={() => setShowAddTask(false)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors font-black">X</button>
                  </div>
                  <div className="space-y-6">
                     <input 
                       required
                       className="w-full px-8 py-5 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-white/5 rounded-2xl outline-none focus:border-indigo-600 dark:focus:border-indigo-500 font-bold italic transition-all text-slate-900 dark:text-white"
                       placeholder="GÖREV BAŞLIĞI"
                       value={newTask.gorev_adi}
                       onChange={(e) => setNewTask({...newTask, gorev_adi: e.target.value})}
                     />
                     <textarea 
                       className="w-full px-8 py-5 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-white/5 rounded-2xl outline-none focus:border-indigo-600 dark:focus:border-indigo-500 font-bold italic transition-all h-32 text-slate-900 dark:text-white"
                       placeholder="AÇIKLAMA..."
                       value={newTask.aciklama}
                       onChange={(e) => setNewTask({...newTask, aciklama: e.target.value})}
                     />
                     <div className="grid grid-cols-2 gap-4">
                        <select 
                          className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-white/5 rounded-2xl outline-none focus:border-indigo-600 dark:focus:border-indigo-500 font-bold italic transition-all text-sm text-slate-900 dark:text-white"
                          value={newTask.oncelik}
                          onChange={(e) => setNewTask({...newTask, oncelik: e.target.value})}
                        >
                           <option value="Düşük" className="dark:bg-slate-900">DÜŞÜK</option>
                           <option value="Orta" className="dark:bg-slate-900">ORTA</option>
                           <option value="Yüksek" className="dark:bg-slate-900">YÜKSEK</option>
                           <option value="Kritik" className="dark:bg-slate-900">KRİTİK</option>
                        </select>
                        <input 
                          type="date"
                          className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-white/5 rounded-2xl outline-none focus:border-indigo-600 dark:focus:border-indigo-500 font-bold italic transition-all text-sm text-slate-900 dark:text-white"
                          value={newTask.bitis_tarihi}
                          onChange={(e) => setNewTask({...newTask, bitis_tarihi: e.target.value})}
                        />
                     </div>
                  </div>
                  <button type="submit" className="w-full py-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-sm uppercase italic tracking-widest transition-all">GÖREVİ BAŞLAT</button>
               </form>
            </div>
         </div>
      )}

      {/* Task Detail Side Panel */}
      {showTaskDetail && selectedTask && (
         <div className="fixed inset-0 z-[100] flex justify-end">
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setShowTaskDetail(false)} />
            <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 h-full shadow-2xl border-l border-slate-100 dark:border-white/5 animate-in slide-in-from-right duration-500 flex flex-col">
               <div className="p-8 border-b border-slate-100 dark:border-white/5 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
                  <div className="flex items-center gap-3">
                     <div className="px-3 py-1 bg-indigo-600 text-white text-[10px] font-black rounded-lg italic uppercase tracking-widest">{selectedTask.durum}</div>
                     <span className="text-slate-300 dark:text-slate-700 font-black">/</span>
                     <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase italic">GÖREV DETAYI</span>
                  </div>
                  <button onClick={() => setShowTaskDetail(false)} className="w-10 h-10 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all"><X /></button>
               </div>

               <div className="flex-1 overflow-y-auto p-10 space-y-12">
                  <div className="space-y-4">
                     <h2 className="text-3xl font-black text-slate-900 dark:text-white uppercase italic tracking-tighter leading-none">{selectedTask.gorev_adi}</h2>
                     <p className="text-slate-500 dark:text-slate-400 font-medium italic leading-relaxed">{selectedTask.aciklama || "Açıklama belirtilmemiş."}</p>
                  </div>

                  {/* Subtasks Section */}
                  <div className="space-y-6">
                     <h3 className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest italic flex items-center gap-2">
                        <CheckSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> ALT GÖREVLER ({subtasks.filter(s => s.durum === "Tamamlandı").length}/{subtasks.length})
                     </h3>
                     <div className="space-y-3">
                        {subtasks.map((sub) => (
                           <div key={sub.id} className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-white/5 group">
                              <button 
                                onClick={() => toggleSubtask(sub.id, sub.durum)}
                                className={clsx(
                                  "w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all shrink-0",
                                  sub.durum === "Tamamlandı" ? "bg-emerald-500 border-emerald-500 text-white" : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                                )}
                              >
                                 {sub.durum === "Tamamlandı" && <Check className="w-4 h-4" />}
                              </button>
                              <span className={clsx(
                                "text-xs font-bold italic flex-1",
                                sub.durum === "Tamamlandı" ? "text-slate-400 dark:text-slate-600 line-through" : "text-slate-700 dark:text-slate-300"
                              )}>{sub.alt_gorev_adi}</span>
                           </div>
                        ))}
                        <form onSubmit={handleAddSubtask} className="flex gap-2">
                           <input 
                             className="flex-1 px-5 py-3 bg-white dark:bg-slate-800 border-2 border-slate-100 dark:border-white/5 rounded-xl outline-none focus:border-indigo-600 dark:focus:border-indigo-500 text-xs font-bold italic text-slate-900 dark:text-white"
                             placeholder="YENİ ALT GÖREV..."
                             value={newSubtask}
                             onChange={(e) => setNewSubtask(e.target.value)}
                           />
                           <button type="submit" className="p-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all shrink-0"><Plus className="w-5 h-5" /></button>
                        </form>
                     </div>
                  </div>

                  {/* Comments Section */}
                  <div className="space-y-6">
                     <h3 className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest italic flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> TARTIŞMALAR
                     </h3>
                     <div className="space-y-6">
                        <form onSubmit={handleAddComment} className="flex gap-4">
                           <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-black shrink-0">{session?.user?.name?.charAt(0) || "U"}</div>
                           <div className="flex-1 space-y-3">
                              <textarea 
                                className="w-full p-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-white/5 rounded-2xl outline-none focus:border-indigo-600 dark:focus:border-indigo-500 text-xs font-bold italic transition-all h-24 text-slate-900 dark:text-white"
                                placeholder="BİR YORUM YAZIN..."
                                value={newComment}
                                onChange={(e) => setNewComment(e.target.value)}
                              />
                              <button type="submit" className="px-6 py-2 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase italic tracking-widest hover:bg-indigo-700 transition-all">GÖNDER</button>
                           </div>
                        </form>
                        
                        <div className="space-y-6 pt-4">
                           {comments.map((comm) => (
                              <div key={comm.id} className="flex gap-4">
                                 <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500 font-black shrink-0">{comm.kullanici?.firstName?.charAt(0)}</div>
                                 <div className="flex-1 space-y-1">
                                    <div className="flex items-center justify-between">
                                       <span className="text-[10px] font-black uppercase italic text-slate-900 dark:text-white">{comm.kullanici?.firstName} {comm.kullanici?.lastName}</span>
                                       <span className="text-[8px] text-slate-400 dark:text-slate-500 font-bold">{format(new Date(comm.createdAt), "d MMM HH:mm", { locale: tr })}</span>
                                    </div>
                                    <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl rounded-tl-none border border-slate-100 dark:border-white/5">
                                       <p className="text-xs text-slate-600 dark:text-slate-300 italic leading-relaxed">{comm.yorum_metni}</p>
                                    </div>
                                 </div>
                              </div>
                           ))}
                        </div>
                     </div>
                  </div>
               </div>
            </div>
         </div>
      )}
    </div>
  );
}
