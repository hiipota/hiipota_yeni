"use client";

import { useEffect, useState } from "react";
import { Building2, Users, Calendar, ShieldCheck, ShieldAlert, Search, RefreshCcw, LayoutGrid, Table as TableIcon } from "lucide-react";
import { clsx } from "clsx";
import Image from "next/image";
import { toast } from "react-hot-toast";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";

interface Tenant {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  isActive: boolean;
  licenseEnd: string | null;
  maxEmployees: number;
  employeeCount: number;
  activeCount: number;
}

export default function TenantsAdminPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");

  const fetchTenants = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/tenants");
      if (res.ok) {
        const data = await res.json();
        if (data.tenants) {
          setTenants(data.tenants);
        }
      } else {
        toast.error("Şirketler yüklenirken bir hata oluştu");
      }
    } catch (error) {
      toast.error("Şirketler yüklenirken bir hata oluştu");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTenants();
  }, []);

  const toggleStatus = async (id: string, currentStatus: boolean) => {
    try {
      const res = await fetch("/api/admin/tenants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isActive: !currentStatus }),
      });

      if (res.ok) {
        setTenants(prev => prev.map(t => t.id === id ? { ...t, isActive: !currentStatus } : t));
        toast.success(`Şirket ${!currentStatus ? "aktif" : "pasif"} duruma getirildi`);
      } else {
        toast.error("Durum güncellenemedi");
      }
    } catch (error) {
      toast.error("Bir hata oluştu");
    }
  };

  const filteredTenants = tenants.filter(t => 
    t.name.toLowerCase().includes(search.toLowerCase()) || 
    t.slug.toLowerCase().includes(search.toLowerCase())
  );

  const getLicenseStatus = (date: string | null) => {
    if (!date) return { label: "Süresiz", color: "text-slate-400 bg-slate-100" };
    const end = new Date(date);
    const now = new Date();
    const diffDays = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return { label: "Süresi Doldu", color: "text-rose-600 bg-rose-100" };
    if (diffDays < 30) return { label: `${diffDays} Gün Kaldı`, color: "text-amber-600 bg-amber-100" };
    return { label: "Aktif", color: "text-emerald-600 bg-emerald-100" };
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-700">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="ŞİRKET YÖNETİMİ (TENANTS)"
          subtitle="Sistemdeki tüm şirketlerin lisans durumunu, personel kapasitesini ve aktiflik durumunu merkezi olarak yönetin."
          icon={<Building2 className="w-6 h-6 text-indigo-500" />}
          rightContent={
            <div className="flex items-center gap-3">
              <div className="relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                <input 
                  type="text" 
                  placeholder="Şirket Ara..." 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-xl w-full md:w-48 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-bold italic text-[10px] uppercase text-white placeholder:text-white/30 backdrop-blur-md shadow-sm"
                />
              </div>
              <button 
                onClick={fetchTenants}
                className="p-2 bg-white/5 border border-white/10 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition-all shadow-sm group backdrop-blur-md"
                title="Yenile"
              >
                <RefreshCcw className={clsx("w-4 h-4", loading && "animate-spin text-indigo-400")} />
              </button>
              <div className="bg-white/5 border border-white/10 rounded-xl p-0.5 flex shadow-sm backdrop-blur-md">
                <button 
                  onClick={() => setViewMode("table")}
                  className={clsx("p-1.5 rounded-lg transition-all", viewMode === "table" ? "bg-white text-indigo-900 shadow-lg" : "text-white/40 hover:text-white/60")}
                >
                  <TableIcon className="w-3.5 h-3.5" />
                </button>
                <button 
                  onClick={() => setViewMode("grid")}
                  className={clsx("p-1.5 rounded-lg transition-all", viewMode === "grid" ? "bg-white text-indigo-900 shadow-lg" : "text-white/40 hover:text-white/60")}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          }
        />
      </div>

      <div id="module-stats" className="-mt-4">
        <DashboardStats 
          isSuperAdmin={true}
          stats={[
            {
              id: 'total_tenants_admin',
              title: 'Toplam Şirket',
              value: tenants.length,
              subtitle: 'Sistem Geneli',
              icon: <Building2 className="w-5 h-5" />,
              colorClass: 'bg-indigo-600',
              detailType: 'table'
            },
            {
              id: 'active_tenants_admin',
              title: 'Aktif Şirketler',
              value: tenants.filter(t => t.isActive).length,
              subtitle: 'Operasyonel',
              icon: <ShieldCheck className="w-5 h-5" />,
              colorClass: 'bg-emerald-600',
              detailType: 'table'
            },
            {
              id: 'total_global_personnel',
              title: 'Toplam Personel',
              value: tenants.reduce((sum, t) => sum + t.employeeCount, 0),
              subtitle: 'Aktif Veri Seti',
              icon: <Users className="w-5 h-5" />,
              colorClass: 'bg-blue-600',
              detailType: 'table'
            },
            {
              id: 'system_capacity_admin',
              title: 'Sistem Kapasitesi',
              value: `${Math.round((tenants.reduce((sum, t) => sum + t.activeCount, 0) / (tenants.reduce((sum, t) => sum + t.maxEmployees, 0) || 1)) * 100)}%`,
              subtitle: 'Kullanım Oranı',
              icon: <RefreshCcw className="w-5 h-5" />,
              colorClass: 'bg-slate-600',
              detailType: 'performance',
              perfValue: Math.round((tenants.reduce((sum, t) => sum + t.activeCount, 0) / (tenants.reduce((sum, t) => sum + t.maxEmployees, 0) || 1)) * 100)
            }
          ]}
        />
      </div>

      {/* Main Content */}
      {viewMode === "table" ? (
        <div className="bg-white rounded-[3rem] border border-slate-100 shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Şirket</th>
                  <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Kapasite</th>
                  <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Lisans Durumu</th>
                  <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest italic text-center">Durum</th>
                  <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest italic text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTenants.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-8 py-20 text-center">
                      <div className="flex flex-col items-center gap-4 opacity-40">
                         <Search className="w-12 h-12 text-slate-300" />
                         <p className="font-black text-slate-400 italic uppercase">Sonuç Bulunamadı</p>
                      </div>
                    </td>
                  </tr>
                ) : filteredTenants.map((tenant) => {
                  const lic = getLicenseStatus(tenant.licenseEnd);
                  const usagePercent = Math.round((tenant.activeCount / tenant.maxEmployees) * 100);
                  
                  return (
                    <tr key={tenant.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200 flex items-center justify-center group-hover:scale-105 transition-transform">
                            {tenant.logoUrl ? (
                              <Image src={tenant.logoUrl} alt={tenant.name} width={48} height={48} className="w-full h-full object-contain" />
                            ) : (
                              <span className="text-xl font-black text-slate-400 italic">{tenant.name.charAt(0)}</span>
                            )}
                          </div>
                          <div>
                            <p className="font-black text-slate-900 italic uppercase leading-none">{tenant.name}</p>
                            <p className="text-xs text-slate-400 font-bold mt-1.5 lowercase">@{tenant.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="space-y-2 max-w-[120px]">
                           <div className="flex justify-between text-[10px] font-black italic">
                              <span className="text-slate-500 uppercase">DOLULUK</span>
                              <span className={clsx(usagePercent > 90 ? "text-rose-500" : "text-indigo-600")}>%{usagePercent}</span>
                           </div>
                           <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                              <div 
                                className={clsx("h-full transition-all duration-1000", usagePercent > 90 ? "bg-rose-500" : "bg-indigo-600")} 
                                style={{ width: `${Math.min(usagePercent, 100)}%` }} 
                              />
                           </div>
                           <p className="text-[9px] font-bold text-slate-400 uppercase italic">{tenant.activeCount} / {tenant.maxEmployees} Kişi</p>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className={clsx("inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase italic", lic.color)}>
                          <Calendar className="w-3 h-3" />
                          {lic.label}
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex justify-center">
                          <button 
                            onClick={() => toggleStatus(tenant.id, tenant.isActive)}
                            className={clsx(
                              "relative inline-flex h-7 w-12 items-center rounded-full transition-all focus:outline-none ring-offset-2 focus:ring-2 focus:ring-indigo-500",
                              tenant.isActive ? "bg-indigo-600" : "bg-slate-300"
                            )}
                          >
                            <span className={clsx(
                              "inline-block h-5 w-5 transform rounded-full bg-white transition-all shadow-sm",
                              tenant.isActive ? "translate-x-6" : "translate-x-1"
                            )} />
                          </button>
                        </div>
                      </td>
                      <td className="px-8 py-6 text-right">
                         <div className="flex items-center justify-end gap-2">
                            <span className={clsx(
                              "text-[9px] font-black uppercase italic px-2 py-0.5 rounded-lg border",
                              tenant.isActive ? "text-indigo-500 border-indigo-200 bg-indigo-50" : "text-slate-400 border-slate-200 bg-slate-50"
                            )}>
                              {tenant.isActive ? "AKTİF" : "PASİF"}
                            </span>
                         </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
           {filteredTenants.map((tenant) => {
              const lic = getLicenseStatus(tenant.licenseEnd);
              const usagePercent = Math.round((tenant.activeCount / tenant.maxEmployees) * 100);
              
              return (
                <div key={tenant.id} className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-sm hover:shadow-xl transition-all group relative overflow-hidden">
                   {/* Status Badge Overlays */}
                   <div className={clsx(
                     "absolute top-0 right-0 px-6 py-2 rounded-bl-[1.5rem] text-[9px] font-black italic uppercase text-white shadow-lg",
                     tenant.isActive ? "bg-indigo-600" : "bg-slate-400"
                   )}>
                      {tenant.isActive ? "AKTİF" : "PASİF"}
                   </div>

                   <div className="flex items-center gap-5 mb-8">
                      <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center p-2 group-hover:scale-110 transition-transform shadow-sm">
                         {tenant.logoUrl ? (
                           <Image src={tenant.logoUrl} alt="" width={64} height={64} className="w-full h-full object-contain" />
                         ) : (
                           <span className="text-2xl font-black text-slate-300 italic">{tenant.name.charAt(0)}</span>
                         )}
                      </div>
                      <div>
                         <h3 className="text-lg font-black text-slate-900 italic uppercase leading-none">{tenant.name}</h3>
                         <p className="text-xs font-bold text-slate-400 mt-2 lowercase">@{tenant.slug}</p>
                      </div>
                   </div>

                   <div className="space-y-6">
                      <div className="bg-slate-50 rounded-2xl p-4">
                         <div className="flex justify-between items-end mb-2">
                            <span className="text-[10px] font-black text-slate-400 uppercase italic">Kapasite Kullanımı</span>
                            <span className="text-sm font-black text-slate-900 italic">%{usagePercent}</span>
                         </div>
                         <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden mb-2">
                            <div className={clsx("h-full", usagePercent > 90 ? "bg-rose-500" : "bg-indigo-600")} style={{ width: `${Math.min(usagePercent, 100)}%` }} />
                         </div>
                         <p className="text-[10px] font-bold text-slate-500 text-center uppercase italic">{tenant.activeCount} / {tenant.maxEmployees} Personel</p>
                      </div>

                      <div className="flex items-center justify-between gap-4">
                         <div className="flex flex-col">
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest italic mb-1">Lisans</span>
                            <span className={clsx("text-[11px] font-bold italic px-3 py-1 rounded-lg w-fit", lic.color)}>{lic.label}</span>
                         </div>
                         <button 
                            onClick={() => toggleStatus(tenant.id, tenant.isActive)}
                            className={clsx(
                              "relative inline-flex h-8 w-14 items-center rounded-full transition-all shadow-md",
                              tenant.isActive ? "bg-indigo-600" : "bg-slate-300"
                            )}
                          >
                            <span className={clsx(
                              "inline-block h-6 w-6 transform rounded-full bg-white transition-all shadow-lg",
                              tenant.isActive ? "translate-x-7" : "translate-x-1"
                            )} />
                         </button>
                      </div>
                   </div>
                </div>
              );
           })}
        </div>
      )}
    </div>
  );
}
