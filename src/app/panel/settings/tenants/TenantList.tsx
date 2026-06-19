"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { TOGGLEABLE_MODULES, MENU_DEFINITIONS } from "@/lib/menu-definitions";
import { refreshAuthSession } from "@/lib/client/session-refresh";
import { useMenuOrder } from "@/context/MenuOrderContext";
import {
  MODULE_PACKAGES,
  resolvePackageModules,
  type ModulePackageId,
} from "@/lib/module-packages";
import { clsx } from "clsx";
import { 
  Search, Settings2, ShieldCheck, ShieldAlert, 
  Trash2, ExternalLink, ChevronLeft, ChevronRight, X, Check,
  LayoutGrid, Users, Building2, Zap, Clock, Loader2,
  Calendar, Info, Save, GripVertical, AlertCircle, Phone,
  Camera, Cpu, Activity
} from "lucide-react";

export default function TenantList({ initialTenants }: { initialTenants: any[] }) {
  const allModuleIds = TOGGLEABLE_MODULES.map(m => m.id);
  const [tenants, setTenants] = useState(() => 
    initialTenants.map(t => {
      let current = [];
      try { current = JSON.parse(t.activeModules || "[]"); } catch { current = []; }
      // Eğer hiç modül seçilmemişse veya boşsa, kullanıcı isteği üzerine hepsini aktif et
      if (current.length === 0) {
        return { ...t, activeModules: JSON.stringify(allModuleIds) };
      }
      return t;
    })
  );
  const [search, setSearch] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [globalSaving, setGlobalSaving] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTenant, setNewTenant] = useState({ name: '', adminName: '', adminEmail: '', maxEmployees: '', licenseEnd: '' });
  const [isAdding, setIsAdding] = useState(false);
  const router = useRouter();
  const { data: session, update: updateSession } = useSession();
  const { refresh: refreshMenuOrder } = useMenuOrder();

  // Şirket Sıralaması ve Genişlikleri (Persistence)
  const [tenantOrder, setTenantOrder] = useState<string[]>([]);
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({});

  // LocalStorage'dan ayarları yükle
  useEffect(() => {
    const savedOrder = localStorage.getItem("tenant_column_order");
    const savedWidths = localStorage.getItem("tenant_column_widths");

    if (savedOrder) {
      try {
        const parsedOrder = JSON.parse(savedOrder);
        // Eğer yeni şirketler eklenmişse onları da sona ekle
        const currentIds = initialTenants.map(t => t.id);
        const newIds = currentIds.filter(id => !parsedOrder.includes(id));
        setTenantOrder([...parsedOrder.filter((id: string) => currentIds.includes(id)), ...newIds]);
      } catch (e) {
        setTenantOrder(initialTenants.map(t => t.id));
      }
    } else {
      setTenantOrder(initialTenants.map(t => t.id));
    }

    if (savedWidths) {
      try { setColumnWidths(JSON.parse(savedWidths)); } catch (e) {}
    }
  }, [initialTenants]);

  // Ayarları kaydet
  useEffect(() => {
    if (tenantOrder.length > 0) {
      localStorage.setItem("tenant_column_order", JSON.stringify(tenantOrder));
    }
  }, [tenantOrder]);

  useEffect(() => {
    if (Object.keys(columnWidths).length > 0) {
      localStorage.setItem("tenant_column_widths", JSON.stringify(columnWidths));
    }
  }, [columnWidths]);

  // Şirketleri arama sonucuna göre filtrele ama sırayı koru
  const orderedTenants = useMemo(() => {
    if (tenantOrder.length === 0) return [];
    return tenantOrder
      .map(id => tenants.find(t => t.id === id))
      .filter(t => t && t.name.toLowerCase().includes(search.toLowerCase())) as any[];
  }, [tenants, tenantOrder, search]);

  const [resizing, setResizing] = useState<{ id: string, startX: number, startWidth: number } | null>(null);

  const startResizing = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    setResizing({
      id,
      startX: e.pageX,
      startWidth: columnWidths[id] || (id === '__features__' ? 220 : 200)
    });
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!resizing) return;
      const diff = e.pageX - resizing.startX;
      setColumnWidths(prev => ({
        ...prev,
        [resizing.id]: Math.max(80, resizing.startWidth + diff)
      }));
    };

    const handleMouseUp = () => {
      setResizing(null);
    };

    if (resizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [resizing]);

  const handleUpdate = async (id: string, updates: Record<string, unknown>) => {
    setSavingId(id);
    try {
      const res = await fetch(`/api/settings/tenants/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        setTenants(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
        router.refresh();

        if (updates.activeModules !== undefined && session?.user?.tenantId === id) {
          await refreshAuthSession(updateSession);
          refreshMenuOrder();
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingId(null);
    }
  };

  const saveAllTenants = async () => {
    setGlobalSaving(true);
    try {
      const ownTenantId = session?.user?.tenantId;
      let ownTenantUpdated = false;

      await Promise.all(
        tenants.map(async (t) => {
          const res = await fetch(`/api/settings/tenants/${t.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              activeModules: t.activeModules,
              maxEmployees: t.maxEmployees,
              isActive: t.isActive,
              licenseEnd: t.licenseEnd,
              logoUrl: t.logoUrl,
            }),
          });
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.error || `${t.name} kaydedilemedi`);
          }
          if (t.id === ownTenantId) ownTenantUpdated = true;
        })
      );

      if (ownTenantUpdated) {
        await refreshAuthSession(updateSession);
        refreshMenuOrder();
      }
      router.refresh();
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : "Toplu kaydetme başarısız");
    } finally {
      setGlobalSaving(false);
    }
  };

  const toggleModule = (tenantId: string, modId: string) => {
    const tenant = tenants.find(t => t.id === tenantId);
    if (!tenant) return;
    let modules = [];
    try { modules = JSON.parse(tenant.activeModules || "[]"); } catch { modules = []; }
    
    if (modules.includes(modId)) {
        // Modül bağımlılık yönetimi (Öneri 2)
        let confirmMessage = "";
        if (modId === "exams") {
          confirmMessage = "Dikkat: Sınav modülünü kapattığınızda, şirkete ait sınavlar, sınav linkleri ve aday sonuçları geçici olarak erişilemez olacaktır. Devam etmek istiyor musunuz?";
        } else if (modId === "performance") {
          confirmMessage = "Dikkat: Performans modülünü kapattığınızda, 360 Değerlendirme modülü de devre dışı kalacaktır. Devam etmek istiyor musunuz?";
        } else {
          confirmMessage = "Dikkat: Bu modülü kapattığınızda ilgili özellikler şirket için erişilemez olacaktır. Devam etmek istiyor musunuz?";
        }
        
        if (!window.confirm(confirmMessage)) {
          return;
        }

        if (modId === "performance") {
          modules = modules.filter((m: string) => m !== "performance" && m !== "performance360");
        } else {
          modules = modules.filter((m: string) => m !== modId);
        }
    } else {
        if (modId === "performance360" && !modules.includes("performance")) {
          alert("360 Değerlendirme modülünü açabilmek için öncelikle Performans modülünü açmalısınız.");
          modules.push("performance");
        }
        modules.push(modId);
    }
    
    setTenants(prev => prev.map(t => t.id === tenantId ? { ...t, activeModules: JSON.stringify(modules) } : t));
  };

  const applyPackage = async (tenantId: string, packageId: ModulePackageId) => {
    const pkg = MODULE_PACKAGES.find((p) => p.id === packageId);
    if (!pkg) return;
    if (
      !window.confirm(
        `"${pkg.label}" paketi bu şirkete uygulanacak. Mevcut modül seçimi değişecek. Devam?`
      )
    ) {
      return;
    }
    const modules = resolvePackageModules(packageId);
    setTenants((prev) =>
      prev.map((t) =>
        t.id === tenantId ? { ...t, activeModules: JSON.stringify(modules) } : t
      )
    );
    await handleUpdate(tenantId, {
      activeModules: JSON.stringify(modules),
      modulePackageId: packageId,
    });
  };

  const getCompanyIcon = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes("gıda") || n.includes("dağıtım")) return <Zap className="w-5 h-5" />;
    if (n.includes("enerji")) return <Zap className="w-5 h-5 text-amber-400" />;
    if (n.includes("inşaat") || n.includes("gayrimenkul")) return <Building2 className="w-5 h-5" />;
    if (n.includes("lojistik")) return <Zap className="w-5 h-5" />; // Lojistik ikonu lazımdı ama Zap kalsın
    if (n.includes("teknoloji") || n.includes("aras")) return <Cpu className="w-5 h-5" />;
    if (n.includes("park")) return <LayoutGrid className="w-5 h-5" />;
    return <Building2 className="w-5 h-5" />;
  };

  const handleLogoUpload = (tenantId: string, file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
        const base64String = reader.result as string;
        setTenants(prev => prev.map(t => t.id === tenantId ? { ...t, logoUrl: base64String } : t));
    };
    reader.readAsDataURL(file);
  };

  const moveTenant = (idx: number, direction: 'left' | 'right') => {
    const newOrder = [...tenantOrder];
    const targetIdx = direction === 'left' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= newOrder.length) return;
    const temp = newOrder[idx];
    newOrder[idx] = newOrder[targetIdx];
    newOrder[targetIdx] = temp;
    setTenantOrder(newOrder);
  };

  // Satır Tanımları
  const rows = [
    { id: "adminName", label: "Şirket Admin", isModule: false },
    { id: "adminEmail", label: "Şirket Admin Mail", isModule: false },
    { id: "quota", label: "İzin Verilen Personel", isModule: false },
    { id: "active", label: "Aktif Personel", isModule: false },
    { id: "passive", label: "Pasif Personel", isModule: false },
    { id: "ratio", label: "Doluluk Oranı (%)", isModule: false },
    { id: "capacityVisual", label: "Kapasite Görsel", isModule: false },
    { id: "licenseEnd", label: "Sözleşme Bitiş", isModule: false },
    { id: "daysLeft", label: "Kalan Süre (Gün)", isModule: false },
    { id: "licenseVisual", label: "Sözleşme Görsel", isModule: false },
    { id: "status", label: "Sözleşme Durumu", isModule: false },
    { id: "spacer", label: "", isModule: false }, // Boşluk
    ...TOGGLEABLE_MODULES.map(m => ({ id: `mod_${m.id}`, label: m.name.replace(" Modülü", ""), isModule: true })),
    { id: "actions", label: "Aksiyonlar", isModule: false },
    { id: "moduleCount", label: "Aktif Modül Sayısı", isModule: false },
    { id: "save", label: "Kaydet", isModule: false }
  ];

  return (
    <div className="flex flex-col">
      {/* Search Bar */}
      <div className="px-6 py-4 flex items-center justify-between gap-4 border-b border-slate-50 dark:border-white/5 bg-white dark:bg-slate-900 sticky top-0 z-50">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Şirket ara..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-2 bg-slate-50 dark:bg-white/5 border-none rounded-2xl text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-600 transition-all"
          />
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase italic flex items-center gap-2 shadow-lg shadow-indigo-600/20 hover:scale-105 transition-all"
        >
          <Building2 className="w-3.5 h-3.5" /> Yeni Şirket Ekle
        </button>
      </div>

      <div className="overflow-x-auto relative bg-white dark:bg-slate-900 max-h-[calc(100vh-320px)] custom-scrollbar">
        <table className="w-full border-separate border-spacing-0 table-fixed min-w-max">
          <thead>
            <tr>
              {/* Sabit İlk Kolon Başlığı */}
              <th 
                style={{ width: columnWidths['__features__'] || 220 }}
                className="sticky top-0 left-0 z-[60] bg-slate-50 dark:bg-slate-800 px-6 py-4 border-b border-r border-slate-200 dark:border-white/10 text-[10px] font-black text-slate-400 uppercase italic tracking-widest text-left relative group/resizer"
              >
                Özellikler / Modüller
                <div 
                  onMouseDown={(e) => startResizing('__features__', e)}
                  className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-indigo-500/30 transition-colors" 
                />
              </th>
              {orderedTenants.map((t, idx) => {
                const creativeLogos = [
                    { gradient: "from-indigo-600 via-purple-600 to-pink-600", shape: "rounded-2xl", icon: <Cpu className="w-6 h-6 rotate-12" /> },
                    { gradient: "from-emerald-500 via-teal-600 to-cyan-700", shape: "rounded-full", icon: <Zap className="w-6 h-6 -rotate-12" /> },
                    { gradient: "from-amber-400 via-orange-500 to-rose-600", shape: "rounded-[20px] rotate-3", icon: <Building2 className="w-5 h-5 -rotate-3" /> },
                    { gradient: "from-blue-600 via-indigo-700 to-slate-900", shape: "rounded-tr-[30px] rounded-bl-[30px]", icon: <LayoutGrid className="w-6 h-6" /> },
                    { gradient: "from-rose-500 via-red-600 to-orange-700", shape: "rounded-tl-full rounded-br-full", icon: <Activity className="w-6 h-6" /> },
                    { gradient: "from-violet-600 via-indigo-600 to-blue-600", shape: "rounded-2xl", icon: <ShieldCheck className="w-6 h-6" /> }
                ];
                
                // Tasarımı ID'ye göre sabitle ki taşırken değişmesin
                const designIdx = t.id.split('').reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0);
                const design = creativeLogos[designIdx % creativeLogos.length];

                return (
                    <th 
                        key={t.id} 
                        style={{ width: columnWidths[t.id] || 200 }}
                        className="sticky top-0 z-40 px-4 py-6 border-b border-r border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 group relative"
                    >
                       <div 
                         onMouseDown={(e) => startResizing(t.id, e)}
                         className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-indigo-500/30 transition-colors z-20" 
                       />
                       <div className="flex flex-col items-center gap-3">
                            <div className="flex items-center gap-2">
                                 <button onClick={() => moveTenant(idx, 'left')} className="p-1 hover:text-indigo-500 opacity-0 group-hover:opacity-100 transition-all"><ChevronLeft className="w-3 h-3" /></button>
                                 <div 
                                    className={clsx(
                                        "w-10 h-10 text-white flex items-center justify-center shadow-2xl cursor-pointer relative overflow-hidden group/logo transition-transform hover:scale-110 active:scale-95 bg-gradient-to-br",
                                        t.logoUrl ? "bg-white p-1" : design.gradient,
                                        design.shape
                                    )}
                                    title="Logo yüklemek için tıklayın"
                                    onClick={() => document.getElementById(`logo-input-${t.id}`)?.click()}
                                 >
                                    {/* Subtle Pattern Overlay */}
                                    {!t.logoUrl && <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent pointer-events-none" />}
                                    
                                    {t.logoUrl ? (
                                        <img src={t.logoUrl} alt={t.name} className="w-full h-full object-contain" />
                                    ) : (
                                        <div className="flex flex-col items-center justify-center relative z-10">
                                            <div className="drop-shadow-lg">{design.icon}</div>
                                            <span className="text-[12px] font-black tracking-tighter mt-0.5 opacity-40 select-none">{t.name.charAt(0)}</span>
                                        </div>
                                    )}
                                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/logo:opacity-100 flex items-center justify-center transition-opacity backdrop-blur-[2px]">
                                        <Camera className="w-4 h-4 text-white" />
                                    </div>
                                    <input 
                                        id={`logo-input-${t.id}`}
                                        type="file" 
                                        accept="image/*"
                                        className="hidden"
                                        onChange={e => e.target.files?.[0] && handleLogoUpload(t.id, e.target.files[0])}
                                    />
                                 </div>
                                 <button onClick={() => moveTenant(idx, 'right')} className="p-1 hover:text-indigo-500 opacity-0 group-hover:opacity-100 transition-all"><ChevronRight className="w-3 h-3" /></button>
                            </div>
                            <div className="flex flex-col items-center">
                                <span 
                                    className="text-[11px] font-black text-slate-800 dark:text-white uppercase tracking-tighter text-center line-clamp-2 leading-tight cursor-pointer hover:text-indigo-500 transition-colors"
                                    onDoubleClick={() => router.push(`/panel/settings/tenants/${t.id}`)}
                                >
                                    {t.name}
                                </span>
                                {/* ID kafa karışıklığı yarattığı için kaldırıldı */}
                            </div>
                       </div>
                    </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className={clsx("group", row.id === "spacer" ? "h-8" : "h-10")}>
                {/* Sabit İlk Kolon (Satır Başlıkları) */}
                <td className={clsx(
                    "sticky left-0 z-30 px-6 py-2 border-b border-r border-slate-100 dark:border-white/5 text-[10px] font-black uppercase italic transition-all",
                    row.id === "spacer" ? "bg-transparent border-none" : "bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 group-hover:bg-slate-50 dark:group-hover:bg-white/5",
                    row.isModule && "text-indigo-600 dark:text-indigo-400"
                )}>
                  <span className="max-h-8 overflow-hidden inline-block leading-[1.1]">{row.label}</span>
                </td>

                {/* Veri Hücreleri */}
                {orderedTenants.map((t) => {
                  const activeCount = t._count.activeEmployees;
                  const passiveCount = t._count.passiveEmployees;
                  const totalCount = activeCount + passiveCount;
                  const ratio = t.maxEmployees > 0 ? Math.round((totalCount / t.maxEmployees) * 100) : 0;
                  
                  // Sadece bu matriste yönetilebilir olan (toggleable) modülleri parse et ve filtrele
                  const modulesRaw = (() => { try { return JSON.parse(t.activeModules || "[]"); } catch { return []; } })();
                  const visibleActiveModules = modulesRaw.filter((m: string) => allModuleIds.includes(m));
                  
                  const daysLeft = t.licenseEnd ? Math.ceil((new Date(t.licenseEnd).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) : 999;
                  const isInfinite = t.licenseEnd && new Date(t.licenseEnd).getFullYear() >= 2099;

                  const cellContent = () => {
                    if (row.id === "spacer") return null;
                    if (row.isModule) {
                        const modId = row.id.replace("mod_", "");
                        const isEnabled = visibleActiveModules.includes(modId);
                        return (
                            <button 
                                onClick={() => toggleModule(t.id, modId)}
                                className={clsx(
                                    "w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all mx-auto",
                                    isEnabled ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 dark:border-white/10 hover:border-indigo-400"
                                )}
                            >
                                {isEnabled && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                            </button>
                        );
                    }
                    
                    switch(row.id) {
                        case "adminName": return <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200">{t.adminName}</span>;
                        case "adminEmail": return <span className="text-[10px] font-bold text-slate-500 italic">{t.adminEmail}</span>;
                        case "quota": return (
                            <input 
                                type="number" 
                                defaultValue={t.maxEmployees}
                                onBlur={e => handleUpdate(t.id, { maxEmployees: parseInt(e.target.value) })}
                                className="w-full bg-transparent text-center text-[10px] font-black text-slate-700 dark:text-slate-200 outline-none focus:ring-1 focus:ring-indigo-500 rounded"
                            />
                        );
                        case "active": return <span className="text-[10px] font-black text-emerald-600">{activeCount}</span>;
                        case "passive": return <span className="text-[10px] font-black text-slate-400">{passiveCount}</span>;
                        case "ratio": return <span className="text-[10px] font-black text-indigo-600">%{ratio}</span>;
                        case "capacityVisual": return (
                            <div className="w-24 h-1.5 bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden mx-auto">
                                <div className={clsx("h-full", ratio > 90 ? "bg-rose-500" : "bg-indigo-500")} style={{ width: `${Math.min(100, ratio)}%` }} />
                            </div>
                        );
                        case "licenseEnd": return (
                            <div className="flex flex-col items-center">
                                {isInfinite ? (
                                    <span className="text-[10px] font-black text-indigo-600 uppercase italic">SÜRESİZ</span>
                                ) : (
                                    <input 
                                        type="date"
                                        defaultValue={t.licenseEnd ? new Date(t.licenseEnd).toISOString().split('T')[0] : ""}
                                        onChange={e => {
                                            const newDate = e.target.value ? new Date(e.target.value) : null;
                                            // Anlık UI güncellemesi için local state'i güncelle
                                            setTenants(prev => prev.map(item => item.id === t.id ? { ...item, licenseEnd: newDate } : item));
                                            // API'yi sessizce güncelle
                                            handleUpdate(t.id, { licenseEnd: newDate });
                                        }}
                                        className="bg-transparent text-[9px] font-bold text-slate-500 outline-none text-center cursor-pointer hover:text-indigo-600 transition-colors"
                                    />
                                )}
                            </div>
                        );
                        case "daysLeft": return <span className={clsx("text-[9px] font-black", isInfinite ? "text-indigo-600" : (daysLeft < 30 ? "text-rose-500" : "text-slate-500"))}>{isInfinite ? "∞" : `${daysLeft} G`}</span>;
                        case "licenseVisual": return (
                            <div className="w-24 h-1.5 bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden mx-auto">
                                <div className={clsx("h-full", isInfinite ? "bg-indigo-500" : (daysLeft < 30 ? "bg-rose-500" : "bg-amber-500"))} style={{ width: `${isInfinite ? 100 : Math.max(0, Math.min(100, (daysLeft/365)*100))}%` }} />
                            </div>
                        );
                        case "status": return (
                            <span 
                                onDoubleClick={() => {
                                    setTenants(prev => prev.map(item => item.id === t.id ? { ...item, isActive: !item.isActive } : item));
                                }}
                                className={clsx(
                                    "px-2 py-0.5 rounded-full text-[11px] font-black uppercase italic cursor-pointer select-none transition-all active:scale-95",
                                    t.isActive ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-rose-50 text-rose-600 border border-rose-100"
                                )}
                                title="Durumu değiştirmek için çift tıklayın"
                            >
                                {t.isActive ? "AKTİF" : "PASİF"}
                            </span>
                        );
                        case "actions": return (
                            <div className="flex items-center justify-center gap-1">
                                <button className="p-1.5 hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg text-slate-400 hover:text-indigo-600 transition-all"><ExternalLink className="w-3.5 h-3.5" /></button>
                                <button className="p-1.5 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg text-slate-400 hover:text-rose-600 transition-all"><Trash2 className="w-3.5 h-3.5" /></button>
                            </div>
                        );
                        case "moduleCount": return <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-0.5 rounded-lg">{visibleActiveModules.length}</span>;
                        case "save": return (
                            <div className="flex flex-col items-center gap-1">
                              <select
                                className="text-[8px] font-bold uppercase bg-slate-100 dark:bg-slate-800 border-none rounded px-1 py-0.5 max-w-[88px]"
                                defaultValue=""
                                onChange={(e) => {
                                  if (e.target.value) {
                                    applyPackage(t.id, e.target.value as ModulePackageId);
                                    e.target.value = "";
                                  }
                                }}
                              >
                                <option value="">Paket...</option>
                                {MODULE_PACKAGES.map((p) => (
                                  <option key={p.id} value={p.id}>{p.label}</option>
                                ))}
                              </select>
                            <button 
                                onClick={() => handleUpdate(t.id, { 
                                    activeModules: t.activeModules, 
                                    maxEmployees: t.maxEmployees,
                                    isActive: t.isActive,
                                    licenseEnd: t.licenseEnd,
                                    logoUrl: t.logoUrl
                                })}
                                disabled={savingId === t.id}
                                className={clsx(
                                    "px-3 py-1 rounded-lg text-[9px] font-black uppercase italic transition-all flex items-center gap-1 mx-auto shadow-sm",
                                    savingId === t.id ? "bg-emerald-500 text-white" : "bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:scale-105"
                                )}
                            >
                                {savingId === t.id ? <Check className="w-3 h-3" /> : <Save className="w-3 h-3" />}
                                {savingId === t.id ? "OK" : "KAYDET"}
                            </button>
                            </div>
                        );
                        default: return null;
                    }
                  };

                  return (
                    <td key={`${t.id}-${row.id}`} className={clsx(
                        "px-3 py-1 border-b border-r border-slate-100 dark:border-white/5 text-center transition-colors",
                        row.id !== "spacer" && "group-hover:bg-slate-50/50 dark:group-hover:bg-white/[0.02]"
                    )}>
                        {cellContent()}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Global Actions */}
      <div className="p-4 bg-slate-50 dark:bg-slate-800 border-t border-slate-200 dark:border-white/10 flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4 sticky bottom-0 z-40">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse" />
                <span className="text-[10px] font-black text-slate-500 uppercase italic">Değişiklikleri kaydetmeyi unutmayın</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="text-[10px] font-black text-slate-400 uppercase self-center">Paket:</span>
              {MODULE_PACKAGES.map((pkg) => (
                <button
                  key={pkg.id}
                  type="button"
                  title={pkg.description}
                  onClick={() => {
                    if (orderedTenants.length !== 1) {
                      alert("Paket uygulamak için tabloda tek şirket görünür olmalı veya şirket satırındaki paket menüsünü kullanın.");
                      return;
                    }
                    applyPackage(orderedTenants[0].id, pkg.id);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[10px] font-black uppercase text-indigo-600 hover:bg-indigo-50 transition-colors"
                >
                  {pkg.label}
                </button>
              ))}
            </div>
        </div>
        <button 
            onClick={saveAllTenants}
            disabled={globalSaving}
            className="px-8 py-3 bg-indigo-600 text-white rounded-2xl text-xs font-black uppercase italic shadow-xl shadow-indigo-600/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
        >
            {globalSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {globalSaving ? "TÜMÜ KAYDEDİLİYOR..." : "TÜM LİSTEYİ KAYDET"}
        </button>
      </div>

      {/* Öneriler & Bilgi */}
      <div className="p-8 bg-indigo-50/30 dark:bg-indigo-500/5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 border-t border-indigo-100 dark:border-white/5">
        <div className="space-y-3">
            <h4 className="text-[11px] font-black text-indigo-900 dark:text-indigo-400 uppercase italic tracking-tighter flex items-center gap-2">
                <Zap className="w-4 h-4" /> Fonksiyonel Öneriler
            </h4>
            <ul className="text-[10px] font-bold text-slate-500 dark:text-slate-400 space-y-2 list-disc pl-4">
                <li><strong>Gölge Giriş:</strong> Şirket hücresine sağ tıklayarak o şirketin admin yetkisiyle sistemi görüntüleyin.</li>
                <li><strong>Sözleşme Otomasyonu:</strong> Süresi biten şirketleri otomatik olarak "Pasif" durumuna alıp yöneticiye SMS gönderin.</li>
                <li><strong>Modül Paketleri:</strong> "Standart", "Pro", "Enterprise" gibi hazır paketler oluşturarak tek tıkla modül ataması yapın.</li>
                <li><strong>Kullanım Analitiği:</strong> Her şirket için son 30 günlük giriş trafiğini hücre arka plan rengiyle (heat-map) simgeleyin.</li>
                <li><strong>Çoklu Seçim:</strong> Sol taraftaki modül ismine basarak o modülü TÜM şirketler için aktif/pasif hale getirin.</li>
            </ul>
        </div>
        <div className="space-y-3">
             <h4 className="text-[11px] font-black text-slate-900 dark:text-slate-200 uppercase italic tracking-tighter flex items-center gap-2">
                <Info className="w-4 h-4" /> Kullanım Kılavuzu
            </h4>
            <p className="text-[10px] font-medium text-slate-500 leading-relaxed italic">
                - Şirket isimlerine <strong>çift tıklayarak</strong> detay sayfasına gidebilirsiniz.<br/>
                - Başlıklardaki <strong>oklar</strong> ile şirket kolonlarının sırasını değiştirebilirsiniz.<br/>
                - Modülleri <strong>radyo buton</strong> (toggle) mantığıyla yönetebilir, kolon bazlı veya toplu kaydedebilirsiniz.<br/>
                - İlk kolon (Özellikler) **sabittir**, sağa kaydırdığınızda görünmeye devam eder.
            </p>
        </div>
        <div className="flex flex-col gap-4">
            <div className="bg-white dark:bg-white/5 p-5 rounded-3xl border border-indigo-100 dark:border-white/5 shadow-sm">
                <p className="text-[10px] font-black text-slate-900 dark:text-white uppercase italic flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-500" /> Tasarım Notu
                </p>
                <p className="text-[9px] font-bold text-slate-400 mt-2 leading-relaxed">
                    Yatay matris yapısı, şirketler arası karşılaştırma ve toplu modül yönetimi için optimize edilmiştir. 
                    Daha fazla şirket eklendiğinde tablo sağa doğru genişleyecektir.
                </p>
            </div>
            <div className="flex items-center gap-3 px-2">
                <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5 text-emerald-500" />
                </div>
                <div>
                    <p className="text-[10px] font-black text-slate-900 dark:text-white uppercase">Sistem Güvenli</p>
                    <p className="text-[9px] font-bold text-slate-400">Tüm değişiklikler şifreli senkronize edilir.</p>
                </div>
            </div>
        </div>
      </div>

      {/* Add Tenant Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl shadow-2xl p-6 border border-slate-100 dark:border-white/10 animate-in zoom-in-95">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase italic tracking-tight">Yeni Şirket Tanımla</h2>
              <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-full"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Şirket İsmi *</label>
                <input type="text" value={newTenant.name} onChange={e => setNewTenant({...newTenant, name: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-sm font-bold border border-slate-200 dark:border-white/5" placeholder="Örn: Tekno Park A.Ş." />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Şirket Admin Adı Soyadı *</label>
                <input type="text" value={newTenant.adminName} onChange={e => setNewTenant({...newTenant, adminName: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-sm font-bold border border-slate-200 dark:border-white/5" placeholder="Örn: Hasan Karabasan" />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Şirket Admin Mail Adresi *</label>
                <input type="email" value={newTenant.adminEmail} onChange={e => setNewTenant({...newTenant, adminEmail: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-sm font-bold border border-slate-200 dark:border-white/5" placeholder="Örn: admin@teknopark.com" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Şirket Logosu</label>
                  <input type="file" accept="image/*" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs font-bold border border-slate-200 dark:border-white/5 file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-[10px] file:font-bold file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100" />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Sözleşme Dosyası</label>
                  <input type="file" accept=".pdf,.doc,.docx" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs font-bold border border-slate-200 dark:border-white/5 file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-[10px] file:font-bold file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">İzin Verilen Personel</label>
                  <input type="number" value={newTenant.maxEmployees} onChange={e => setNewTenant({...newTenant, maxEmployees: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-sm font-bold border border-slate-200 dark:border-white/5" placeholder="50" />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Sözleşme Bitiş Tarihi</label>
                  <input type="date" value={newTenant.licenseEnd} onChange={e => setNewTenant({...newTenant, licenseEnd: e.target.value})} className="w-full p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-sm font-bold border border-slate-200 dark:border-white/5" />
                </div>
              </div>
            </div>

            <div className="mt-8 flex justify-end gap-3">
              <button onClick={() => setShowAddModal(false)} className="px-5 py-2.5 text-xs font-bold text-slate-500 hover:text-slate-700">İptal</button>
              <button 
                onClick={async () => {
                  if (!newTenant.name || !newTenant.adminName || !newTenant.adminEmail) {
                    alert("Lütfen zorunlu alanları (*) doldurun.");
                    return;
                  }
                  setIsAdding(true);
                  try {
                    const res = await fetch("/api/admin/tenants", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify(newTenant)
                    });
                    const data = await res.json();
                    if (res.ok) {
                      setShowAddModal(false);
                      setNewTenant({ name: '', adminName: '', adminEmail: '', maxEmployees: '', licenseEnd: '' });
                      router.refresh();
                      setTimeout(() => window.location.reload(), 500); // hard refresh to show in list
                    } else {
                      alert("Hata: " + data.error);
                    }
                  } catch (e) {
                    alert("Bağlantı hatası");
                  }
                  setIsAdding(false);
                }}
                disabled={isAdding}
                className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase italic shadow-lg hover:scale-105 transition-all flex items-center gap-2"
              >
                {isAdding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {isAdding ? "Kaydediliyor..." : "Şirketi Oluştur"}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          height: 10px;
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(99, 102, 241, 0.1);
          border-radius: 20px;
          border: 3px solid transparent;
          background-clip: content-box;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(99, 102, 241, 0.3);
          background-clip: content-box;
        }
        .dark .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          background-clip: content-box;
        }
        .dark .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
          background-clip: content-box;
        }
      `}</style>
    </div>
  );
}
