"use client";

import { useState, useEffect } from "react";
import { Search, TrendingUp, Users, CalendarDays } from "lucide-react";
import { clsx } from "clsx";
import DynamicTable from "@/components/DynamicTable";
import LeaveSimulator from "./LeaveSimulator";

interface Props {
  tenantId?: string;
  isManager: boolean;
}

export default function PersonnelBalancesView({ tenantId, isManager }: Props) {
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
      <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
        <div className="absolute -right-6 -top-6 text-indigo-50 dark:text-indigo-900/20">
          <Users className="w-32 h-32" />
        </div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <CalendarDays className="w-5 h-5" />
            </div>
            <h3 className="text-xl font-black text-slate-800 dark:text-white uppercase tracking-tighter italic">
              {isManager ? "Personel İzin Bakiyeleri" : "İzin Bakiyelerim"}
            </h3>
          </div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 ml-13 pl-13">
            {isManager ? "Tüm personelin yıllık izin haklarını ve kalan bakiyelerini görüntüleyin." : "Güncel izin bakiyelerinizi ve projeksiyonlarınızı inceleyin."}
          </p>
        </div>
        
        <div className="relative z-10 w-full md:w-auto mt-4 md:mt-0">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Personel ara..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full md:w-72 pl-12 pr-6 py-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm font-bold italic outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all" 
            />
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[2rem] overflow-hidden shadow-sm">
        <DynamicTable 
          apiEndpoint="/api/leave/balances"
          tableName="leave_balances"
          extraParams={{ search: searchTerm }}
          columns={[
              { 
                key: "employee.fullName", 
                label: "PERSONEL", 
                width: "250px", 
                render: (_: any, row: any) => (
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/50 dark:to-purple-900/50 flex items-center justify-center text-indigo-700 dark:text-indigo-300 font-black text-[11px] uppercase italic shadow-inner">
                      {row.employee?.firstName?.[0]}{row.employee?.lastName?.[0]}
                    </div>
                    <div className="flex flex-col">
                      <span className="font-black text-xs uppercase italic text-slate-900 dark:text-white leading-tight mb-1">
                        {row.employee?.firstName} {row.employee?.lastName}
                      </span>
                      <span className="text-[9px] font-bold text-slate-400 uppercase italic tracking-wider">
                        Giriş: {row.employee?.hireDate ? new Date(row.employee.hireDate).toLocaleDateString("tr-TR") : "Belirtilmemiş"}
                      </span>
                    </div>
                  </div>
                )
              },
              { 
                key: "totalEntitled", 
                label: "YILLIK HAK", 
                width: "120px", 
                render: (val: any) => <span className="font-bold text-xs italic text-slate-600 dark:text-slate-300">{val || 0} GÜN</span> 
              },
              { 
                key: "remainingBalance", 
                label: "KALAN BAKİYE", 
                width: "140px", 
                render: (val: any) => (
                  <span className="font-black text-xs italic text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-3 py-1.5 rounded-lg border border-indigo-100 dark:border-indigo-500/20">
                    {val || 0} GÜN
                  </span>
                )
              },
              { 
                key: "actions", 
                label: "PROJEKSİYON", 
                width: "150px", 
                render: (_: any, row: any) => (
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
                    className="flex items-center gap-2 px-4 py-2.5 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl text-[10px] font-black uppercase italic hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition-all shadow-sm group"
                  >
                    <TrendingUp className="w-4 h-4 text-indigo-500 group-hover:text-white transition-colors" />
                    SİMÜLASYON
                  </button>
                )
              }
          ]}
        />
      </div>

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
