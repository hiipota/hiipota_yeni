"use client";

import { useState, useEffect } from "react";
import { Search, TrendingUp } from "lucide-react";
import { clsx } from "clsx";
import DynamicTable from "@/components/DynamicTable";
import LeaveSimulator from "./LeaveSimulator";

interface Props {
  isManager: boolean;
}

export default function PersonnelBalancesView({ isManager }: Props) {
  const [searchTerm, setSearchTerm] = useState("");
  const [simulatorData, setSimulatorData] = useState<any>(null);
  const [rules, setRules] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/leave/entitlement-rules")
      .then(res => res.json())
      .then(d => setRules(d.rules || []));
  }, []);

  return (
    <div className="space-y-6">
       <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tighter italic">
            {isManager ? "Personel İzin Bakiyeleri" : "İzin Bakiyeleri"}
          </h3>
          <div className="flex gap-4">
             <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Personel ara..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-12 pr-6 py-3 bg-slate-50 dark:bg-white/5 rounded-2xl text-sm font-bold italic w-64 outline-none" 
                />
             </div>
          </div>
       </div>

       <DynamicTable 
         apiEndpoint="/api/leave/balances"
         tableName="leave_balances"
         extraParams={{ search: searchTerm }}
         columns={[
            { key: "employee.fullName", label: "PERSONEL", width: "200px", render: (_: any, row: any) => (
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-500 flex items-center justify-center text-[10px] font-black italic border border-indigo-100">
                  {row.employee?.firstName?.[0]}
                </div>
                <div className="flex flex-col">
                  <span className="font-black text-xs uppercase italic text-slate-900 dark:text-white">
                    {row.employee?.firstName} {row.employee?.lastName}
                  </span>
                  <span className="text-[8px] font-bold text-slate-400 uppercase italic">
                    Giriş: {new Date(row.employee?.hireDate).toLocaleDateString("tr-TR")}
                  </span>
                </div>
              </div>
            )},
            { key: "totalEntitled", label: "YILLIK HAK", width: "100px", render: (val: any) => <span className="font-bold text-xs italic">{val} GÜN</span> },
            { key: "remainingBalance", label: "KALAN BAKİYE", width: "120px", render: (val: any) => <span className="font-black text-xs italic text-indigo-600">{val} GÜN</span> },
            { key: "actions", label: "PROJEKSİYON", width: "150px", render: (_: any, row: any) => (
              <button 
                onClick={() => {
                  if (!row.employee) return;
                  setSimulatorData({
                    firstName: row.employee.firstName,
                    lastName: row.employee.lastName,
                    hireDate: row.employee.hireDate,
                    currentBalance: row.remainingBalance
                  });
                }}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 rounded-xl text-[9px] font-black uppercase italic hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
              >
                <TrendingUp className="w-3 h-3" />
                SİMÜLASYON
              </button>
            )}
         ]}
       />

       {simulatorData && (
         <LeaveSimulator 
           employee={simulatorData}
           rules={rules.map(r => ({ minYears: r.minYearsService, maxYears: r.maxYearsService, days: r.daysEntitled }))}
           onClose={() => setSimulatorData(null)}
         />
       )}
    </div>
  );
}
