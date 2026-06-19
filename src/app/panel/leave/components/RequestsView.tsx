"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Search, ChevronRight, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { clsx } from "clsx";
import DynamicTable from "@/components/DynamicTable";
import LeaveCalendar from "./LeaveCalendar";

interface Props {
  tenantId?: string;
  onOpenDetail: (id: string) => void;
  onNew: () => void;
}

export default function RequestsView({ tenantId, onOpenDetail, onNew }: Props) {
  const { data: session } = useSession();
  const [viewMode, setViewMode] = useState<"table" | "calendar">("table");
  const [requestTab, setRequestTab] = useState<"MINE" | "APPROVALS">("MINE");
  const [search, setSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const isEmployee = session?.user?.role === "EMPLOYEE";

  const handleQuickAction = async (id: string, action: "OVERRIDE_APPROVE" | "OVERRIDE_REJECT", e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`Talebi ${action === "OVERRIDE_APPROVE" ? "onaylamak" : "reddetmek"} istediğinize emin misiniz?`)) return;
    
    setProcessingId(id);
    try {
      const res = await fetch(`/api/leave/requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason: "Hızlı İşlem" })
      });
      if (res.ok) {
        setRefreshKey(prev => prev + 1);
      } else {
        const d = await res.json();
        alert(d.error || "İşlem başarısız.");
      }
    } catch (err) {
      alert("Sunucu hatası.");
    } finally {
      setProcessingId(null);
    }
  };

  const getColumns = () => {
    const cols: any[] = [
      { 
        key: "employee.fullName", 
        label: "PERSONEL", 
        width: "180px", 
        render: (_: any, row: any) => (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/50 dark:to-purple-900/50 flex items-center justify-center text-indigo-700 dark:text-indigo-300 font-black text-[10px] uppercase italic">
              {row.employee?.firstName?.[0]}{row.employee?.lastName?.[0]}
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] font-black text-slate-800 dark:text-slate-200 uppercase italic leading-none mb-1">
                {row.employee?.firstName} {row.employee?.lastName}
              </span>
              <span className="text-[9px] font-bold text-slate-400 uppercase italic leading-none">
                {row.employee?.department || "Departman Yok"}
              </span>
            </div>
          </div>
        )
      },
      { key: "leaveType.name", label: "İZİN TÜRÜ", width: "130px", render: (val: any) => <span className="font-bold text-[10px] text-slate-600 dark:text-slate-300 italic">{val}</span> },
      { key: "startDate", label: "TARİH", width: "150px", render: (val: any, row: any) => (
         <div className="flex flex-col">
           <span className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase italic leading-none mb-1">{new Date(val).toLocaleDateString("tr-TR")}</span>
           <span className="text-[9px] font-bold text-slate-400 uppercase italic leading-none">{new Date(row.endDate).toLocaleDateString("tr-TR")}</span>
         </div>
      )},
      { key: "totalDays", label: "SÜRE", width: "80px", render: (val: any) => <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-1 rounded-lg uppercase italic">{val} GÜN</span> },
      { key: "status", label: "DURUM", width: "160px", render: (val: any, row: any) => {
        if (val === "PENDING" && row.approvals && row.approvals.length > 0) {
          const pendingApproval = row.approvals.find((a: any) => a.status === "PENDING");
          if (pendingApproval) {
            let roleName = "Yönetici";
            if (pendingApproval.approverOrder === 2) roleName = "İK";
            if (pendingApproval.approverOrder === 3) roleName = "Şirket Sahibi";
            
            return (
              <div className="flex flex-col gap-1.5 w-full">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase italic bg-amber-50 text-amber-600 dark:bg-amber-500/10">
                    BEKLİYOR
                  </span>
                  <span className="text-[9px] text-slate-500 font-medium">Sıra: <b className="text-amber-600">{roleName}</b></span>
                </div>
                <div className="flex gap-1 w-full">
                  {row.approvals.map((a: any, idx: number) => (
                    <div key={a.id} className={clsx("h-1.5 flex-1 rounded-full", a.status === "APPROVED" ? "bg-emerald-500" : a.status === "PENDING" ? "bg-amber-400 animate-pulse" : a.status === "REJECTED" ? "bg-rose-500" : "bg-slate-200 dark:bg-slate-700")} title={`Adım ${idx + 1}: ${a.status}`} />
                  ))}
                </div>
              </div>
            )
          }
        }
        
        return (
          <span className={clsx("px-2.5 py-1 rounded-lg text-[9px] font-black uppercase italic inline-flex items-center gap-1", 
            val === "APPROVED" ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10" : 
            val === "REJECTED" ? "bg-rose-50 text-rose-600 dark:bg-rose-500/10" : 
            val === "CANCELLED" ? "bg-slate-100 text-slate-600 dark:bg-slate-800" :
            "bg-amber-50 text-amber-600 dark:bg-amber-500/10")}>
            {val === "APPROVED" ? "ONAYLANDI" : val === "REJECTED" ? "REDDEDİLDİ" : val === "CANCELLED" ? "İPTAL EDİLDİ" : "BEKLİYOR"}
          </span>
        )
      }}
    ];

    if (requestTab === "APPROVALS" && !isEmployee) {
      cols.push({
        key: "actions",
        label: "HIZLI İŞLEM",
        width: "150px",
        render: (_: any, row: any) => {
          if (row.status !== "PENDING") return <span className="text-slate-300">-</span>;
          if (processingId === row.id) return <Loader2 className="w-4 h-4 text-indigo-500 animate-spin" />;
          
          return (
            <div className="flex items-center gap-2">
              <button 
                onClick={(e) => handleQuickAction(row.id, "OVERRIDE_APPROVE", e)}
                className="p-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-500 hover:text-white rounded-lg transition-colors group"
                title="Hızlı Onayla"
              >
                <CheckCircle2 className="w-4 h-4" />
              </button>
              <button 
                onClick={(e) => handleQuickAction(row.id, "OVERRIDE_REJECT", e)}
                className="p-1.5 bg-rose-50 text-rose-600 hover:bg-rose-500 hover:text-white rounded-lg transition-colors group"
                title="Hızlı Reddet"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </div>
          );
        }
      });
    }

    return cols;
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 p-4 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex gap-2 p-1 bg-slate-50 dark:bg-slate-800 rounded-2xl w-full md:w-auto">
          <button 
            onClick={() => setRequestTab("MINE")} 
            className={clsx("flex-1 md:flex-none px-6 py-2.5 rounded-xl text-[10px] font-black uppercase italic transition-all", requestTab === "MINE" ? "bg-white dark:bg-slate-700 text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700")}
          >
            Taleplerim
          </button>
          {!isEmployee && (
            <button 
              onClick={() => setRequestTab("APPROVALS")} 
              className={clsx("flex-1 md:flex-none px-6 py-2.5 rounded-xl text-[10px] font-black uppercase italic transition-all flex items-center justify-center gap-2", requestTab === "APPROVALS" ? "bg-white dark:bg-slate-700 text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700")}
            >
              Onaylayacaklarım
              {requestTab === "MINE" && <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>}
            </button>
          )}
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="flex gap-1 p-1 bg-slate-50 dark:bg-slate-800 rounded-xl">
            <button onClick={() => setViewMode("table")} className={clsx("px-4 py-2 rounded-lg text-[10px] font-black uppercase italic transition-all", viewMode === "table" ? "bg-white dark:bg-slate-700 text-indigo-600 shadow-sm" : "text-slate-400")}>Liste</button>
            <button onClick={() => setViewMode("calendar")} className={clsx("px-4 py-2 rounded-lg text-[10px] font-black uppercase italic transition-all", viewMode === "calendar" ? "bg-white dark:bg-slate-700 text-indigo-600 shadow-sm" : "text-slate-400")}>Takvim</button>
          </div>
          <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 hidden md:block" />
          <div className="relative flex-1 md:flex-none">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Personel ara..." 
              value={search} 
              onChange={(e) => setSearch(e.target.value)} 
              className="w-full md:w-64 pl-11 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold italic outline-none focus:border-indigo-500 transition-colors" 
            />
          </div>
        </div>
      </div>

      {viewMode === "table" ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[2rem] overflow-hidden shadow-sm">
          <DynamicTable 
            apiEndpoint="/api/leave/requests"
            tableName="leave_requests"
            refreshKey={refreshKey}
            extraParams={{ search, type: requestTab, tenantId }}
            columns={getColumns()}
            onEdit={(row) => onOpenDetail(row.id)}
          />
        </div>
      ) : (
        <LeaveCalendar />
      )}
    </div>
  );
}
