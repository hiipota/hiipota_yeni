"use client";

import { useEffect, useState, useRef } from "react";
import { Map as MapIcon, Loader2 } from "lucide-react";
import { clsx } from "clsx";
import Script from "next/script";

interface ExpensesMapViewProps {
  expenses: any[];
  mapLoaded: boolean;
  setMapLoaded: (loaded: boolean) => void;
  mapStatusFilter: string;
  setMapStatusFilter: (status: string) => void;
  mapDaysFilter: string;
  setMapDaysFilter: (days: string) => void;
  mapFitTrigger: number;
  setMapFitTrigger: React.Dispatch<React.SetStateAction<number>>;
  handleAction: (id: string, status: string) => Promise<void>;
  isAdmin: boolean;
  isResponsible: boolean;
  getApproverNames: () => string;
}

export default function ExpensesMapView({
  expenses,
  mapLoaded,
  setMapLoaded,
  mapStatusFilter,
  setMapStatusFilter,
  mapDaysFilter,
  setMapDaysFilter,
  mapFitTrigger,
  setMapFitTrigger,
  handleAction,
  isAdmin,
  isResponsible,
  getApproverNames
}: ExpensesMapViewProps) {
  useEffect(() => {
    if (typeof window !== 'undefined' && (window as any).L) {
      setMapLoaded(true);
    }
  }, [setMapLoaded]);
  
  const filteredMapExpenses = expenses.filter(e => {
    const hasCoord = e.latitude && e.longitude;
    const matchesStatus = mapStatusFilter === "ALL" || e.status === mapStatusFilter;
    
    if (mapDaysFilter !== "ALL") {
      const days = parseInt(mapDaysFilter);
      const limitDate = new Date();
      limitDate.setDate(limitDate.getDate() - days);
      const expDate = new Date(e.createdAt);
      if (expDate < limitDate) return false;
    }

    return hasCoord && matchesStatus;
  });

  return (
    <div id="expense-map-section" className="bg-white rounded-[3.5rem] border border-slate-100 shadow-xl overflow-hidden relative scroll-mt-20">
      <Script 
        src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" 
        strategy="afterInteractive"
        onLoad={() => setMapLoaded(true)}
      />
      <link 
        rel="stylesheet" 
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" 
      />

      <div className="p-6 lg:p-8 border-b border-slate-50 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex flex-col lg:flex-row lg:items-center gap-6">
          <div>
            <h3 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <MapIcon className="w-6 h-6 text-emerald-600" />
              Harcama Lokasyon Haritası
            </h3>
            <p className="text-slate-400 font-medium text-xs mt-1">Filtrelere göre harcamaların saha dağılımı</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "PENDING", label: "Onay Bekleyenler", color: "bg-amber-400", shadow: "shadow-[0_0_8px_rgba(245,158,11,0.4)]", bgColor: "bg-amber-50", borderColor: "border-amber-200" },
              { id: "REJECTED", label: "Reddedilenler", color: "bg-red-500", shadow: "shadow-[0_0_8px_rgba(239,68,68,0.4)]", bgColor: "bg-red-50", borderColor: "border-red-200" },
              { id: "APPROVED", label: "Onaylananlar", color: "bg-indigo-900", shadow: "shadow-[0_0_8px_rgba(49,46,129,0.4)]", bgColor: "bg-indigo-50", borderColor: "border-indigo-200" }
            ].map(f => (
              <button 
                key={f.id}
                onClick={() => { setMapStatusFilter(f.id); setMapFitTrigger(t => t + 1); }}
                className={clsx(
                  "flex items-center gap-2 px-3 py-2 rounded-xl border transition-all",
                  mapStatusFilter === f.id ? `${f.bgColor} ${f.borderColor} shadow-sm` : "bg-white border-slate-100 hover:border-slate-300"
                )}
              >
                <div className={clsx("w-3 h-3 rounded-full", f.color, f.shadow)}></div>
                <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">{f.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-3 bg-slate-900 text-white rounded-xl text-[10px] font-black shadow-lg shadow-slate-900/20 whitespace-nowrap">
            {filteredMapExpenses.length} LOKASYON BULUNDU
          </div>

          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200">
             <select 
               value={mapDaysFilter}
               onChange={(e) => { setMapDaysFilter(e.target.value); setMapFitTrigger(t => t + 1); }}
               className="bg-transparent text-[10px] font-black uppercase tracking-widest px-3 py-1.5 outline-none cursor-pointer"
             >
               <option value="7">Son 7 Gün</option>
               <option value="30">Son 30 Gün</option>
               <option value="90">Son 90 Gün</option>
               <option value="ALL">Tümü</option>
             </select>
          </div>

          <button 
            onClick={() => { setMapStatusFilter("ALL"); setMapFitTrigger(t => t + 1); }}
            className="px-5 py-3 bg-white border-2 border-slate-100 hover:border-emerald-500 hover:text-emerald-600 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-sm"
          >
            TÜMÜNÜ GÖSTER
          </button>
        </div>
      </div>

      <div className="h-[600px] bg-slate-50 relative group">
        {!mapLoaded ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-300 gap-4">
            <Loader2 className="w-12 h-12 animate-spin" />
            <p className="font-black text-xs uppercase tracking-widest">HARİTA YÜKLENİYOR...</p>
          </div>
        ) : filteredMapExpenses.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-300 gap-4">
            <MapIcon className="w-16 h-16 opacity-20" />
            <p className="font-black text-xs uppercase tracking-widest">GÖSTERİLECEK KONUM VERİSİ YOK</p>
          </div>
        ) : (
          <LeafletMapContainer 
            expenses={filteredMapExpenses} 
            onAction={handleAction}
            canProcess={isAdmin || isResponsible}
            approverNames={getApproverNames()}
            fitTrigger={mapFitTrigger}
          />
        )}
      </div>
    </div>
  );
}

