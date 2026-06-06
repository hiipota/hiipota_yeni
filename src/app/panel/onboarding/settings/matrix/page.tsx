"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { 
  ArrowLeft, Loader2, Building2, ShieldAlert, CheckCircle2, EyeOff, LayoutGrid, Filter, Search, Minus
} from "lucide-react";
import { clsx } from "clsx";
import Link from "next/link";

export default function MatrixReportPage() {
  const { data: session } = useSession();
  const router = useRouter();
  
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | "HAS_CUSTOM">("ALL");
  const [activeCell, setActiveCell] = useState<any>(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (session && (session.user as any)?.role !== "SUPER_ADMIN") {
       router.push("/panel/onboarding/tracking");
       return;
    }
    
    fetch("/api/admin/document-matrix")
      .then(res => {
        if (!res.ok) throw new Error("API error");
        return res.json();
      })
      .then(d => {
        setData(d);
        setLoading(false);
      })
      .catch(() => {
        toast.error("Matris verileri yüklenemedi!");
        setLoading(false);
      });
  }, [session, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50 dark:bg-slate-950">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
      </div>
    );
  }

  if (!data) return null;

  const filteredMatrix = data.matrix.filter((row: any) => {
     const matchSearch = row.tenantName.toLocaleLowerCase("tr-TR").includes(searchTerm.toLocaleLowerCase("tr-TR"));
     const hasCustom = Object.keys(row.customSettings).length > 0;
     const matchFilter = filterType === "HAS_CUSTOM" ? hasCustom : true;
     return matchSearch && matchFilter;
  });

    const updateStatus = async (status: string) => {
    if (!activeCell) return;
    setUpdating(true);
    try {
      const res = await fetch("/api/admin/document-matrix", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: activeCell.tenantId,
          templateId: activeCell.templateId,
          isCustom: activeCell.isCustom,
          templateName: activeCell.templateName,
          status
        })
      });
      if (res.ok) {
        // Update local state
        const newData = { ...data };
        const rowIndex = newData.matrix.findIndex((r: any) => r.tenantId === activeCell.tenantId);
        if (rowIndex > -1) {
          if (activeCell.isCustom) {
            newData.matrix[rowIndex].customSettings[activeCell.templateName] = status;
          } else {
            newData.matrix[rowIndex].settings[activeCell.templateId] = status;
          }
        }
        setData(newData);
        toast.success("Evrak statüsü başarıyla güncellendi");
        setActiveCell(null);
      } else {
        toast.error("Güncelleme başarısız oldu");
      }
    } catch {
      toast.error("Bir hata oluştu");
    } finally {
      setUpdating(false);
    }
  };

  const getStatusColor = (status: string | null | undefined, isCustom: boolean = false) => {
    if (!status) return "bg-transparent shadow-none"; // Yoksa boş
    if (status === "NOT_REQUIRED") return "bg-rose-500 shadow-rose-500/30";
    if (status === "OPTIONAL") return "bg-slate-300 dark:bg-slate-600 shadow-slate-500/30";
    if (isCustom && status === "MANDATORY") return "bg-indigo-500 shadow-indigo-500/30"; // Özel zorunlu ise mavi
    return "bg-amber-400 shadow-amber-400/30"; // Global zorunlu ise sarı
  };

  const getStatusIcon = (status: string | null | undefined, isCustom: boolean = false) => {
    if (!status) return <Minus className="w-4 h-4 text-slate-200 dark:text-white/10" />;
    if (status === "NOT_REQUIRED") return <EyeOff className="w-3 h-3 text-white" />;
    if (status === "OPTIONAL") return <CheckCircle2 className="w-3 h-3 text-white" />;
    if (isCustom && status === "MANDATORY") return <LayoutGrid className="w-3 h-3 text-white" />;
    return <ShieldAlert className="w-3 h-3 text-white" />;
  };

  const getStatusLabel = (status: string | null | undefined) => {
    if (!status) return "İstenmiyor (Atanmamış)";
    if (status === "NOT_REQUIRED") return "İstenmiyor / Arşiv";
    if (status === "OPTIONAL") return "Opsiyonel";
    return "Zorunlu";
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 md:p-10 font-sans">
      
      {/* Header */}
      <div className="max-w-[1600px] mx-auto mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <Link 
            href="/panel/onboarding/settings"
            className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 hover:text-indigo-600 hover:border-indigo-300 transition-all shadow-sm"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-3xl font-black text-slate-900 dark:text-white uppercase italic tracking-tight flex items-center gap-3">
              <LayoutGrid className="w-8 h-8 text-indigo-500" />
              Şirket-Evrak Matrisi
            </h1>
            <p className="text-sm text-slate-500 font-medium mt-1">
              Global ve şirkete özel evrak politikalarına kuşbakışı premium genel bakış.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text"
              placeholder="Şirket Ara..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 w-48 focus:w-64 transition-all rounded-xl border border-transparent hover:border-slate-200 dark:hover:border-white/5 bg-slate-50 dark:bg-white/5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="w-px h-8 bg-slate-200 dark:bg-white/10 mx-1"></div>
          <button 
            onClick={() => setFilterType(filterType === "ALL" ? "HAS_CUSTOM" : "ALL")}
            className={clsx(
              "px-4 py-2 rounded-xl text-[10px] font-black uppercase italic flex items-center gap-2 transition-all",
              filterType === "HAS_CUSTOM" 
                ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20" 
                : "bg-slate-50 dark:bg-white/5 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
            )}
          >
            <Filter className="w-3.5 h-3.5" />
            Özel Evraklılar
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="max-w-[1600px] mx-auto mb-6 flex flex-wrap items-center gap-6 p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm">
        <span className="text-[10px] font-black text-slate-400 uppercase italic">Renk Kodları:</span>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-amber-400 shadow-md shadow-amber-400/30 flex items-center justify-center"><ShieldAlert className="w-3 h-3 text-white" /></div>
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Global Zorunlu</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-indigo-500 shadow-md shadow-indigo-500/30 flex items-center justify-center"><LayoutGrid className="w-3 h-3 text-white" /></div>
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Özel Evrak (Zorunlu)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-slate-300 dark:bg-slate-600 shadow-md shadow-slate-500/30 flex items-center justify-center"><CheckCircle2 className="w-3 h-3 text-white" /></div>
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Opsiyonel</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-rose-500 shadow-md shadow-rose-500/30 flex items-center justify-center"><EyeOff className="w-3 h-3 text-white" /></div>
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">İstenmiyor / Arşiv</span>
        </div>
      </div>

      {/* Matrix Table */}
      <div className="max-w-[1600px] mx-auto bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-200 dark:border-white/10 shadow-xl overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-white/5 border-b border-slate-200 dark:border-white/10">
                <th className="p-4 sticky left-0 z-20 bg-slate-50 dark:bg-[#151a2a] border-r border-slate-200 dark:border-white/10 min-w-[250px] shadow-[4px_0_15px_-3px_rgba(0,0,0,0.05)]">
                  <span className="text-[10px] font-black text-slate-400 uppercase italic">Şirket Adı</span>
                </th>
                
                {/* Global Templates */}
                {data.templates.map((t: any) => (
                  <th key={t.id} className="p-4 min-w-[100px] max-w-[140px] border-r border-slate-100 dark:border-white/5 align-bottom">
                    <div className="whitespace-normal leading-tight text-[9px] font-black text-slate-500 dark:text-slate-400 uppercase italic break-words line-clamp-3" title={t.name}>
                      {t.name}
                    </div>
                  </th>
                ))}
                
                {/* Custom Templates */}
                {data.customTemplates.length > 0 && <th className="w-2 bg-slate-100 dark:bg-white/10 p-0 border-r border-slate-200 dark:border-white/10"></th>}
                
                {data.customTemplates.map((t: any) => (
                  <th key={t.id} className="p-4 min-w-[100px] max-w-[140px] border-r border-indigo-100 dark:border-indigo-500/20 bg-indigo-50/30 dark:bg-indigo-500/5 align-bottom">
                    <div className="whitespace-normal leading-tight text-[9px] font-black text-indigo-600 dark:text-indigo-400 uppercase italic break-words line-clamp-3" title={t.name}>
                      {t.name}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {filteredMatrix.map((row: any) => (
                <tr key={row.tenantId} className="group hover:bg-slate-50/50 dark:hover:bg-white/2 transition-colors">
                  <td className="p-0 sticky left-0 z-10 bg-white dark:bg-[#0f172a] group-hover:bg-slate-50/50 dark:group-hover:bg-[#111827] border-r border-slate-200 dark:border-white/10 shadow-[4px_0_15px_-3px_rgba(0,0,0,0.05)] transition-colors">
                    <div className="p-4 h-full flex flex-col justify-center">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 dark:from-white/5 dark:to-white/10 flex items-center justify-center shrink-0">
                          <Building2 className="w-4 h-4 text-slate-500" />
                        </div>
                        <span className="text-xs font-black text-slate-800 dark:text-white uppercase italic truncate">
                          {row.tenantName}
                        </span>
                      </div>
                    </div>
                  </td>
                  
                  {/* Global Evrak Durumları */}
                  {data.templates.map((t: any) => {
                    const status = row.settings[t.id];
                    return (
                      <td key={t.id} className="p-4 border-r border-slate-100 dark:border-white/5 text-center">
                        <div className="flex justify-center">
                          <div 
                            className={clsx(
                              "w-8 h-8 rounded-xl flex items-center justify-center shadow-sm transition-all hover:scale-110 cursor-pointer hover:ring-2 hover:ring-indigo-500 hover:ring-offset-2 dark:hover:ring-offset-slate-900",
                              getStatusColor(status, false)
                            )}
                            onClick={() => setActiveCell({
                              tenantId: row.tenantId,
                              tenantName: row.tenantName,
                              templateId: t.id,
                              templateName: t.name,
                              isCustom: false,
                              status: status || "MANDATORY"
                            })}
                            title={getStatusLabel(status)}
                          >
                            {getStatusIcon(status, false)}
                          </div>
                        </div>
                      </td>
                    );
                  })}
                  
                  {/* Custom Evrak Durumları */}
                  {data.customTemplates.length > 0 && <td className="w-2 bg-slate-50 dark:bg-white/5 p-0 border-r border-slate-100 dark:border-white/10"></td>}
                  
                  {data.customTemplates.map((t: any) => {
                    const status = row.customSettings[t.name]; // check by name
                    return (
                      <td key={t.id} className="p-4 border-r border-indigo-50 dark:border-indigo-500/10 bg-indigo-50/10 dark:bg-transparent text-center">
                        <div className="flex justify-center">
                          <div 
                            className={clsx(
                              "w-8 h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer hover:scale-110 hover:ring-2 hover:ring-indigo-500 hover:ring-offset-2 dark:hover:ring-offset-slate-900",
                              status ? "shadow-sm " + getStatusColor(status, true) : "bg-transparent opacity-50 hover:opacity-100 hover:bg-slate-100 dark:hover:bg-white/10"
                            )}
                            onClick={() => setActiveCell({
                              tenantId: row.tenantId,
                              tenantName: row.tenantName,
                              templateId: t.id,
                              templateName: t.name,
                              isCustom: true,
                              status: status || "MANDATORY"
                            })}
                            title={status ? getStatusLabel(status) : "Atanmamış"}
                          >
                            {getStatusIcon(status, true)}
                          </div>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
              
              {filteredMatrix.length === 0 && (
                <tr>
                  <td colSpan={data.templates.length + data.customTemplates.length + 2} className="p-12 text-center text-slate-500 font-medium">
                    Aradığınız kritere uygun şirket bulunamadı.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Update Modal */}
      {activeCell && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-sm w-full p-8 animate-in zoom-in-95 duration-200 border border-slate-100 dark:border-white/10">
            <h3 className="text-sm font-black text-slate-400 uppercase italic mb-1 text-center">Evrak Statüsü Değiştir</h3>
            <p className="text-lg font-bold text-slate-800 dark:text-white text-center mb-1">{activeCell.templateName}</p>
            <p className="text-xs text-slate-500 font-medium text-center mb-6">Firma: {activeCell.tenantName}</p>
            
            <div className="space-y-3">
              {[
                { id: "MANDATORY", label: "Zorunlu", color: "bg-amber-400 text-white border-amber-500 hover:bg-amber-500 shadow-amber-400/30" },
                { id: "OPTIONAL", label: "Opsiyonel", color: "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-white border-slate-300 dark:border-slate-600 hover:bg-slate-300 dark:hover:bg-slate-600 shadow-slate-500/30" },
                { id: "NOT_REQUIRED", label: "İstenmiyor / Arşiv", color: "bg-rose-500 text-white border-rose-600 hover:bg-rose-600 shadow-rose-500/30" },
              ].map(opt => (
                <button
                  key={opt.id}
                  disabled={updating}
                  onClick={() => updateStatus(opt.id)}
                  className={clsx(
                    "w-full py-3.5 rounded-2xl font-black text-xs uppercase italic transition-all border shadow-md flex items-center justify-center gap-2",
                    opt.color,
                    activeCell.status === opt.id ? "ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-slate-900 scale-[1.02]" : "opacity-80 hover:opacity-100 hover:scale-[1.02]",
                    updating && "opacity-50 cursor-not-allowed"
                  )}
                >
                  {updating && activeCell.status === opt.id ? <Loader2 className="w-4 h-4 animate-spin" /> : getStatusIcon(opt.id, activeCell.isCustom)}
                  {opt.label}
                </button>
              ))}
            </div>
            
            <button
              onClick={() => setActiveCell(null)}
              disabled={updating}
              className="w-full mt-6 py-3 rounded-2xl border border-slate-200 dark:border-white/10 text-slate-500 font-black text-xs uppercase italic hover:bg-slate-50 dark:hover:bg-white/5 transition-all"
            >
              Vazgeç
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
