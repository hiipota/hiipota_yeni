"use client";

import { useSearchParams } from "next/navigation";
import { useState, useEffect, useRef, useMemo } from "react";
import { useSession } from "next-auth/react";
import { 
  ShieldCheck, 
  Loader2, 
  Save, 
  AlertCircle, 
  CheckCircle2, 
  X, 
  Search, 
  ChevronDown,
  UserPlus,
  Users,
  Check,
  ShieldAlert,
  RefreshCw
} from "lucide-react";
import TenantSelector from "@/components/TenantSelector";
import { clsx } from "clsx";

const MODULES = [
  { key: "employees", label: "Personel Yönetimi", icon: "👥", color: "blue" },
  { key: "surveys", label: "Çalışan Memnuniyeti Anketi", icon: "📊", color: "indigo" },
  { key: "assets", label: "Zimmet Yönetimi", icon: "📦", color: "amber" },
  { key: "leave", label: "İzin Yönetimi", icon: "🌴", color: "blue" },
  { key: "expense", label: "Masraf Yönetimi", icon: "💵", color: "amber" },
  { key: "announcements", label: "Duyuru Yönetimi", icon: "📢", color: "purple" },
  { key: "movements", label: "Personel Hareketleri", icon: "🔄", color: "rose" },
  { key: "projects", label: "Görev & Proje", icon: "📋", color: "sky" },
  { key: "fleet", label: "Filo Yönetimi", icon: "🚗", color: "slate" },
  { key: "visitors", label: "Ziyaretçi Takibi", icon: "👥", color: "emerald" },
  { key: "tickets", label: "Talep Sistemi", icon: "🎫", color: "orange" },
  { key: "bank", label: "Banka & Finans", icon: "💳", color: "emerald" },
  { key: "performance", label: "Performans", icon: "📈", color: "sky" },
  { key: "overtime", label: "Fazla Mesai", icon: "⏱️", color: "indigo" },
  { key: "marketplace", label: "Pazar Yeri Sepeti", icon: "🛒", color: "orange" },
  { key: "onboarding_settings", label: "Evrak Şablonları", icon: "📄", color: "blue" },
  { key: "onboarding_tracking", label: "Evrak Takibi", icon: "📁", color: "emerald" },
  { key: "performance360", label: "360 Derece Değerlendirme", icon: "🎯", color: "purple" },
  { key: "crm", label: "Müşteri İlişkileri Yönetimi CRM", icon: "🤝", color: "indigo" },
  { key: "meetings", label: "Toplantı Yönetimi", icon: "📅", color: "sky" },
  { key: "exams", label: "Sınav Modülü", icon: "📝", color: "rose" },
  { key: "training_needs", label: "Eğitim İhtiyaç Analizi", icon: "🧠", color: "purple" },
  { key: "procedures", label: "Prosedür Modülü", icon: "📄", color: "indigo" },
  { key: "compliance", label: "Hukuki Uyum", icon: "🛡️", color: "slate" },
  { key: "approvals", label: "Onay Bekleyenler", icon: "⏱️", color: "amber" }
];

interface Employee { id: string; firstName: string; lastName: string; email?: string; photoUrl?: string; }

