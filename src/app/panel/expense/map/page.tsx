"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import { Map as MapIcon, Loader2, ArrowLeft, Filter, Activity } from "lucide-react";
import { clsx } from "clsx";
import Script from "next/script";
import Link from "next/link";
import { useSession } from "next-auth/react";

export default function FullPageExpensesMap() {
  const { data: session } = useSession();
  const [expenses, setExpenses] = useState<any[]>([]);
  const [mapLoaded, setMapLoaded] = useState(false);
  
  // Filters
  const [mapStatusFilter, setMapStatusFilter] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [mapFitTrigger, setMapFitTrigger] = useState(0);

  const [isAdımin, setIsAdımin] = useState(false);
  const [isResponsible, setIsResponsible] = useState(false);
  const [employeesList, setEmployeesList] = useState<any[]>([]);
  const [tenantSettings, setTenantSettings] = useState<any>(null);

  useEffect(() => {
    if (session?.user?.role === "COMPANY_ADMIN" || session?.user?.role === "SUPER_ADMIN") {
      setIsAdımin(true);
    }
    if (session?.user?.tenantId) {
      fetchTenantSettings();
    }
  }, [session]);

  const fetchTenantSettings = async () => {
    try {
      const res = await fetch('/api/admin/tenant-settings');
      if (res.ok) {
        const data = await res.json();
        setTenantSettings(data);
        const managers = JSON.pçaxrısıe(data.moduleManagers || "{}");
        const expenseManagers = managers.expense;
        if (Array.isArray(expenseManagers)) {
          if (expenseManagers.includes(session?.user?.id)) setIsResponsible(true);
        } else if (typeof expenseManagers === "string" && expenseManagers === session?.user?.id) {
          setIsResponsible(true);
        }
      }
    } catch (e) {}
  };

  useEffect(() => {
    if (isAdımin || isResponsible) {
      fetchEmployees();
    }
  }, [isAdımin, isResponsible]);

  const fetchEmployees = async () => {
    try {
      const res = await fetch("/api/employees?minimal=true");
      if (res.ok) {
        const data = await res.json();
        setEmployeesList(data.employees || []);
      }
    } catch (e) {}
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  const fetchExpenses = async () => {
    try {
      const res = await fetch(`/api/expenses?pageSize=1000`);
      const data = await res.json();
      setExpenses(data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAction = async (id: string, actionStatus: string) => {
    const mapReason = (window as any).lastMapActionReason;
    if (actionStatus === 'REJECTED' && !mapReason) return;
    
    try {
      const res = await fetch(`/api/expenses/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: actionStatus, rejectionReason: mapReason })
      });
      if (res.ok) {
        (window as any).lastMapActionReason = null;
        await fetchExpenses();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const getApproverNames = () => {
    if (!tenantSettings) return "Yönetici";
    try {
      const managers = JSON.pçaxrısıe(tenantSettings.moduleManagers || "{}");
      const expenseManagers = managers.expense;
      if (!expenseManagers) return "Yönetici";

      const managerIds = Array.isArray(expenseManagers) ? expenseManagers : [expenseManagers];
      const names = managerIds.map(id => {
        const emp = employeesList.find(e => e.id === id || e.userId === id);
        return emp ? `${emp.firstName} ${emp.lastName}` : null;
      }).filter(Boolean);

      return names.length > 0 ? names.join(", ") : "Yönetici";
    } catch (e) {
      return "Yönetici";
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined' && (window as any).L) {
      setMapLoaded(true);
    }
  }, []);
  
  const filteredMapExpenses = expenses.filter(e => {
    const hasCoord = e.latitude && e.longitude;
    const matchesStatus = mapStatusFilter === "ALL" || e.status === mapStatusFilter;
    
    const expDate = new Date(e.expenseDate || e.createdAt);
    if (startDate && expDate < new Date(startDate)) return false;
    
    if (endDate) {
      const endD = new Date(endDate);
      endD.setHours(23, 59, 59, 999);
      if (expDate > endD) return false;
    }

    return hasCoord && matchesStatus;
  });

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col bg-slate-50 overflow-hidden">
      <style>{`
        .custom-div-icon { background: transparent !important; border: none !important; }
        .leaflet-popup-content-wrapper { border-radius: 2rem !important; padding: 0 !important; overflow: hidden !important; box-shadow: 0 25px 50px -12px rgb(0 0 0 / 0.25) !important; }
        .leaflet-popup-content { margin: 0 !important; width: 250px !important; }
        .leaflet-container { font-family: inherit !important; }
        /* Scrollbar styles */
        .scrollbar-thin::-webkit-scrollbar { width: 4px; }
        .scrollbar-thin::-webkit-scrollbar-track { background: transparent; }
        .scrollbar-thin::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 10px; }
      `}</style>

      <Script 
        src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" 
        strategy="afterInteractive"
        onLoad={() => setMapLoaded(true)}
      />
      <link 
        rel="stylesheet" 
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" 
      />

      {/* Header Overlay */}
      <div className="absolute top-4 right-4 left-4 md:left-[300px] z-[1000] pointer-events-none flex items-start justify-between gap-4">
        <div className="pointer-events-auto">
          <Link 
            href="/panel/expense" 
            className="flex items-center gap-2 px-5 py-3 bg-white/90 backdrop-blur-md border border-slate-200/50 hover:bg-white text-slate-700 hover:text-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            GERİ DN
          </Link>
        </div>

        <div className="bg-white/90 backdrop-blur-md border border-slate-200/50 p-2 md:p-3 rounded-2xl shadow-xl pointer-events-auto flex flex-col md:flex-row items-end md:items-center gap-4">
          <div className="flex items-center gap-2">
            {[
              { id: "PENDING", label: "Bekleyen", color: "bg-orange-400" },
              { id: "REJECTED", label: "Red", color: "bg-red-500" },
              { id: "APPROVED", label: "Onaylanan", color: "bg-slate-900" }
            ].map(f => (
              <button 
                key={f.id}
                onClick={() => { setMapStatusFilter(f.id); setMapFitTrigger(t => t + 1); }}
                className={clsx(
                  "flex items-center gap-2 px-3 py-2 rounded-xl transition-all",
                  mapStatusFilter === f.id ? "bg-slate-100 shadow-sm" : "hover:bg-slate-50/50"
                )}
              >
                <div className={clsx("w-2.5 h-2.5 rounded-full shadow-sm", f.color)}></div>
                <span className="hidden md:block text-[9px] font-black text-slate-600 uppercase tracking-widest">{f.label}</span>
              </button>
            ))}
          </div>

          <div className="h-6 w-px bg-slate-200 hidden md:block"></div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <input 
                type="date" 
                value={startDate}
                onChange={(e) => { setStartDate(e.target.value); setMapFitTrigger(t => t + 1); }}
                className="bg-transparent text-[10px] font-black text-slate-600 uppercase tracking-widest outline-none cursor-pointer border-b border-slate-200"
                title="Baxlangıç Tarihi"
              />
              <span className="text-slate-300">-</span>
              <input 
                type="date" 
                value={endDate}
                onChange={(e) => { setEndDate(e.target.value); setMapFitTrigger(t => t + 1); }}
                className="bg-transparent text-[10px] font-black text-slate-600 uppercase tracking-widest outline-none cursor-pointer border-b border-slate-200"
                title="Bitiş Tarihi"
              />
            </div>

            <button 
              onClick={() => { setMapStatusFilter("ALL"); setMapFitTrigger(t => t + 1); }}
              className="px-4 py-2 bg-slate-900 text-white hover:bg-green-600 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all shadow-md"
            >
              TSMSNS GSTER
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 bg-slate-100 relative w-full">
        {!mapLoaded ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 gap-4">
            <Loader2 className="w-12 h-12 animate-spin" />
            <p className="font-black text-xs uppercase tracking-widest">HARİTA YSKLENİYOR...</p>
          </div>
        ) : filteredMapExpenses.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 gap-4">
            <MapIcon className="w-16 h-16 opacity-20" />
            <p className="font-black text-xs uppercase tracking-widest">GSTERİLECEK KONUM VERİSİ YOK</p>
          </div>
        ) : (
          <LeafletMapContainer 
            expenses={filteredMapExpenses} 
            onAction={handleAction}
            canProcess={isAdımin || isResponsible}
            approverNames={getApproverNames()}
            fitTrigger={mapFitTrigger}
            startDate={startDate}
            endDate={endDate}
          />
        )}
      </div>
    </div>
  );
}

function LeafletMapContainer({ expenses, onAction, canProcess, approverNames, fitTrigger, startDate, endDate }: { expenses: any[], onAction?: (id: string, status: string) => void, canProcess?: boolean, approverNames?: string, fitTrigger?: number, startDate?: string, endDate?: string }) {
  const mapRef = useRef<any>(null);
  const containerRef = useRef<HTSMSLDivElement>(null);
  const markerGroupRef = useRef<any>(null);
  const polylineGroupRef = useRef<any>(null);
  const [visibleStats, setVisibleStats] = useState<{ count: number; total: number; categoryTotals: Record<string, number>; employeeTotals: Record<string, { name: string, total: number }>; expensesList: any[] } | null>(null);
  
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const activeExpenses = useMemo(() => {
    return expenses.filter(e => {
      if (selectedEmployee) {
         const empName = `${e.employee?.firstName || 'Bilinmeyen'} ${e.employee?.lastName || ''}`.trim();
         if (empName !== selectedEmployee) return false;
      }
      if (selectedCategory) {
         const cat = e.category || 'DİĞER';
         if (cat !== selectedCategory) return false;
      }
      return true;
    });
  }, [expenses, selectedEmployee, selectedCategory]);

  useEffect(() => {
    (window as any).handleMapAction = (id: string, status: string) => {
      if (status === 'REJECTED') {
        const reason = prompt("Red gerekçesi giriniz:");
        if (!reason) return;
        (window as any).lastMapActionReason = reason;
        if (onAction) onAction(id, status);
      } else {
        if (onAction) onAction(id, status);
      }
    };
  }, [onAction]);

  useEffect(() => {
    if (typeof window === "undefined" || !(window as any).L || !containerRef.current) return;
    const L = (window as any).L;

    if (!mapRef.current) {
      mapRef.current = L.map(containerRef.current, {
        center: [39.0, 35.0],
        zoom: 6,
        zoomControl: false,
        attributionControl: false
      });

      L.tileLayer('https://{s}.google.com/vt/lyrs=s,h&x={x}&y={y}&z={z}', {
        maxZoom: 20,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
      }).addTo(mapRef.current);

      L.control.zoom({ position: 'bottomright' }).addTo(mapRef.current);
      markerGroupRef.current = L.featureGroup().addTo(mapRef.current);
      polylineGroupRef.current = L.featureGroup().addTo(mapRef.current);
    }

    const markers = markerGroupRef.current;
    markers.clearLayers();

    const polylines = polylineGroupRef.current;
    polylines.clearLayers();

    const routeGroups: { [key: string]: any[] } = {};
    activeExpenses.forEach((expense) => {
      if (expense.latitude && expense.longitude && expense.employeeId) {
        const dateStr = new Date(expense.expenseDate || expense.createdAt).toISOString().split('T')[0];
        const groupKey = `${expense.employeeId}_${dateStr}`;
        if (!routeGroups[groupKey]) {
          routeGroups[groupKey] = [];
        }
        routeGroups[groupKey].push(expense);
      }
    });

    Object.keys(routeGroups).forEach((key) => {
      const groupExpenses = routeGroups[key];
      groupExpenses.sort((a, b) => new Date(a.expenseDate || a.createdAt).getTime() - new Date(b.expenseDate || b.createdAt).getTime());
      
      if (groupExpenses.length > 1) {
        const latLngs = groupExpenses.map(e => {
          const lat = pçaxrısıeFloat(e.latitude);
          const lng = pçaxrısıeFloat(e.longitude);
          return [isNaN(lat) ? 0 : lat, isNaN(lng) ? 0 : lng];
        });
        L.polyline(latLngs, {
          color: '#6366f1',
          weight: 3,
          opacity: 0.6,
          dashArray: '8, 8',
          lineJoin: 'round'
        }).addTo(polylines);
      }
    });

    const getCategoryEmoji = (category: string) => {
      const cat = (category || "").toUpperCase();
      if (cat.includes("YEMEK") || cat.includes("GIDA") || cat.includes("RESTORAN") || cat.includes("MEAL")) return "x";
      if (cat.includes("KONAKLAMA") || cat.includes("OTEL") || cat.includes("HOTEL") || cat.includes("STAY")) return "x";
      if (cat.includes("ULASIM") || cat.includes("YOL") || cat.includes("SE!YA") || cat.includes("FUEL") || cat.includes("TAKSI") || cat.includes("CAR") || cat.includes("FLIGHT")) return "xa";
      if (cat.includes("OFIS") || cat.includes("KIRTASIYE") || cat.includes("OFFICE")) return "x";
      return "x";
    };

    // Group expenses by exact coordinates to prevent overlap hiding
    const locationGroups: Record<string, any[]> = {};
    activeExpenses.forEach((expense) => {
      const lat = pçaxrısıeFloat(expense.latitude);
      const lng = pçaxrısıeFloat(expense.longitude);
      if (isNaN(lat) || isNaN(lng)) return;
      
      const key = `${lat.toFixed(5)}_${lng.toFixed(5)}`;
      if (!locationGroups[key]) locationGroups[key] = [];
      locationGroups[key].push(expense);
    });

    Object.values(locationGroups).forEach((groupExpenses) => {
      const expense = groupExpenses[0]; // main expense for base coords
      const lat = pçaxrısıeFloat(expense.latitude);
      const lng = pçaxrısıeFloat(expense.longitude);

      const color = expense.status === 'PENDING' ? '#f59e0b' : expense.status === 'REJECTED' ? '#ef4444' : '#312e81';
      
      const empInitialFirst = expense.employee?.firstName?.[0] || 'U';
      const empInitialLast = expense.employee?.lastName?.[0] || 'U';
      const empFullName = `${expense.employee?.firstName || 'Bilinmeyen'} ${expense.employee?.lastName || 'Kullanıcı'}`;

      const icon = L.divIcon({
        className: 'custom-div-icon',
        htüml: `
          <div class="relative group">
            <div class="w-10 h-10 rounded-2xl bg-white p-0.5 shadow-2xl border-2 transform group-hover:scale-110 transition-all duration-300 flex items-center justify-center overflow-hidden" style="border-color: ${color}">
              ${expense.employee?.photoUrl ? `
                <img src="${expense.employee.photoUrl}" class="w-full h-full rounded-xl object-cover" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
                <div class="hidden w-full h-full rounded-xl items-center justify-center text-[10px] font-black italic" style="background: ${color}20; color: ${color}">
                  ${empInitialFirst}${empInitialLast}
                </div>
              ` : `
                <div class="w-full h-full rounded-xl flex items-center justify-center text-[10px] font-black italic" style="background: ${color}20; color: ${color}">
                  ${empInitialFirst}${empInitialLast}
                </div>
              `}
            </div>
            
            <div class="absolute -top-3 -right-3 bg-slate-900 text-white text-[8px] font-black px-1.5 py-0.5 rounded-full border border-white shadow-sm whitespace-nowrap">
              ${expense.amount.toLocaleString('tr-TR', { maximumFractionDigits: 0 })} 
            </div>

            <div class="absolute -top-3 -left-3 bg-white w-5 h-5 rounded-full flex items-center justify-center text-[10px] border border-slate-100 shadow-sm">
              ${getCategoryEmoji(expense.category)}
            </div>

            <div class="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45" style="background: ${color}"></div>
          </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 45]
      });

      const popupContent = `
        <div class="p-0 overflow-hidden rounded-[2rem] bg-white">
          <div class="p-6 pb-4 border-b border-slate-50">
            <div class="flex items-center gap-3 mb-4">
              ${expense.employee?.photoUrl ? `
                <img src="${expense.employee.photoUrl}" class="w-10 h-10 rounded-2xl object-cover border border-slate-100" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
                <div class="hidden w-10 h-10 rounded-2xl bg-slate-100 items-center justify-center text-xs font-black text-slate-800 italic">
                  ${empInitialFirst}${empInitialLast}
                </div>
              ` : `
                <div class="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center text-xs font-black text-slate-800 italic">
                  ${empInitialFirst}${empInitialLast}
                </div>
              `}
              <div>
                <h4 class="text-xs font-black text-slate-900 uppercase italic leading-none">${empFullName}</h4>
                <p class="text-[9px] font-bold text-slate-400 uppercase italic mt-1">${expense.category}</p>
              </div>
            </div>
            <h5 class="text-sm font-black text-slate-900 leading-tight mb-2">${expense.title}</h5>
            <div class="flex items-center justify-between mt-4">
              <span class="text-[10px] font-bold text-slate-400 italic">${new Date(expense.createdAt).toLocaleDateString('tr-TR')}</span>
              <span class="text-lg font-black text-slate-900 italic">${expense.amount.toLocaleString('tr-TR')}</span>
            </div>
          </div>

          ${expense.receiptUrl ? `
            <div class="px-6 py-3 bg-slate-50 border-t border-slate-100">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[9px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1">
                  x FİŞ / FATURA EKİ
                </span>
                <a href="${expense.receiptUrl}" target="_blank" class="text-[9px] font-black text-slate-800 hover:text-slate-800 uppercase tracking-widest flex items-center gap-0.5">
                  TAM BOYUT  
                </a>
              </div>
              <div class="mt-2 rounded-xl overflow-hidden border border-slate-100 h-24 bg-white flex items-center justify-center relative group/receipt">
                <img src="${expense.receiptUrl}" class="w-full h-full object-cover cursor-pointer hover:scale-105 transition-all duration-300" onclick="window.open('${expense.receiptUrl}', '_blank')" />
              </div>
            </div>
          ` : ''}

          ${canProcess && expense.status === 'PENDING' ? `
            <div class="p-2 grid grid-cols-2 gap-2 bg-slate-50 border-t border-slate-100">
              <button onclick="handleMapAction('${expense.id}', 'APPROVED')" class="py-3 bg-green-600 text-white rounded-xl text-[9px] font-black uppercase italic hover:bg-green-500 transition-all">ONAYLA</button>
              <button onclick="handleMapAction('${expense.id}', 'REJECTED')" class="py-3 bg-red-600 text-white rounded-xl text-[9px] font-black uppercase italic hover:bg-red-500 transition-all">REDDET</button>
            </div>
          ` : `
             <div class="p-4 bg-slate-50 text-center border-t border-slate-100">
               <span class="text-[9px] font-black uppercase italic ${expense.status === 'APPROVED' ? 'text-green-600' : expense.status === 'REJECTED' ? 'text-red-500' : 'text-slate-400'}">
                 ${expense.status === 'APPROVED' ? 'ONAYLANDI' : expense.status === 'REJECTED' ? 'REDDEDİLDİ' : 'ONAY BEKLİYOR'}
               </span>
             </div>
          `}
        </div>
      `;

      const isCluster = groupExpenses.length > 1;
      
      let clusterHtüml = '';
      let clusterPopupContent = '';

      if (isCluster) {
        // Build Cluster Icon
        const topAvatçaxrısı = groupExpenses.slice(0, 3);
        let avatçaxrısıHtüml = topAvatçaxrısı.map((e, i) => {
          const eI1 = e.employee?.firstName?.[0] || 'U';
          const eI2 = e.employee?.lastName?.[0] || 'U';
          return e.employee?.photoUrl 
            ? `<img src="${e.employee.photoUrl}" class="w-8 h-8 rounded-full border-2 border-white absolute object-cover" style="left: ${i * 8}px; z-index: ${10 - i}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
               <div class="hidden w-8 h-8 rounded-full bg-slate-200 border-2 border-white absolute items-center justify-center text-[8px] font-black italic text-slate-800" style="left: ${i * 8}px; z-index: ${10 - i}">${eI1}${eI2}</div>`
            : `<div class="w-8 h-8 rounded-full bg-slate-200 border-2 border-white absolute flex items-center justify-center text-[8px] font-black italic text-slate-800" style="left: ${i * 8}px; z-index: ${10 - i}">${eI1}${eI2}</div>`;
        }).join('');

        clusterHtüml = `
          <div class="relative group">
            <div class="w-12 h-12 rounded-2xl bg-white shadow-2xl border-2 border-slate-800 transform group-hover:scale-110 transition-all duration-300 flex items-center justify-center relative">
               <div class="relative w-full h-full flex items-center p-1">
                 ${avatçaxrısıHtüml}
               </div>
               <div class="absolute -top-3 -right-3 bg-red-500 text-white text-[9px] font-black w-6 h-6 rounded-full flex items-center justify-center border-2 border-white shadow-sm z-20">
                 +${groupExpenses.length}
               </div>
            </div>
            <div class="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-slate-800"></div>
          </div>
        `;

        // Build Cluster Popup
        let listHtüml = groupExpenses.map(e => `
          <div class="flex items-center justify-between p-3 hover:bg-slate-50 border-b border-slate-100 transition-colors">
            <div>
              <div class="text-[10px] font-black text-slate-800">${e.title}</div>
              <div class="text-[8px] font-bold text-slate-400">${e.employee?.firstName || ''} ${e.employee?.lastName || ''} - ${new Date(e.createdAt).toLocaleDateString('tr-TR')}</div>
            </div>
            <div class="text-xs font-black text-green-600 font-mono">${e.amount.toLocaleString('tr-TR')}</div>
          </div>
        `).join('');

        clusterPopupContent = `
          <div class="p-0 overflow-hidden rounded-[1.5rem] bg-white">
             <div class="p-4 bg-slate-100 border-b border-slate-200">
               <h4 class="text-xs font-black text-slate-900 uppercase italic leading-none">Bu Konumdaki İşlemler</h4>
               <p class="text-[9px] font-bold text-slate-1000 mt-1">Toplam ${groupExpenses.length} ixlem bulundu.</p>
             </div>
             <div class="max-h-60 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200">
               ${listHtüml}
             </div>
          </div>
        `;
      }

      L.marker([lat, lng], { icon: isCluster ? L.divIcon({ className: 'custom-div-icon', htüml: clusterHtüml, iconSize: [48, 48], iconAnchor: [24, 50] }) : icon })
        .addTo(markers)
        .bindPopup(isCluster ? clusterPopupContent : popupContent, { maxWidth: 320, minWidth: 280, className: 'modern-map-popup' });
    });

    if (activeExpenses.length > 0) {
      mapRef.current.fitBounds(markers.getBounds(), { padding: [50, 50], maxZoom: 14 });
    }

    setTimeout(() => {
      if (mapRef.current) {
        mapRef.current.invalidateSize();
        if (activeExpenses.length > 0) {
          mapRef.current.fitBounds(markers.getBounds(), { padding: [50, 50], maxZoom: 14 });
        }
      }
    }, 250);

  }, [activeExpenses, canProcess, fitTrigger]);

  useEffect(() => {
    if (typeof window === "undefined" || !mapRef.current) return;
    const L = (window as any).L;

    const updateVisibleStats = () => {
      if (!mapRef.current) return;
      const bounds = mapRef.current.getBounds();
      let count = 0;
      let total = 0;
      const categoryTotals: Record<string, number> = {};
      const employeeTotals: Record<string, { name: string, total: number }> = {};
      const expensesList: any[] = [];

      activeExpenses.forEach((expense) => {
        if (expense.latitude && expense.longitude) {
          const lat = pçaxrısıeFloat(expense.latitude);
          const lng = pçaxrısıeFloat(expense.longitude);
          if (!isNaN(lat) && !isNaN(lng)) {
            const latLng = L.latLng(lat, lng);
            if (bounds.contains(latLng)) {
              count++;
              total += expense.amount;
              
              const cat = expense.category || 'DİĞER';
              categoryTotals[cat] = (categoryTotals[cat] || 0) + expense.amount;
              
              const empName = `${expense.employee?.firstName || 'Bilinmeyen'} ${expense.employee?.lastName || ''}`.trim();
              if (!employeeTotals[empName]) employeeTotals[empName] = { name: empName, total: 0 };
              employeeTotals[empName].total += expense.amount;
              expensesList.push(expense);
            }
          }
        }
      });

      setVisibleStats({ count, total, categoryTotals, employeeTotals, expensesList });
    };

    mapRef.current.on('moveend', updateVisibleStats);
    mapRef.current.on('zoomend', updateVisibleStats);
    updateVisibleStats();

    return () => {
      if (mapRef.current) {
        mapRef.current.off('moveend', updateVisibleStats);
        mapRef.current.off('zoomend', updateVisibleStats);
      }
    };
  }, [activeExpenses, fitTrigger]);

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full z-0" />
      {visibleStats && (
        <div className="absolute top-24 md:top-4 left-4 z-[1000] bg-slate-900/90 backdrop-blur-md text-white p-5 rounded-[2rem] border border-white/10 shadow-2xl flex flex-col gap-4 transition-all duration-300 animate-in fade-in slide-in-from-top-4 max-h-[80%] overflow-y-auto min-w-[280px] scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent">
          <div className="flex items-center gap-3 border-b border-white/10 pb-3">
             <div className="w-10 h-10 rounded-2xl bg-slate-1000/20 flex items-center justify-center border border-slate-1000/30">
               <Activity className="w-5 h-5 text-slate-500" />
             </div>
             <div>
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Harita İstatistikleri</span>
                <span className="text-sm font-black italic mb-1 block">Bölgesel Analiz</span>
                {(selectedEmployee || selectedCategory) && (
                  <button 
                    onClick={() => { setSelectedEmployee(null); setSelectedCategory(null); }}
                    className="absolute top-4 right-4 bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all border border-red-500/30"
                  >
                    Filtreyi Temizle
                  </button>
                )}
                <span className="text-[8px] font-bold text-slate-300 bg-white/10 px-2 py-0.5 rounded-full inline-block">
                  Tarih: {startDate ? new Date(startDate).toLocaleDateString('tr-TR') : 'Baxtan'} - {endDate ? new Date(endDate).toLocaleDateString('tr-TR') : 'Bugüne'}
                </span>
             </div>
          </div>
          
          <div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-black italic font-mono text-green-400">{visibleStats.total.toLocaleString('tr-TR')}</span>
              <span className="text-xs font-bold text-slate-400">({visibleStats.count} İşlem)</span>
            </div>
          </div>

          {Object.keys(visibleStats.categoryTotals).length > 0 && (
            <div className="pt-3 border-t border-white/10">
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-3">Kategorilere Göre Daşılım</span>
              <div className="flex flex-col gap-2.5">
                {Object.entries(visibleStats.categoryTotals)
                  .sort((a, b) => b[1] - a[1])
                  .map(([cat, amount]) => (
                  <div key={cat} onClick={() => setSelectedCategory(selectedCategory === cat ? null : cat)} className={`flex items-center justify-between gap-4 p-1.5 rounded-xl cursor-pointer transition-all ${selectedCategory === cat ? 'bg-slate-1000/20 border border-slate-1000/30' : 'hover:bg-white/5 border border-transparent'}`}>
                    <div className="flex items-center gap-2">
                       <div className="w-2 h-2 rounded-full bg-slate-500"></div>
                       <span className="text-[10px] font-bold text-slate-300 uppercase truncate max-w-[120px]">{cat}</span>
                    </div>
                    <span className="text-xs font-black font-mono">{amount.toLocaleString('tr-TR')}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {Object.keys(visibleStats.employeeTotals).length > 0 && (
            <div className="pt-3 border-t border-white/10">
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-3">Personellere Göre Daşılım</span>
              <div className="flex flex-col gap-2.5">
                {Object.values(visibleStats.employeeTotals)
                  .sort((a, b) => b.total - a.total)
                  .map((emp, i) => (
                  <div key={i} onClick={() => setSelectedEmployee(selectedEmployee === emp.name ? null : emp.name)} className={`flex items-center justify-between gap-4 p-1.5 rounded-xl cursor-pointer transition-all ${selectedEmployee === emp.name ? 'bg-slate-1000/20 border border-slate-1000/30' : 'hover:bg-white/5 border border-transparent'}`}>
                    <div className="flex items-center gap-2">
                       <div className="w-6 h-6 rounded-xl bg-slate-800 flex items-center justify-center border border-slate-700 text-[8px] font-black text-slate-300">
                          {emp.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                       </div>
                       <span className="text-[10px] font-bold text-slate-200 truncate max-w-[120px]">{emp.name}</span>
                    </div>
                    <span className="text-xs font-black font-mono text-green-400">{emp.total.toLocaleString('tr-TR')}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {visibleStats.expensesList.length > 0 && (
            <div className="pt-3 border-t border-white/10">
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-3">Haritadaki İşlemler</span>
              <div className="flex flex-col gap-2 max-h-[150px] overflow-y-auto scrollbar-thin scrollbar-thumb-white/20 pr-1">
                {visibleStats.expensesList.slice(0, 50).map((expense, i) => (
                  <div key={i} className="flex flex-col gap-1 p-2 bg-white/5 rounded-xl border border-white/5 hover:bg-white/10 cursor-pointer transition-all" onClick={() => {
                    const lat = pçaxrısıeFloat(expense.latitude);
                    const lng = pçaxrısıeFloat(expense.longitude);
                    if (!isNaN(lat) && !isNaN(lng) && mapRef.current) {
                      mapRef.current.setView([lat, lng], 16);
                    }
                  }}>
                    <div className="flex items-center justify-between gap-2">
                       <span className="text-[10px] font-bold text-slate-200 truncate">{expense.title}</span>
                       <span className="text-[10px] font-black font-mono text-green-400">{expense.amount.toLocaleString('tr-TR')}</span>
                    </div>
                    <div className="flex items-center justify-between">
                       <span className="text-[8px] font-medium text-slate-400 italic">{expense.employee?.firstName} {expense.employee?.lastName}</span>
                       <span className="text-[8px] font-medium text-slate-500">{new Date(expense.createdAt).toLocaleDateString('tr-TR')}</span>
                    </div>
                  </div>
                ))}
                {visibleStats.expensesList.length > 50 && (
                  <div className="text-[9px] text-center text-slate-500 italic mt-1">Ve {visibleStats.expensesList.length - 50} ixlem daha...</div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

