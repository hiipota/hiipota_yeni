"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Search, FileText, ChevronRight, Clock, Calendar } from "lucide-react";
import { clsx } from "clsx";
import DynamicTable from "@/components/DynamicTable";

import LeaveCalendar from "./LeaveCalendar";

interface Props {
  onOpenDetail: (id: string) => void;
  onNew: () => void;
}

export default function RequestsView({ onOpenDetail, onNew }: Props) {
  const { data: session } = useSession();
  const [viewMode, setViewMode] = useState<"table" | "calendar">("table");
  const [requestTab, setRequestTab] = useState<"MINE" | "APPROVALS">("MINE");
  const [search, setSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const isEmployee = session?.user?.role === "EMPLOYEE";

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex gap-4 items-center">
          <div className="p-1 bg-slate-50 dark:bg-white/5 rounded-2xl flex">
            <button onClick={() => setRequestTab("MINE")} className={clsx("px-4 py-2 rounded-xl text-[9px] font-black uppercase italic transition-all", requestTab === "MINE" ? "bg-white dark:bg-white/10 text-indigo-600 shadow-sm" : "text-slate-400")}>Taleplerim</button>
            {!isEmployee && (
              <button onClick={() => setRequestTab("APPROVALS")} className={clsx("px-4 py-2 rounded-xl text-[9px] font-black uppercase italic transition-all", requestTab === "APPROVALS" ? "bg-white dark:bg-white/10 text-indigo-600 shadow-sm" : "text-slate-400")}>Onaylayacaklarım</button>
            )}
          </div>
          <div className="w-px h-6 bg-slate-200 dark:bg-white/10 mx-2" />
          <div className="p-1 bg-slate-50 dark:bg-white/5 rounded-2xl flex">
            <button onClick={() => setViewMode("table")} className={clsx("px-4 py-2 rounded-xl text-[9px] font-black uppercase italic transition-all", viewMode === "table" ? "bg-white dark:bg-white/10 text-indigo-600 shadow-sm" : "text-slate-400")}>Liste</button>
            <button onClick={() => setViewMode("calendar")} className={clsx("px-4 py-2 rounded-xl text-[9px] font-black uppercase italic transition-all", viewMode === "calendar" ? "bg-white dark:bg-white/10 text-indigo-600 shadow-sm" : "text-slate-400")}>Takvim</button>
          </div>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Personel ara..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-12 pr-6 py-3 bg-slate-50 dark:bg-white/5 rounded-2xl text-sm font-bold italic w-64 outline-none" />
          </div>
        </div>
      </div>

      {viewMode === "table" ? (
        <DynamicTable 
          apiEndpoint="/api/leave/requests"
          tableName="leave_requests"
          refreshKey={refreshKey}
          extraParams={{ search, type: requestTab }}
          columns={[
            { 
              key: "employee.fullName", 
              label: "PERSONEL", 
              width: "180px", 
              render: (_: any, row: any) => (
                <div className="flex items-center gap-2">
                  <div className="flex flex-col">
                    <span className="text-[8px] font-black text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded leading-none w-fit mb-1">
                      #{(row.employee as any)?.systemCode || "1001"}
                    </span>
                    <span className="text-[10px] font-black uppercase italic leading-none">
                      {row.employee?.firstName} {row.employee?.lastName}
                    </span>
                  </div>
                </div>
              )
            },
            { key: "leaveType.name", label: "İZİN TÜRÜ", width: "150px" },
            { key: "startDate", label: "TARİH", width: "150px", render: (val: any, row: any) => (
               <span className="text-[9px] font-bold uppercase italic">{new Date(val).toLocaleDateString("tr-TR")} - {new Date(row.endDate).toLocaleDateString("tr-TR")}</span>
            )},
            { key: "totalDays", label: "SÜRE", width: "80px", render: (val: any) => <span className="text-[9px] font-bold uppercase italic">{val} GÜN</span> },
            { 
              key: "remainingBalance", 
              label: "İzin Bakiyesi", 
              width: "120px", 
              render: (val: any) => (
                <span className="text-[9px] font-black text-indigo-600 bg-indigo-50 dark:bg-indigo-500/10 px-2.5 py-1 rounded-lg italic">
                  {val !== null && val !== undefined ? `${val} Gün` : "-"}
                </span>
              )
            },
            { key: "currentApprover", label: "BEKLEYEN ONAY", width: "150px", render: (_: any, row: any) => {
              const pending = row.approvals?.[0]?.approver;
              if (!pending || row.status !== "PENDING") return <span className="text-[9px] text-slate-400 italic">-</span>;
              return (
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center text-[8px] font-black italic">
                    {pending.firstName?.[0]}
                  </div>
                  <span className="text-[9px] font-black uppercase italic text-amber-600">
                    {pending.firstName} {pending.lastName}
                  </span>
                </div>
              );
            }},
            { key: "status", label: "STATÜ", width: "100px", render: (val: any) => (
              <span className={clsx("px-2 py-0.5 rounded-full text-[8px] font-black uppercase italic", 
                val === "APPROVED" ? "bg-emerald-50 text-emerald-600" : 
                val === "REJECTED" ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-600")}>
                {val === "APPROVED" ? "ONAYLANDI" : val === "REJECTED" ? "REDDEDİLDİ" : "BEKLİYOR"}
              </span>
            )}
          ]}
          onEdit={(row) => onOpenDetail(row.id)}
        />
      ) : (
        <LeaveCalendar />
      )}
    </div>
  );
}
