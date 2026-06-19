"use client";

import React, { useState, useEffect } from "react";
import { CalendarDays, Settings2, FileText } from "lucide-react";
import TenantSelector from "@/components/TenantSelector";
import LeaveTypesPanel from "./LeaveTypesPanel";
import GeneralRulesPanel from "./GeneralRulesPanel";
import HolidaysPanel from "./HolidaysPanel";
import { useSession } from "next-auth/react";

export default function LeaveSettingsHub() {
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState("types");
  const [tenants, setTenants] = useState<{id: string, name: string}[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState<string>("");
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";

  useEffect(() => {
    if (isSuperAdmin) {
      fetch("/api/admin/tenants")
        .then(res => res.json())
        .then(data => {
          const list = data.tenants || (Array.isArray(data) ? data : []);
          setTenants(list);
          if (list.length > 0) setSelectedTenantId(list[0].id);
        });
    }
  }, [isSuperAdmin]);

  const tenantParam = isSuperAdmin && selectedTenantId ? `?tenantId=${selectedTenantId}` : "";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-800 dark:text-white">İzin Ayarları</h2>
          <p className="text-sm text-slate-500 mt-1">Şirketinizin izin kurallarını ve türlerini yönetin.</p>
        </div>
        
        {isSuperAdmin && (
          <TenantSelector
            variant="light"
            tenants={tenants}
            selectedTenantId={selectedTenantId || null}
            onSelect={(id) => setSelectedTenantId(id || "")}
            showAllOption={false}
            placeholder="Şirket seçin..."
          />
        )}
      </div>

      <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/50 p-1 rounded-xl w-fit">
        <button 
          onClick={() => setActiveTab("types")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            activeTab === "types" 
              ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm" 
              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          <FileText className="w-4 h-4" />
          İzin Türleri
        </button>
        <button 
          onClick={() => setActiveTab("rules")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            activeTab === "rules" 
              ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm" 
              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          <Settings2 className="w-4 h-4" />
          Genel Kurallar
        </button>
        <button 
          onClick={() => setActiveTab("holidays")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            activeTab === "holidays" 
              ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm" 
              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          <CalendarDays className="w-4 h-4" />
          Resmi Tatiller
        </button>
      </div>

      <div className="mt-6">
        {activeTab === "types" && <LeaveTypesPanel tenantParam={tenantParam} />}
        {activeTab === "rules" && <GeneralRulesPanel tenantParam={tenantParam} />}
        {activeTab === "holidays" && <HolidaysPanel tenantParam={tenantParam} />}
      </div>
    </div>
  );
}
