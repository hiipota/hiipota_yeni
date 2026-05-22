"use client";

import { useState, useEffect, Suspense } from "react";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { 
  Plus, Search, Filter, MoreVertical, 
  LayoutGrid, List, Calendar, Users, 
  BarChart3, ArrowRight, Clock, Trash2, 
  Edit, Star, ChevronRight, Zap, Layers,
  FileText, CheckCircle2, AlertCircle, Kanban as KanbanIcon,
  Settings
} from "lucide-react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { toast } from "sonner";
import { clsx } from "clsx";
import TenantSelector from "@/components/TenantSelectorNavigation";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";

interface Project {
  id: string;
  proje_adi: string;
  aciklama: string;
  durum: string;
  baslangic_tarihi: string;
  bitis_tarihi: string;
  _count: { gorevler: number };
  olusturucu: { firstName: string; lastName: string };
}

function ProjectsContent() {
  const router = useRouter();
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const tenantId = searchParams.get("tenantId");

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchTerm, setSearchTerm] = useState("");
  const [tenants, setTenants] = useState<{ id: string, name: string }[]>([]);
  
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  
  const [newProject, setNewProject] = useState({
    proje_adi: "",
    aciklama: "",
    baslangic_tarihi: "",
    bitis_tarihi: "",
    durum: "Aktif",
    sirket_id: ""
  });

  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";

  const fetchProjects = async () => {
    try {
      const url = tenantId ? `/api/projects?tenantId=${tenantId}` : "/api/projects";
      const res = await fetch(url);
      if (res.ok) setProjects(await res.json());
      
      const tempRes = await fetch("/api/projects/templates");
      if (tempRes.ok) setTemplates(await tempRes.json());
      
      if (isSuperAdmin) {
        const tRes = await fetch("/api/admin/tenants");
        if (tRes.ok) {
          const tData = await tRes.json();
          setTenants(tData.tenants || []);
        }
      }
    } catch (error) {
      toast.error("Projeler yüklenemedi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session) fetchProjects();
  }, [session, tenantId]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newProject,
          sirket_id: tenantId || newProject.sirket_id || session?.user?.tenantId,
          templateId: selectedTemplate
        })
      });

      if (res.ok) {
        toast.success("Proje başarıyla oluşturuldu");
        setShowCreateModal(false);
        fetchProjects();
      }
    } catch (error) {
      toast.error("Proje oluşturulamadı");
    }
  };

  const filteredProjects = projects.filter(p => 
    p.proje_adi.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-screen bg-slate-50 dark:bg-slate-950">
      <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4" />
      <h2 className="text-sm font-black text-slate-400 uppercase tracking-widest animate-pulse">PROJELER HAZIRLANIYOR...</h2>
    </div>
  );

  const stats = [
    {
      id: "active_projects",
      title: "AKTİF PROJELER",
      value: projects.filter(p => p.durum === "Aktif").length,
      subtitle: "Devam Eden Süreçler",
      icon: <Zap className="w-5 h-5" />,
      colorClass: "bg-amber-500",
      detailType: "table" as const,
      hoverSummary: [
        { label: "Toplam Proje", value: projects.length },
        { label: "Aktif Oranı", value: projects.length ? `%${Math.round((projects.filter(p => p.durum === "Aktif").length / projects.length) * 100)}` : "%0" }
      ]
    },
    {
      id: "total_tasks",
      title: "TOPLAM GÖREV",
      value: projects.reduce((acc, p) => acc + (p._count?.gorevler || 0), 0),
      subtitle: "Atanan Operasyonlar",
      icon: <Layers className="w-5 h-5" />,
      colorClass: "bg-indigo-500",
      detailType: "table" as const,
      hoverSummary: [
        { label: "Proje Başına Ort.", value: projects.length ? (projects.reduce((acc, p) => acc + (p._count?.gorevler || 0), 0) / projects.length).toFixed(1) : 0 }
      ]
    },
    {
      id: "completed_projects",
      title: "BİTEN PROJELER",
      value: projects.filter(p => p.durum === "Tamamlandı").length,
      subtitle: "Başarıyla Kapananlar",
      icon: <CheckCircle2 className="w-5 h-5" />,
      colorClass: "bg-emerald-500",
      detailType: "table" as const,
      hoverSummary: [
        { label: "Bitirme Oranı", value: projects.length ? `%${Math.round((projects.filter(p => p.durum === "Tamamlandı").length / projects.length) * 100)}` : "%0" }
      ]
    },
    {
      id: "delayed_projects",
      title: "GECİKENLER",
      value: 0,
      subtitle: "Termini Aşanlar",
      icon: <AlertCircle className="w-5 h-5" />,
      colorClass: "bg-red-500",
      detailType: "table" as const,
      hoverSummary: [
        { label: "Kritik Uyarılar", value: 0 }
      ]
    }
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-700 min-h-screen pb-20">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="GÖREV & PROJE MERKEZİ"
          subtitle="Teknopark bünyesindeki tüm operasyonel süreçlerin merkezi yönetim paneli."
          icon={<Layers className="w-6 h-6 text-indigo-500" />}
          onSearch={(q) => setSearchTerm(q)}
          searchPlaceholder="Projelerde ara..."
          rightContent={
            <div className="flex items-center gap-3">
              <button 
                onClick={() => router.push("/panel/projects/settings")}
                className="p-3 bg-white dark:bg-slate-800 text-slate-400 hover:text-indigo-600 rounded-2xl border border-slate-100 dark:border-white/5 shadow-sm transition-all"
                title="Modül Ayarları"
              >
                <Settings className="w-5 h-5" />
              </button>
              {isSuperAdmin && (
                <TenantSelector tenants={tenants} currentTenantId={tenantId} />
              )}
              <div className="hidden sm:flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200/50 dark:border-white/5">
                <button 
                  onClick={() => setViewMode("grid")}
                  className={clsx("p-2.5 rounded-xl transition-all", viewMode === "grid" ? "bg-white dark:bg-slate-700 text-indigo-600 shadow-lg shadow-indigo-500/10" : "text-slate-400 hover:text-slate-600")}
                >
                  <LayoutGrid className="w-5 h-5" />
                </button>
                <button 
                  onClick={() => setViewMode("list")}
                  className={clsx("p-2.5 rounded-xl transition-all", viewMode === "list" ? "bg-white dark:bg-slate-700 text-indigo-600 shadow-lg shadow-indigo-500/10" : "text-slate-400 hover:text-slate-600")}
                >
                  <List className="w-5 h-5" />
                </button>
              </div>
              <button 
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest italic shadow-xl shadow-indigo-600/20 hover:bg-indigo-700 hover:-translate-y-1 transition-all active:translate-y-0"
              >
                <Plus className="w-4 h-4" /> YENİ PROJE BAŞLAT
              </button>
            </div>
          }
        />
      </div>

      <div id="module-stats" className="-mt-12">
        <DashboardStats 
          isSuperAdmin={isSuperAdmin}
          stats={stats}
        />
      </div>

      <div className="max-w-[1600px] mx-auto p-2">
         {/* Project Grid */}
         <div className={clsx(
           "grid gap-8",
           viewMode === "grid" ? "grid-cols-1 md:grid-cols-2 xl:grid-cols-3" : "grid-cols-1"
         )}>
           {filteredProjects.length === 0 ? (
              <div className="col-span-full py-32 text-center bg-white dark:bg-slate-900/50 rounded-[3rem] border border-slate-200/60 dark:border-white/5 shadow-sm">
                 <div className="w-24 h-24 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Search className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                 </div>
                 <h3 className="text-xl font-black text-slate-400 dark:text-slate-500 uppercase italic">Sonuç Bulunamadı</h3>
                 <p className="text-slate-400 dark:text-slate-500 text-sm mt-2">Farklı bir arama terimi deneyin veya yeni bir proje başlatın.</p>
              </div>
           ) : (
             filteredProjects.map((project) => {
               const progress = 45; 
               return (
                 <div 
                   key={project.id}
                   onClick={() => router.push(`/panel/projects/${project.id}`)}
                   className={clsx(
                     "group bg-white dark:bg-slate-900/50 rounded-[3rem] border border-slate-200/60 dark:border-white/5 overflow-hidden hover:border-indigo-300 dark:hover:border-indigo-500/20 hover:shadow-2xl hover:shadow-indigo-600/10 dark:hover:shadow-indigo-500/5 transition-all duration-500 cursor-pointer relative flex flex-col",
                     viewMode === "list" ? "md:flex-row md:items-center md:p-6 md:gap-8" : ""
                   )}
                 >
                    <div className="absolute top-0 right-0 p-8 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                       <ArrowRight className="w-6 h-6 text-indigo-600 dark:text-indigo-400 -rotate-45" />
                    </div>

                    <div className={clsx(
                      "relative overflow-hidden",
                      viewMode === "list" ? "w-full md:w-24 h-48 md:h-24 shrink-0 rounded-t-[3rem] md:rounded-2xl" : "h-48 rounded-t-[3rem]"
                    )}>
                       <div className="absolute inset-0 bg-gradient-to-br from-indigo-600 to-indigo-900 dark:from-indigo-850 dark:to-indigo-950 opacity-90" />
                       <div className="absolute inset-0 flex items-center justify-center">
                          <span className="text-5xl md:text-3xl font-black text-white/20 italic select-none uppercase">{project.proje_adi.charAt(0)}</span>
                       </div>
                       <div className="absolute bottom-4 left-6">
                          <span className="px-3 py-1 bg-white/20 backdrop-blur-md text-white text-[9px] font-black rounded-lg uppercase tracking-widest border border-white/20">
                             {project.durum?.toUpperCase() || "AKTİF"}
                          </span>
                       </div>
                    </div>

                    <div className="p-8 flex-1 flex flex-col">
                       <div className="flex items-start justify-between mb-2">
                          <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase italic tracking-tight group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">{project.proje_adi}</h3>
                          <button className="text-slate-300 hover:text-slate-600 dark:hover:text-slate-400 transition-colors p-1" onClick={(e) => e.stopPropagation()}>
                             <MoreVertical className="w-5 h-5" />
                          </button>
                       </div>
                       <p className="text-slate-500 dark:text-slate-400 text-sm font-medium italic line-clamp-2 mb-8 leading-relaxed">
                          {project.aciklama || "Proje açıklaması henüz girilmemiş."}
                       </p>

                       <div className="space-y-4 mt-auto">
                          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest italic">
                             <span className="text-slate-400 dark:text-slate-500">Tamamlanma Oranı</span>
                             <span className="text-indigo-600 dark:text-indigo-400">%{progress}</span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200/40 dark:border-white/5">
                             <div className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 dark:from-indigo-600 dark:to-indigo-400 rounded-full transition-all duration-1000 group-hover:scale-x-105 origin-left" style={{ width: `${progress}%` }} />
                          </div>

                          <div className="flex items-center justify-between pt-6 border-t border-slate-50 dark:border-white/5 mt-4">
                             <div className="flex -space-x-3">
                                {[1,2,3].map(i => (
                                  <div key={i} className="w-9 h-9 rounded-xl border-2 border-white dark:border-slate-900 bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[10px] font-black text-slate-500 dark:text-slate-400 shadow-sm">
                                     {String.fromCharCode(64 + i)}
                                  </div>
                                ))}
                                <div className="w-9 h-9 rounded-xl border-2 border-white dark:border-slate-900 bg-indigo-50 dark:bg-indigo-950/30 flex items-center justify-center text-[10px] font-black text-indigo-600 dark:text-indigo-400 shadow-sm">
                                   +2
                                </div>
                             </div>
                             <div className="flex items-center gap-4">
                                <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500 text-[10px] font-bold">
                                   <Layers className="w-3.5 h-3.5" />
                                   {project._count?.gorevler || 0} GÖREV
                                </div>
                                <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500 text-[10px] font-bold">
                                   <Clock className="w-3.5 h-3.5" />
                                   {project.bitis_tarihi ? format(new Date(project.bitis_tarihi), "d MMM", { locale: tr }) : "-"}
                                </div>
                             </div>
                          </div>
                       </div>
                    </div>
                 </div>
               );
             })
           )}
         </div>
      </div>

      {/* Create Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
           <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-[3.5rem] shadow-2xl border border-slate-100 dark:border-white/5 animate-in zoom-in-95 duration-500 overflow-hidden">
              <div className="p-10 border-b border-slate-100 dark:border-white/5 bg-[#F8FAFC] dark:bg-slate-900/50 flex items-center justify-between">
                 <div>
                    <h2 className="text-3xl font-black text-slate-900 dark:text-white uppercase italic tracking-tighter">YENİ PROJE BAŞLAT</h2>
                    <p className="text-slate-500 dark:text-slate-400 text-sm font-medium italic mt-1">Stratejik hedeflerinizi gerçeğe dönüştürün.</p>
                 </div>
                 <button onClick={() => setShowCreateModal(false)} className="w-12 h-12 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white font-black transition-all">X</button>
              </div>
              
              <form onSubmit={handleCreateProject} className="p-10 space-y-8">
                 <div className="space-y-6">
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest italic ml-2">PROJE BAŞLIĞI</label>
                       <input 
                         required
                         className="w-full px-8 py-5 bg-slate-50 dark:bg-slate-800/50 border-2 border-transparent dark:border-white/5 rounded-[2rem] outline-none focus:bg-white dark:focus:bg-slate-850 focus:border-indigo-600 dark:focus:border-indigo-500 font-black transition-all italic text-lg text-slate-900 dark:text-white"
                         placeholder="Örn: 2024 Ar-Ge Vizyon Projesi"
                         value={newProject.proje_adi}
                         onChange={(e) => setNewProject({...newProject, proje_adi: e.target.value})}
                       />
                    </div>

                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest italic ml-2">HAZIR ŞABLON KULLAN (OPSİYONEL)</label>
                       <div className="grid grid-cols-2 gap-4">
                          {templates.length === 0 ? (
                            <div className="col-span-2 p-4 bg-slate-50 dark:bg-slate-850/50 rounded-2xl border border-dashed border-slate-200 dark:border-white/10 text-center text-[10px] font-black text-slate-400 italic">Kayıtlı şablon bulunamadı.</div>
                          ) : (
                            templates.map(t => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => setSelectedTemplate(selectedTemplate === t.id ? null : t.id)}
                                className={clsx(
                                  "p-4 rounded-2xl border-2 text-left transition-all",
                                  selectedTemplate === t.id 
                                    ? "bg-indigo-50 dark:bg-indigo-950/20 border-indigo-600 dark:border-indigo-500" 
                                    : "bg-white dark:bg-slate-800 border-slate-100 dark:border-white/5 hover:border-indigo-200 dark:hover:border-indigo-500/30"
                                )}
                              >
                                 <div className="text-[11px] font-black uppercase italic text-slate-900 dark:text-white">{t.sablon_adi}</div>
                                 <div className="text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-tighter mt-1">{t.kategori}</div>
                              </button>
                            ))
                          )}
                       </div>
                    </div>

                    {isSuperAdmin && !tenantId && (
                      <div className="space-y-2">
                         <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest italic ml-2">ŞİRKET SEÇİN</label>
                         <select 
                          required
                          className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-2 border-transparent dark:border-white/5 rounded-2xl outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-600 dark:focus:border-indigo-500 font-black transition-all text-sm italic text-slate-900 dark:text-white"
                          value={newProject.sirket_id}
                          onChange={(e) => setNewProject({...newProject, sirket_id: e.target.value})}
                         >
                            <option value="" className="dark:bg-slate-900">Şirket Seçin...</option>
                            {tenants.map(t => (
                              <option key={t.id} value={t.id} className="dark:bg-slate-900">{t.name}</option>
                            ))}
                         </select>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-6">
                       <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest italic ml-2">BAŞLANGIÇ</label>
                          <input 
                            type="date"
                            className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-2 border-transparent dark:border-white/5 rounded-2xl outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-600 dark:focus:border-indigo-500 font-black transition-all italic text-slate-900 dark:text-white"
                            value={newProject.baslangic_tarihi}
                            onChange={(e) => setNewProject({...newProject, baslangic_tarihi: e.target.value})}
                          />
                       </div>
                       <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest italic ml-2">TERMİN (BİTİŞ)</label>
                          <input 
                            type="date"
                            className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-2 border-transparent dark:border-white/5 rounded-2xl outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-600 dark:focus:border-indigo-500 font-black transition-all italic text-slate-900 dark:text-white"
                            value={newProject.bitis_tarihi}
                            onChange={(e) => setNewProject({...newProject, bitis_tarihi: e.target.value})}
                          />
                       </div>
                    </div>
                 </div>

                 <button type="submit" className="w-full py-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[2rem] font-black text-sm shadow-2xl shadow-indigo-600/30 transition-all uppercase tracking-widest italic flex items-center justify-center gap-3">
                    STRATEJİK SÜRECİ BAŞLAT <ArrowRight className="w-5 h-5" />
                 </button>
              </form>
           </div>
        </div>
      )}
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense fallback={<div className="p-20 text-center font-black animate-pulse text-slate-400 uppercase italic">Yükleniyor...</div>}>
      <ProjectsContent />
    </Suspense>
  );
}
