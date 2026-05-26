"use client";

import { useEffect, useState, useRef } from "react";
import { Map as MapIcon, Loader2, Navigation, Calendar, CheckCircle2 } from "lucide-react";
import { clsx } from "clsx";
import Script from "next/script";
import { Lead } from "../../types";

interface CRMMapViewProps {
  leads: Lead[];
  focusCoord?: { lat: number, lng: number, id: string } | null;
}

export default function CRMMapView({ leads, focusCoord }: CRMMapViewProps) {
  const [mapLoaded, setMapLoaded] = useState(false);
  useEffect(() => {
    if (typeof window !== 'undefined' && (window as any).L) {
      setMapLoaded(true);
    }
  }, []);
  const [filter, setFilter] = useState<'ALL' | 'VISITED' | 'PLANNING' | 'NONE'>('ALL');

  const filteredLeads = leads.filter(l => {
    const hasCoord = l.latitude && l.longitude;
    if (!hasCoord) return false;
    
    if (filter === 'VISITED') return l.lastVisitAt;
    if (filter === 'PLANNING') return l.nextVisitAt && !l.lastVisitAt;
    if (filter === 'NONE') return !l.lastVisitAt && !l.nextVisitAt;
    return true;
  });

  return (
    <div className="bg-white dark:bg-slate-900 rounded-[3rem] border border-gray-100 dark:border-white/5 shadow-sm overflow-hidden relative flex flex-col">
      <Script 
        src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" 
        strategy="afterInteractive"
        onLoad={() => setMapLoaded(true)}
      />
      <link 
        rel="stylesheet" 
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" 
      />

      <div className="p-8 border-b border-gray-100 dark:border-white/5 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h3 className="text-xl font-black italic flex items-center gap-2 uppercase tracking-tighter">
            <MapIcon className="w-6 h-6 text-indigo-500" /> Saha Hakimiyet Haritası
          </h3>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Ziyaret edilen ve planlanan noktaların coğrafi dağılımı</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'ALL', label: 'TÜMÜ', color: 'bg-slate-600' },
            { id: 'VISITED', label: 'ZİYARET EDİLEN', color: 'bg-emerald-500' },
            { id: 'PLANNING', label: 'PLANLANAN', color: 'bg-indigo-600' },
            { id: 'NONE', label: 'BEKLEYEN', color: 'bg-amber-500' },
          ].map(f => (
            <button 
              key={f.id}
              onClick={() => setFilter(f.id as any)}
              className={clsx(
                "px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all border",
                filter === f.id ? "bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-600/20" : "bg-gray-50 dark:bg-white/5 text-slate-400 border-gray-100 dark:border-white/5 hover:border-indigo-500"
              )}
            >
              <div className="flex items-center gap-2">
                <div className={clsx("w-2 h-2 rounded-full", f.color)}></div>
                {f.label}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="h-[500px] relative">
        {!mapLoaded ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-300 gap-4 bg-gray-50 dark:bg-white/2">
            <Loader2 className="w-12 h-12 animate-spin text-indigo-500" />
            <p className="font-black text-[10px] uppercase tracking-[0.3em]">HARİTA SİSTEMİ BAŞLATILIYOR...</p>
          </div>
        ) : filteredLeads.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-300 gap-4 bg-gray-50 dark:bg-white/2">
            <MapIcon className="w-16 h-16 opacity-20" />
            <p className="font-black text-[10px] uppercase tracking-[0.3em]">GÖSTERİLECEK KONUM VERİSİ BULUNAMADI</p>
          </div>
        ) : (
          <LeafletMapContainer leads={filteredLeads} focusCoord={focusCoord} />
        )}
      </div>

      <div className="p-4 bg-gray-50/50 dark:bg-white/2 border-t border-gray-100 dark:border-white/5 flex justify-between items-center">
         <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest italic">Anlık Saha Verisi • {filteredLeads.length} Nokta İşaretlendi</span>
         <div className="flex gap-4">
            <div className="flex items-center gap-2">
               <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
               <span className="text-[9px] font-bold text-slate-500 uppercase">Tamamlandı</span>
            </div>
            <div className="flex items-center gap-2">
               <div className="w-2 h-2 rounded-full bg-indigo-600"></div>
               <span className="text-[9px] font-bold text-slate-500 uppercase">Planlı</span>
            </div>
         </div>
      </div>
    </div>
  );
}

