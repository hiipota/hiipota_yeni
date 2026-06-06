"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Users, Building2, ChevronRight, RefreshCw, Search, ClipboardList, LayoutGrid, Table2, Settings, Download } from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";

interface TenantSummary {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  employeeCount: number;
  activeCount: number;
  passiveCount: number;
}

function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const initials = name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  const colors = [
    "from-blue-500 to-indigo-600", "from-purple-500 to-pink-600",
    "from-emerald-500 to-teal-600", "from-amber-500 to-orange-600",
    "from-rose-500 to-red-600", "from-cyan-500 to-blue-600",
  ];
  const color = colors[name.charCodeAt(0) % colors.length];
  const sizes = { sm: "w-10 h-10 text-xs", md: "w-14 h-14 text-sm", lg: "w-16 h-16 text-base" };
  return (
    <div className={`${sizes[size]} rounded-2xl bg-gradient-to-br ${color} flex items-center justify-center text-white font-bold shrink-0 shadow-md`}>
      {initials}
    </div>
  );
}

export default function SuperAdminEmployeesPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [tenants, setTenants] = useState<TenantSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"grid" | "table">("grid");

  const fetchTenants = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/tenants").catch(() => null);
    if (res?.ok) {
      const d = await res.json();
      setTenants(d.tenants ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchTenants(); }, [fetchTenants]);

  const filtered = tenants.filter((t) =>
    t.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <Users className="w-7 h-7 text-blue-600" />
            Personel Yönetimi — Tüm Şirketler
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Bir şirkete tıklayarak personel listesine gidin.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/panel/admin/reports/company-admins" className="flex items-center gap-2 px-4 py-2.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl font-medium text-sm transition-colors border border-blue-100">
            <Users className="w-4 h-4" />
            Şirket Admin Raporu
          </Link>
          <Link href="/panel/settings/special-fields" className="flex items-center gap-2 px-4 py-2.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl font-medium text-sm transition-colors border border-indigo-100">
            <ClipboardList className="w-4 h-4" />
            Özel Alanlar Raporu
          </Link>
          <a href="/api/employees/export-template" className="flex items-center gap-2 px-4 py-2.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl font-medium text-sm transition-colors border border-emerald-100">
            <Download className="w-4 h-4" />
            Şablon İndir
          </a>
          <button onClick={fetchTenants} className="p-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors text-slate-500">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Arama ve Görünüm Seçici */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Şirket ara..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white shadow-sm transition-all"
          />
        </div>

        <div className="flex rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <button 
            onClick={() => setView("grid")}
            className={clsx(
              "px-4 py-2.5 flex items-center gap-2 text-xs font-bold transition-all",
              view === "grid" ? "bg-blue-600 text-white" : "bg-white text-slate-500 hover:bg-gray-50"
            )}
          >
            <LayoutGrid className="w-4 h-4" />
            Kart
          </button>
          <button 
            onClick={() => setView("table")}
            className={clsx(
              "px-4 py-2.5 flex items-center gap-2 text-xs font-bold transition-all",
              view === "table" ? "bg-blue-600 text-white" : "bg-white text-slate-500 hover:bg-gray-50"
            )}
          >
            <Table2 className="w-4 h-4" />
            Tablo
          </button>
        </div>
      </div>

      {/* Şirketler Listesi */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-100 p-6 animate-pulse">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 rounded-2xl bg-gray-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                  <div className="h-3 bg-gray-100 rounded w-1/2" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="h-12 bg-gray-50 rounded-xl" />
                <div className="h-12 bg-gray-50 rounded-xl" />
                <div className="h-12 bg-gray-50 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((tenant) => (
            <div
              key={tenant.id}
              onClick={() => router.push(`/panel/employees?tenantId=${tenant.id}`)}
              className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg hover:border-blue-200 transition-all duration-200 p-6 cursor-pointer"
            >
              <div className="flex items-start gap-4 mb-5">
                {tenant.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={tenant.logoUrl}
                    alt={tenant.name}
                    className="w-14 h-14 rounded-2xl object-contain bg-gray-50 border border-gray-100 p-1"
                  />
                ) : (
                  <Avatar name={tenant.name} size="md" />
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-slate-800 text-base group-hover:text-blue-700 transition-colors leading-tight truncate uppercase italic tracking-tight">
                    {tenant.name}
                  </h3>
                  <p className="text-slate-400 text-[10px] mt-1 font-black uppercase tracking-widest">{tenant.slug}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-4">
                <div 
                  onClick={(e) => { e.stopPropagation(); router.push(`/panel/employees?tenantId=${tenant.id}&status=ALL`); }}
                  className="bg-blue-50/50 rounded-xl p-2.5 text-center border border-blue-100/50 hover:bg-blue-100 hover:scale-105 transition-all cursor-pointer shadow-sm group/stat"
                >
                  <p className="text-xl font-black text-blue-700">{tenant.employeeCount}</p>
                  <p className="text-[8px] text-blue-500 font-black uppercase tracking-wider italic">Toplam</p>
                </div>
                <div 
                  onClick={(e) => { e.stopPropagation(); router.push(`/panel/employees?tenantId=${tenant.id}&status=ACTIVE`); }}
                  className="bg-emerald-50/50 rounded-xl p-2.5 text-center border border-emerald-100/50 hover:bg-emerald-100 hover:scale-105 transition-all cursor-pointer shadow-sm group/stat"
                >
                  <p className="text-xl font-black text-emerald-700">{tenant.activeCount}</p>
                  <p className="text-[8px] text-emerald-500 font-black uppercase tracking-wider italic">Aktif</p>
                </div>
                <div 
                  onClick={(e) => { e.stopPropagation(); router.push(`/panel/employees?tenantId=${tenant.id}&status=PASSIVE`); }}
                  className="bg-rose-50/50 rounded-xl p-2.5 text-center border border-rose-100/50 hover:bg-rose-100 hover:scale-105 transition-all cursor-pointer shadow-sm group/stat"
                >
                  <p className="text-xl font-black text-rose-700">{tenant.passiveCount}</p>
                  <p className="text-[8px] text-rose-500 font-black uppercase tracking-wider italic">Pasif</p>
                </div>
              </div>

              <div className="flex items-center justify-between mt-2 pt-3 border-t border-slate-50">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase italic">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Personel Listesi</span>
                  </div>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      router.push(`/panel/settings/company?tenantId=${tenant.id}`);
                    }} 
                    className="p-1.5 text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                    title="Şirket Ayarları"
                  >
                    <Settings className="w-3.5 h-3.5" />
                  </button>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Şirket</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest italic text-center">Toplam</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest italic text-center">Aktif</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest italic text-center">Pasif</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest italic text-center">Verimlilik Oranı</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest italic text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((tenant) => {
                  const percent = tenant.employeeCount > 0 ? Math.round((tenant.activeCount / tenant.employeeCount) * 100) : 0;
                  return (
                    <tr key={tenant.id} className="hover:bg-blue-50/30 transition-all group">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 overflow-hidden flex items-center justify-center shrink-0">
                            {tenant.logoUrl ? (
                              <img src={tenant.logoUrl} alt="" className="w-full h-full object-contain p-1" />
                            ) : (
                              <div className="w-full h-full bg-indigo-600 flex items-center justify-center text-white text-[10px] font-black italic">{tenant.name.charAt(0)}</div>
                            )}
                          </div>
                          <div>
                            <p className="font-black text-slate-900 italic uppercase leading-none text-xs">{tenant.name}</p>
                            <p className="text-[9px] text-slate-400 font-bold mt-1 lowercase">@{tenant.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span 
                          onClick={() => router.push(`/panel/employees?tenantId=${tenant.id}&status=ALL`)}
                          className="font-black text-blue-600 italic text-sm cursor-pointer hover:underline"
                        >
                          {tenant.employeeCount}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span 
                          onClick={() => router.push(`/panel/employees?tenantId=${tenant.id}&status=ACTIVE`)}
                          className="font-black text-emerald-600 italic text-sm cursor-pointer hover:underline"
                        >
                          {tenant.activeCount}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span 
                          onClick={() => router.push(`/panel/employees?tenantId=${tenant.id}&status=PASSIVE`)}
                          className="font-black text-rose-600 italic text-sm cursor-pointer hover:underline"
                        >
                          {tenant.passiveCount}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="max-w-[100px] mx-auto space-y-1">
                          <div className="flex justify-between text-[9px] font-black italic">
                            <span className="text-slate-400 uppercase">UYUM</span>
                            <span className="text-blue-600">%{percent}</span>
                          </div>
                          <div className="w-full bg-slate-100 h-1 rounded-full overflow-hidden">
                            <div className="bg-blue-600 h-full transition-all duration-1000" style={{ width: `${percent}%` }} />
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link 
                            href={`/panel/settings/company?tenantId=${tenant.id}`}
                            className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-black text-slate-500 uppercase italic hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition-all shadow-sm"
                          >
                            <Settings className="w-3 h-3" />
                            AYARLAR
                          </Link>
                          <Link 
                            href={`/panel/employees?tenantId=${tenant.id}&status=ALL`}
                            className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-[10px] font-black text-slate-600 uppercase italic hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all shadow-sm"
                          >
                            LİSTEYE GİT
                            <ChevronRight className="w-3 h-3" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {filtered.length === 0 && !loading && (
        <div className="text-center py-20 bg-white rounded-[2.5rem] border border-dashed border-slate-200">
          <Building2 className="w-12 h-12 mx-auto mb-4 text-slate-200" />
          <p className="font-black text-slate-400 italic uppercase tracking-widest text-xs">Şirket bulunamadı</p>
        </div>
      )}
    </div>
  );
}