export default function ModuleManagersPage() {
  const { data: session, status: authStatus } = useSession();
  const searchParams = useSearchParams();
  
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [managers, setManagers] = useState<Record<string, string[]>>({});
  const [activeModules, setActiveModules] = useState<string[]>([]);
  const [menuOrder, setMenuOrder] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error", msg: string } | null>(null);

  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const isCompanyAdmin = session?.user?.role === "COMPANY_ADMIN";
  const isAdmin = isSuperAdmin || isCompanyAdmin;

  // 1. İlk Yüklemede Şirketi Belirle (Sadece bir kez)
  useEffect(() => {
    if (authStatus === "authenticated" && session?.user && selectedTenantId === null) {
      const urlTenantId = searchParams.get("tenantId");
      if (isSuperAdmin) {
        if (urlTenantId) setSelectedTenantId(urlTenantId);
      } else if (isCompanyAdmin) {
        setSelectedTenantId(session.user.tenantId || null);
      }
    }
  }, [authStatus, session, isSuperAdmin, isCompanyAdmin]);

  // 2. Şirket Değiştiğinde Veriyi Çek
  useEffect(() => {
    if (authStatus === "loading") return;
    if (!isAdmin) {
      setLoading(false);
      return;
    }

    if (isSuperAdmin && !selectedTenantId) {
      setEmployees([]);
      setManagers({});
      setLoading(false);
      return;
    }

    if (selectedTenantId) {
      fetchData(selectedTenantId);
    }
  }, [selectedTenantId, isAdmin, authStatus]);

  const fetchData = async (tid: string) => {
    setLoading(true);
    setStatus(null);
    try {
      // URL'leri temizle ve isteği at
      const [empRes, mgrRes] = await Promise.all([
        fetch(`/api/employees?tenantId=${tid}&limit=3000`),
        fetch(`/api/admin/module-managers?tenantId=${tid}`)
      ]);
      
      if (!empRes.ok) throw new Error("Personel listesi sunucudan alınamadı.");
      if (!mgrRes.ok) throw new Error("Sorumlu verileri sunucudan alınamadı.");

      const empData = await empRes.json();
      const mgrData = await mgrRes.json();
      
      setEmployees(empData.employees || []);
      
      const rawManagers = mgrData.moduleManagers || {};
      const processedManagers: Record<string, string[]> = {};
      
      Object.keys(rawManagers).forEach(key => {
        const val = rawManagers[key];
        if (Array.isArray(val)) {
          processedManagers[key] = val;
        } else if (typeof val === "string" && val) {
          processedManagers[key] = [val];
        } else {
          processedManagers[key] = [];
        }
      });
      setManagers(processedManagers);
      setActiveModules(mgrData.activeModules || []);
      setMenuOrder(mgrData.menuOrder || []);
    } catch (err: any) {
      console.error("[ModuleManagers] Error:", err);
      setStatus({ type: "error", msg: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!selectedTenantId) return;
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/module-managers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: selectedTenantId,
          moduleManagers: managers
        })
      });

      if (!res.ok) throw new Error("Kaydedilirken sunucu hatası oluştu.");
      setStatus({ type: "success", msg: "Başarıyla kaydedildi." });
      setTimeout(() => setStatus(null), 3000);
    } catch (err: any) {
      setStatus({ type: "error", msg: err.message });
    } finally {
      setSaving(false);
    }
  };

  const toggleManager = (moduleKey: string, employeeId: string) => {
    const current = managers[moduleKey] || [];
    const updated = current.includes(employeeId)
      ? current.filter(id => id !== employeeId)
      : [...current, employeeId];
    
    setManagers({ ...managers, [moduleKey]: updated });
  };

  if (authStatus === "authenticated" && !isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center py-40 gap-6 bg-white rounded-[4rem] shadow-2xl border-4 border-rose-50 mx-4">
        <ShieldAlert className="w-20 h-20 text-rose-500 animate-pulse" />
        <h2 className="text-3xl font-black text-slate-900 uppercase italic tracking-tighter">Giriş Engellendi</h2>
        <p className="text-slate-400 font-bold uppercase tracking-widest text-xs italic">Sadece Adminler Bu Sayfayı Görebilir</p>
      </div>
    );
  }

  return (
    <div className="space-y-10 max-w-6xl pb-24 px-4 mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-lg blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
          <div className="relative bg-white p-2 rounded-lg flex items-center gap-4">
            <h1 className="text-4xl font-black text-slate-900 flex items-center gap-4 italic uppercase tracking-tighter">
              <ShieldCheck className="w-10 h-10 text-indigo-600" />
              Modül Sorumluları
            </h1>
          </div>
          <p className="text-slate-400 font-bold italic mt-2 ml-2">Şirket genelindeki modül yetkilerini yönetin.</p>
        </div>

        {isSuperAdmin && (
          <div className="bg-slate-900 p-2.5 rounded-[2rem] shadow-2xl ring-4 ring-indigo-50">
            <TenantSelector 
              selectedTenantId={selectedTenantId} 
              onSelect={(id) => {
                setSelectedTenantId(id);
                const url = new URL(window.location.href);
                if (id) {
                  url.searchParams.set("tenantId", id);
                } else {
                  url.searchParams.delete("tenantId");
                }
                window.history.replaceState({}, "", url.toString());
              }} 
            />
          </div>
        )}
      </div>

      {status && (
        <div className={clsx(
          "p-6 rounded-3xl border-4 flex items-center gap-4 animate-in zoom-in-95 shadow-xl",
          status.type === "success" ? "bg-emerald-50 border-emerald-100 text-emerald-700" : "bg-rose-50 border-rose-100 text-rose-700"
        )}>
          {status.type === "success" ? <CheckCircle2 className="w-8 h-8" /> : <AlertCircle className="w-8 h-8" />}
          <p className="text-lg font-black uppercase italic tracking-tight">{status.msg}</p>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-40 gap-6">
          <Loader2 className="w-16 h-16 text-indigo-600 animate-spin" />
          <p className="text-indigo-600 font-black uppercase tracking-[0.3em] text-sm italic animate-pulse">Veriler Getiriliyor...</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {isSuperAdmin && !selectedTenantId ? (
            <div className="bg-slate-50 rounded-[4rem] p-24 text-center border-4 border-dashed border-slate-200">
              <Users className="w-20 h-20 mx-auto text-slate-200 mb-8" />
              <h3 className="text-2xl font-black text-slate-400 uppercase italic">Henüz Şirket Seçilmedi</h3>
              <p className="text-slate-400 font-medium italic mt-2">İşlem yapmak için sağ üstten bir şirket belirleyin.</p>
            </div>
          ) : (
            <>
              {(() => {
                // Filter and sort the modules based on tenant configuration
                const CORE_MODULES = ["employees", "leave", "tickets", "visitors", "reports", "approvals", "meetings", "training_needs", "procedures"];
                const allowedModules = activeModules.length > 0 
                  ? MODULES.filter(m => activeModules.includes(m.key) || CORE_MODULES.includes(m.key))
                  : MODULES; // Fallback if no active modules defined

                const sortedModules = [...allowedModules].sort((a, b) => {
                  const indexA = menuOrder.indexOf(a.key);
                  const indexB = menuOrder.indexOf(b.key);
                  
                  if (indexA === -1 && indexB === -1) return 0;
                  if (indexA === -1) return 1;
                  if (indexB === -1) return -1;
                  return indexA - indexB;
                });

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {sortedModules.map((mod) => (
                      <ModuleRow 
                        key={mod.key} 
                        module={mod} 
                        employees={employees} 
                        selectedIds={managers[mod.key] || []}
                        onToggle={(id: string) => toggleManager(mod.key, id)}
                      />
                    ))}
                  </div>
                );
              })()}

              <div className="pt-6 flex flex-col md:flex-row items-center justify-between gap-6 border-t mt-4">
                <button 
                  onClick={() => selectedTenantId && fetchData(selectedTenantId)}
                  className="flex items-center gap-2 text-slate-400 hover:text-indigo-600 transition-colors font-black uppercase italic text-xs tracking-widest"
                >
                  <RefreshCw className="w-4 h-4" />
                  Listeyi Yenile
                </button>
                
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="group relative flex items-center gap-4 px-16 py-6 bg-slate-900 text-white rounded-[2.5rem] font-black text-lg uppercase italic tracking-widest shadow-2xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity rounded-[2.5rem]"></div>
                  <div className="relative flex items-center gap-4">
                    {saving ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />}
                    <span>Ayarları Kaydet</span>
                  </div>
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function ModuleRow({ module, employees, selectedIds, onToggle }: { 
  module: any, 
  employees: Employee[], 
  selectedIds: string[], 
  onToggle: (id: string) => void 
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedEmployees = useMemo(() => employees.filter(e => selectedIds.includes(e.id)), [employees, selectedIds]);
  
  const filteredEmployees = useMemo(() => {
    const list = employees.filter(e => {
      const name = `${e.firstName} ${e.lastName}`.toLowerCase();
      const email = (e.email || "").toLowerCase();
      const s = search.toLowerCase();
      return name.includes(s) || email.includes(s);
    });

    // Seçili olanları her zaman en üstte göster
    return [...list].sort((a, b) => {
      const aSel = selectedIds.includes(a.id) ? 1 : 0;
      const bSel = selectedIds.includes(b.id) ? 1 : 0;
      return bSel - aSel;
    });
  }, [employees, search, selectedIds]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) setIsOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const colors: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
    amber: "bg-amber-50 text-amber-600 border-amber-100",
    purple: "bg-purple-50 text-purple-600 border-purple-100",
    indigo: "bg-indigo-50 text-indigo-600 border-indigo-100",
    rose: "bg-rose-50 text-rose-600 border-rose-100",
    sky: "bg-sky-50 text-sky-600 border-sky-100",
  };

  return (
    <div className="bg-white rounded-[1.5rem] border border-slate-100 shadow-sm hover:shadow-lg hover:border-indigo-100 transition-all group flex flex-col relative">
      <div className="flex items-center justify-between p-4 border-b border-slate-50">
        {/* Module Brand */}
        <div className="flex items-center gap-3">
          <div className={clsx("w-10 h-10 rounded-xl flex items-center justify-center text-xl shadow-inner border transition-transform group-hover:scale-105", colors[module.color])}>
            {module.icon}
          </div>
          <div>
            <h3 className="text-xs font-black text-slate-900 italic uppercase leading-tight tracking-tight line-clamp-1" title={module.label}>{module.label}</h3>
            <p className="text-[8px] text-slate-400 font-bold uppercase tracking-[0.2em] mt-0.5 italic">{selectedEmployees.length} Sorumlu</p>
          </div>
        </div>

        {/* Action Dropdown Toggle */}
        <div className="relative shrink-0" ref={dropdownRef}>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className={clsx(
              "p-2 rounded-lg transition-all",
              isOpen ? "bg-slate-900 text-white" : "bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
            )}
            title="Sorumlu Yönet"
          >
            <UserPlus className="w-4 h-4" />
          </button>

          {isOpen && (
            <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.15)] border border-slate-100 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="p-3 border-b bg-slate-50/50">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    autoFocus
                    type="text" 
                    placeholder="İsim veya e-posta..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black focus:border-indigo-500 outline-none transition-all placeholder:text-slate-300"
                  />
                </div>
              </div>
              <div className="max-h-[25rem] overflow-y-auto p-3 space-y-1.5 custom-scrollbar">
                {filteredEmployees.length > 0 ? (
                  filteredEmployees.map(emp => {
                    const isSelected = selectedIds.includes(emp.id);
                    return (
                      <div
                        key={emp.id}
                        onClick={() => onToggle(emp.id)}
                        className={clsx(
                          "flex items-center gap-4 p-4 rounded-[1.25rem] cursor-pointer transition-all border-2 group/item",
                          isSelected ? "bg-indigo-50 border-indigo-200 shadow-inner" : "hover:bg-slate-50 border-transparent hover:border-slate-100"
                        )}
                      >
                        <div className={clsx(
                          "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-300",
                          isSelected ? "bg-indigo-600 border-indigo-600 scale-110 shadow-lg shadow-indigo-200" : "border-slate-200 group-hover/item:border-indigo-300"
                        )}>
                          {isSelected && <Check className="w-3.5 h-3.5 text-white stroke-[4]" />}
                        </div>
                        <div className="w-10 h-10 rounded-2xl bg-white shadow-sm flex items-center justify-center text-[11px] font-black text-slate-500 uppercase border border-slate-100 group-hover/item:scale-110 transition-transform">
                          {emp.firstName[0]}{emp.lastName[0]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-black text-slate-800 uppercase italic leading-none truncate mb-1">{emp.firstName} {emp.lastName}</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter truncate opacity-70">{emp.email}</p>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-12 text-center">
                    <Users className="w-12 h-12 mx-auto text-slate-100 mb-4" />
                    <p className="text-slate-300 font-black uppercase italic text-xs tracking-[0.2em]">Sonuç Bulunamadı ({employees.length} Personel İçinden)</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Selected List inside Card */}
      <div className="p-3 flex-1 bg-slate-50/30">
        <div className="flex flex-wrap gap-2">
          {selectedEmployees.length > 0 ? (
            selectedEmployees.map(emp => (
              <div key={emp.id} className="flex items-center gap-1.5 pl-1 pr-2 py-1 bg-slate-900 text-white rounded-full text-[10px] font-black italic shadow-sm">
                <div className="w-5 h-5 rounded-full bg-indigo-500 flex items-center justify-center text-[9px] uppercase">
                  {emp.firstName[0]}{emp.lastName[0]}
                </div>
                <span className="truncate max-w-[80px]">{emp.firstName} {emp.lastName[0]}.</span>
                <button onClick={() => onToggle(emp.id)} className="ml-0.5 hover:text-rose-400 transition-colors"><X className="w-3 h-3" /></button>
              </div>
            ))
          ) : (
            <div className="flex items-center gap-2 px-3 py-2 w-full bg-slate-50 rounded-xl border border-dashed border-slate-200 text-slate-400 font-bold text-[9px] tracking-widest uppercase">
               <ShieldAlert className="w-3 h-3 opacity-50" />
               Sorumlu Atanmadı
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
