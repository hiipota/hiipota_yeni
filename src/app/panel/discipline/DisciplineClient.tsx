"use client";

import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, Scale, Award, Settings, 
  BarChart3, FileText, AlertTriangle, ShieldAlert
} from 'lucide-react';
import { clsx } from 'clsx';
import DisciplineDashboard from './components/DisciplineDashboard';
import DisciplineList from './components/DisciplineList';
import RewardList from './components/RewardList';
import DisciplineSettings from './components/DisciplineSettings';
import WhistleblowingList from './components/WhistleblowingList';
import ReportsTab from './components/ReportsTab';
import TenantSelector from '@/components/TenantSelector';

type TabType = 'dashboard' | 'discipline' | 'rewards' | 'whistleblowing' | 'reports' | 'settings';

interface DisciplineClientProps {
  userRole: string;
  tenantId?: string | null;
  isEmployee: boolean;
  isSuperAdmin: boolean;
}

export default function DisciplineClient({ userRole, tenantId, isEmployee, isSuperAdmin }: DisciplineClientProps) {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [activeFilter, setActiveFilter] = useState<any>(null);
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(tenantId || (isSuperAdmin ? '' : null));
  const [tenants, setTenants] = useState<{id: string, name: string}[]>([]);

  useEffect(() => {
    if (isSuperAdmin) {
      fetch('/api/admin/tenants')
        .then(res => res.json())
        .then(data => {
          if (data.tenants) setTenants(data.tenants);
        })
        .catch(console.error);
    }
  }, [isSuperAdmin]);

  const tabs = [
    { id: 'dashboard', label: 'Özet', icon: LayoutDashboard, show: true },
    { id: 'discipline', label: 'Disiplin', icon: Scale, show: true },
    { id: 'rewards', label: 'Ödüller', icon: Award, show: true },
    { id: 'whistleblowing', label: 'Etik/İhbar', icon: ShieldAlert, show: !isEmployee },
    { id: 'reports', label: 'Raporlar', icon: BarChart3, show: !isEmployee },
    { id: 'settings', label: 'Ayarlar', icon: Settings, show: isSuperAdmin || userRole === 'COMPANY_ADMIN' }
  ].filter(t => t.show);

  const handleNavigate = (tab: string, filter?: any) => {
    setActiveFilter(filter || null);
    setActiveTab(tab as TabType);
  };

  return (
    <div className="flex flex-col w-full h-full p-4 md:p-8 overflow-y-auto">
      {/* Header & Tabs */}
      <div className="flex flex-col gap-6 mb-8">
        <div>
          <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-slate-500 to-purple-400 tracking-tight flex items-center gap-3">
            <Scale className="w-8 h-8 text-slate-500" />
            Ödül & Disiplin Yönetimi
          </h1>
          <p className="text-slate-400 mt-2 text-sm max-w-2xl">
            Personel ödül, uyarı, disiplin ve savunma süreçlerini KVKK'ya uygun şekilde uçtan uca yönetin.
          </p>
        </div>

        {/* Super Admin Tenant Selector */}
        {isSuperAdmin && (
          <div className="bg-white/80 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200 dark:border-white/5 shadow-sm dark:shadow-2xl backdrop-blur-xl mb-2 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            <label className="text-sm font-bold text-slate-700 dark:text-slate-300 shrink-0">İşlem Yapılacak Şirket:</label>
            <TenantSelector
              variant="dark"
              tenants={tenants}
              selectedTenantId={selectedTenantId}
              onSelect={(id) => setSelectedTenantId(id || "")}
              allLabel="Tüm Şirketler (Global Raporlama)"
              className="w-full sm:w-auto"
              fullWidth
            />
          </div>
        )}

        {/* Custom Premium Tabs */}
        {(!isSuperAdmin || selectedTenantId || selectedTenantId === '') && (
          <div className="flex items-center gap-2 bg-slate-800/50 p-1.5 rounded-2xl w-fit border border-white/5 shadow-2xl backdrop-blur-xl">
            {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleNavigate(tab.id)}
                className={clsx(
                  "flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all duration-300 relative overflow-hidden",
                  isActive 
                    ? "text-white shadow-lg" 
                    : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                )}
              >
                {isActive && (
                  <div className="absolute inset-0 bg-gradient-to-r from-slate-100 to-purple-500 opacity-20" />
                )}
                {isActive && (
                  <div className="absolute inset-0 bg-slate-100 opacity-10 blur-md" />
                )}
                <tab.icon className={clsx("w-4 h-4 z-10 relative", isActive ? "text-slate-500" : "")} />
                <span className="z-10 relative tracking-wide">{tab.label}</span>
                {isActive && (
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1/2 h-0.5 bg-slate-500 rounded-t-full shadow-[0_0_10px_rgba(99,102,241,0.8)]" />
                )}
              </button>
            );
            })}
          </div>
        )}
      </div>

      {/* Content Area */}
      <div className="flex-1 w-full bg-white/80 dark:bg-slate-900/40 rounded-3xl border border-slate-200 dark:border-white/5 shadow-sm dark:shadow-2xl overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-slate-100 via-purple-500 to-red-500 opacity-20" />
        
        <div className="p-6 h-full overflow-y-auto custom-scrollbar">
          {(!isSuperAdmin || selectedTenantId || selectedTenantId === '') ? (
            <>
              {activeTab === 'dashboard' && <DisciplineDashboard isEmployee={isEmployee} tenantId={selectedTenantId} isSuperAdmin={isSuperAdmin} onNavigate={handleNavigate} />}
              {activeTab === 'discipline' && <DisciplineList 
            isEmployee={isEmployee} 
            tenantId={selectedTenantId} 
            isSuperAdmin={isSuperAdmin} 
            initialFilter={activeFilter}
            userRole={userRole}
          />}
              {activeTab === 'rewards' && <RewardList isEmployee={isEmployee} tenantId={selectedTenantId} isSuperAdmin={isSuperAdmin} />}
              {activeTab === 'whistleblowing' && <WhistleblowingList tenantId={selectedTenantId} isSuperAdmin={isSuperAdmin} initialFilter={activeFilter} />}
              {activeTab === 'reports' && <ReportsTab tenantId={selectedTenantId} isSuperAdmin={isSuperAdmin} onNavigate={handleNavigate} />}
              {activeTab === 'settings' && <DisciplineSettings tenantId={selectedTenantId} tenants={tenants} />}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-4">
               <AlertTriangle className="w-16 h-16 opacity-30 text-orange-500" />
               <p className="text-lg">Lütfen işlemi sürdürmek için yukarıdan bir şirket seçin.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