function LeafletMapContainer({ leads, focusCoord }: { leads: Lead[], focusCoord?: { lat: number, lng: number, id: string } | null }) {
  const mapRef = useRef<any>(null);
  const markerGroupRef = useRef<any>(null);

  useEffect(() => {
    if (mapRef.current && focusCoord) {
       mapRef.current.setView([focusCoord.lat, focusCoord.lng], 15, { animate: true });
       // Optional: open popup automatically
       markerGroupRef.current.eachLayer((layer: any) => {
         if (layer.options.leadId === focusCoord.id) {
           layer.openPopup();
         }
       });
    }
  }, [focusCoord]);

  useEffect(() => {
    if (typeof window === "undefined" || !(window as any).L) return;
    const L = (window as any).L;

    if (!mapRef.current) {
      mapRef.current = L.map("crm-map-container", {
        center: [41.0082, 28.9784],
        zoom: 11,
        zoomControl: false,
        attributionControl: false
      });

      // Dark style or Google Hybrid style
      L.tileLayer('https://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
        maxZoom: 20,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
      }).addTo(mapRef.current);

      L.control.zoom({ position: 'bottomright' }).addTo(mapRef.current);
      markerGroupRef.current = L.featureGroup().addTo(mapRef.current);
    }

    const markers = markerGroupRef.current;
    markers.clearLayers();

    leads.forEach((lead) => {
      const color = lead.lastVisitAt ? '#10b981' : lead.nextVisitAt ? '#4f46e5' : '#f59e0b';
      const iconType = lead.lastVisitAt ? 'check' : lead.nextVisitAt ? 'clock' : 'alert';
      
      const icon = L.divIcon({
        className: 'custom-crm-icon',
        html: `
          <div class="relative group">
            <div class="w-12 h-12 rounded-full bg-white dark:bg-slate-900 p-1 shadow-2xl border-4 transform hover:scale-125 transition-all duration-300 flex items-center justify-center overflow-hidden" style="border-color: ${color}">
              <div class="w-full h-full rounded-full flex flex-col items-center justify-center" style="background: ${color}20; color: ${color}">
                <span class="text-[8px] font-black leading-none">${lead.companyName.substring(0, 2).toUpperCase()}</span>
              </div>
            </div>
            <div class="absolute -bottom-1 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45" style="background: ${color}"></div>
          </div>
        `,
        iconSize: [48, 48],
        iconAnchor: [24, 50]
      });

      const popupContent = `
        <div class="p-0 overflow-hidden rounded-[2rem] bg-white dark:bg-slate-900 border border-white/10 shadow-2xl min-w-[240px]">
          <div class="p-6 bg-slate-900 text-white">
            <p class="text-[8px] font-black text-indigo-400 uppercase tracking-widest mb-1 italic">MÜŞTERİ KARTI</p>
            <h4 class="text-lg font-black italic uppercase tracking-tighter leading-tight">${lead.companyName}</h4>
            <div class="flex items-center gap-2 mt-4 opacity-70">
              <span class="text-[9px] font-bold uppercase tracking-widest">${lead.contactPerson}</span>
            </div>
          </div>
          <div class="p-6 space-y-4">
            <div class="grid grid-cols-2 gap-4">
              <div class="space-y-1">
                 <p class="text-[8px] font-black text-slate-400 uppercase italic">SON ZİYARET</p>
                 <p class="text-[10px] font-black italic text-emerald-500">${lead.lastVisitAt ? new Date(lead.lastVisitAt).toLocaleDateString('tr-TR') : 'YOK'}</p>
              </div>
              <div class="space-y-1 text-right">
                 <p class="text-[8px] font-black text-slate-400 uppercase italic">PLANLANAN</p>
                 <p class="text-[10px] font-black italic text-indigo-600">${lead.nextVisitAt ? new Date(lead.nextVisitAt).toLocaleDateString('tr-TR') : 'YOK'}</p>
              </div>
            </div>
            <div class="p-3 bg-slate-50 dark:bg-white/5 rounded-2xl">
               <p class="text-[8px] font-black text-slate-400 uppercase italic mb-1">DURUM</p>
               <div class="flex items-center justify-between">
                  <span class="text-[10px] font-black uppercase italic">${lead.status}</span>
                  <span class="text-[11px] font-black text-indigo-500 italic">₺${lead.potentialValue.toLocaleString('tr-TR')}</span>
               </div>
            </div>
            <a href="/panel/crm/customers/${lead.id}" class="block w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-black text-center uppercase italic transition-all shadow-lg shadow-indigo-600/20">DETAYLARI GÖR</a>
          </div>
        </div>
      `;

      L.marker([lead.latitude, lead.longitude], { icon, leadId: lead.id } as any)
        .addTo(markers)
        .bindPopup(popupContent, { maxWidth: 300, minWidth: 250, className: 'modern-crm-popup' });
    });

    if (leads.length > 0) {
      mapRef.current.fitBounds(markers.getBounds(), { padding: [50, 50], maxZoom: 12 });
    }

  }, [leads]);

  return <div id="crm-map-container" className="w-full h-full" />;
}