function LeafletMapContainer({ expenses, onAction, canProcess, approverNames, fitTrigger }: { expenses: any[], onAction?: (id: string, status: string) => void, canProcess?: boolean, approverNames?: string, fitTrigger?: number }) {
  const mapRef = useRef<any>(null);
  const markerGroupRef = useRef<any>(null);
  const polylineGroupRef = useRef<any>(null);
  const [visibleStats, setVisibleStats] = useState<{ count: number; total: number } | null>(null);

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
    if (typeof window === "undefined" || !(window as any).L) return;
    const L = (window as any).L;

    if (!mapRef.current) {
      mapRef.current = L.map("leaflet-container", {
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

    // Rota Çizgileri (Polyline) Oluşturma
    // Masrafları çalışan ID'si ve masraf tarihine (YYYY-MM-DD) göre gruplayalım
    const routeGroups: { [key: string]: any[] } = {};
    expenses.forEach((expense) => {
      if (expense.latitude && expense.longitude && expense.employeeId) {
        const dateStr = new Date(expense.expenseDate || expense.createdAt).toISOString().split('T')[0];
        const groupKey = `${expense.employeeId}_${dateStr}`;
        if (!routeGroups[groupKey]) {
          routeGroups[groupKey] = [];
        }
        routeGroups[groupKey].push(expense);
      }
    });

    // Her grup için masrafları tarihe göre sıralayıp kesikli çizgiler çizelim
    Object.keys(routeGroups).forEach((key) => {
      const groupExpenses = routeGroups[key];
      groupExpenses.sort((a, b) => new Date(a.expenseDate || a.createdAt).getTime() - new Date(b.expenseDate || b.createdAt).getTime());
      
      if (groupExpenses.length > 1) {
        const latLngs = groupExpenses.map(e => [e.latitude, e.longitude]);
        L.polyline(latLngs, {
          color: '#6366f1', // Indigo-500
          weight: 3,
          opacity: 0.6,
          dashArray: '8, 8',
          lineJoin: 'round'
        }).addTo(polylines);
      }
    });

    const getCategoryEmoji = (category: string) => {
      const cat = (category || "").toUpperCase();
      if (cat.includes("YEMEK") || cat.includes("GIDA") || cat.includes("RESTORAN") || cat.includes("MEAL")) return "🍔";
      if (cat.includes("KONAKLAMA") || cat.includes("OTEL") || cat.includes("HOTEL") || cat.includes("STAY")) return "🏨";
      if (cat.includes("ULASIM") || cat.includes("YOL") || cat.includes("SEYA") || cat.includes("FUEL") || cat.includes("TAKSI") || cat.includes("CAR") || cat.includes("FLIGHT")) return "🚗";
      if (cat.includes("OFIS") || cat.includes("KIRTASIYE") || cat.includes("OFFICE")) return "📁";
      return "📝";
    };

    expenses.forEach((expense) => {
      const color = expense.status === 'PENDING' ? '#f59e0b' : expense.status === 'REJECTED' ? '#ef4444' : '#312e81';
      
      const icon = L.divIcon({
        className: 'custom-div-icon',
        html: `
          <div class="relative group">
            <div class="w-10 h-10 rounded-2xl bg-white p-0.5 shadow-2xl border-2 transform group-hover:scale-110 transition-all duration-300 flex items-center justify-center overflow-hidden" style="border-color: ${color}">
              ${expense.employee?.photoUrl ? `
                <img src="${expense.employee.photoUrl}" class="w-full h-full rounded-xl object-cover" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
                <div class="hidden w-full h-full rounded-xl items-center justify-center text-[10px] font-black italic" style="background: ${color}20; color: ${color}">
                  ${expense.employee?.firstName[0]}${expense.employee?.lastName[0]}
                </div>
              ` : `
                <div class="w-full h-full rounded-xl flex items-center justify-center text-[10px] font-black italic" style="background: ${color}20; color: ${color}">
                  ${expense.employee?.firstName[0]}${expense.employee?.lastName[0]}
                </div>
              `}
            </div>
            
            <!-- Tutar Rozeti (Sağ Üst) -->
            <div class="absolute -top-3 -right-3 bg-slate-900 text-white text-[8px] font-black px-1.5 py-0.5 rounded-full border border-white shadow-sm whitespace-nowrap">
              ${expense.amount.toLocaleString('tr-TR', { maximumFractionDigits: 0 })} ₺
            </div>

            <!-- Kategori Rozeti (Sol Üst) -->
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
                <div class="hidden w-10 h-10 rounded-2xl bg-indigo-50 items-center justify-center text-xs font-black text-indigo-600 italic">
                  ${expense.employee?.firstName[0]}${expense.employee?.lastName[0]}
                </div>
              ` : `
                <div class="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-xs font-black text-indigo-600 italic">
                  ${expense.employee?.firstName[0]}${expense.employee?.lastName[0]}
                </div>
              `}
              <div>
                <h4 class="text-xs font-black text-slate-900 uppercase italic leading-none">${expense.employee?.firstName} ${expense.employee?.lastName}</h4>
                <p class="text-[9px] font-bold text-slate-400 uppercase italic mt-1">${expense.category}</p>
              </div>
            </div>
            <h5 class="text-sm font-black text-slate-900 leading-tight mb-2">${expense.title}</h5>
            <div class="flex items-center justify-between mt-4">
              <span class="text-[10px] font-bold text-slate-400 italic">${new Date(expense.createdAt).toLocaleDateString('tr-TR')}</span>
              <span class="text-lg font-black text-slate-900 italic">₺${expense.amount.toLocaleString('tr-TR')}</span>
            </div>
          </div>

          <!-- Fiş / Fatura Önizlemesi (Öneri 1) -->
          ${expense.receiptUrl ? `
            <div class="px-6 py-3 bg-slate-50 border-t border-slate-100">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[9px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1">
                  📄 FİŞ / FATURA EKİ
                </span>
                <a href="${expense.receiptUrl}" target="_blank" class="text-[9px] font-black text-indigo-600 hover:text-indigo-800 uppercase tracking-widest flex items-center gap-0.5">
                  TAM BOYUT ↗
                </a>
              </div>
              <div class="mt-2 rounded-xl overflow-hidden border border-slate-100 h-24 bg-white flex items-center justify-center relative group/receipt">
                <img src="${expense.receiptUrl}" class="w-full h-full object-cover cursor-pointer hover:scale-105 transition-all duration-300" onclick="window.open('${expense.receiptUrl}', '_blank')" />
              </div>
            </div>
          ` : ''}

          ${canProcess && expense.status === 'PENDING' ? `
            <div class="p-2 grid grid-cols-2 gap-2 bg-slate-50 border-t border-slate-100">
              <button onclick="handleMapAction('${expense.id}', 'APPROVED')" class="py-3 bg-emerald-600 text-white rounded-xl text-[9px] font-black uppercase italic hover:bg-emerald-500 transition-all">ONAYLA</button>
              <button onclick="handleMapAction('${expense.id}', 'REJECTED')" class="py-3 bg-red-600 text-white rounded-xl text-[9px] font-black uppercase italic hover:bg-red-500 transition-all">REDDET</button>
            </div>
          ` : `
             <div class="p-4 bg-slate-50 text-center border-t border-slate-100">
               <span class="text-[9px] font-black uppercase italic ${expense.status === 'APPROVED' ? 'text-emerald-600' : expense.status === 'REJECTED' ? 'text-red-500' : 'text-slate-400'}">
                 ${expense.status === 'APPROVED' ? 'ONAYLANDI' : expense.status === 'REJECTED' ? 'REDDEDİLDİ' : 'ONAY BEKLİYOR'}
               </span>
             </div>
          `}
        </div>
      `;

      L.marker([expense.latitude, expense.longitude], { icon })
        .addTo(markers)
        .bindPopup(popupContent, { maxWidth: 300, minWidth: 250, className: 'modern-map-popup' });
    });

    if (expenses.length > 0) {
      mapRef.current.fitBounds(markers.getBounds(), { padding: [50, 50], maxZoom: 14 });
    }

  }, [expenses, canProcess, fitTrigger]);

  // Zoom ve Move olaylarını dinleyerek görünür alandaki istatistikleri güncelleme (Öneri 2)
  useEffect(() => {
    if (typeof window === "undefined" || !mapRef.current) return;
    const L = (window as any).L;

    const updateVisibleStats = () => {
      if (!mapRef.current) return;
      const bounds = mapRef.current.getBounds();
      let count = 0;
      let total = 0;

      expenses.forEach((expense) => {
        if (expense.latitude && expense.longitude) {
          const latLng = L.latLng(expense.latitude, expense.longitude);
          if (bounds.contains(latLng)) {
            count++;
            total += expense.amount;
          }
        }
      });

      setVisibleStats({ count, total });
    };

    mapRef.current.on('moveend', updateVisibleStats);
    mapRef.current.on('zoomend', updateVisibleStats);

    // İlk yüklemede ve expenses her değiştiğinde bir kere çalıştır
    updateVisibleStats();

    return () => {
      if (mapRef.current) {
        mapRef.current.off('moveend', updateVisibleStats);
        mapRef.current.off('zoomend', updateVisibleStats);
      }
    };
  }, [expenses, fitTrigger]);

  return (
    <div className="relative w-full h-full">
      <div id="leaflet-container" className="w-full h-full" />
      {visibleStats && (
        <div className="absolute top-4 left-4 z-[1000] bg-slate-900/90 backdrop-blur-md text-white p-4 rounded-2xl border border-white/10 shadow-2xl flex flex-col gap-1 transition-all duration-300 animate-in fade-in slide-in-from-top-4">
          <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest">Bölgesel Harcama Analizi</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-black italic font-mono">₺{visibleStats.total.toLocaleString('tr-TR')}</span>
            <span className="text-[10px] font-bold text-slate-300">({visibleStats.count} Masraf)</span>
          </div>
        </div>
      )}
    </div>
  );
}
