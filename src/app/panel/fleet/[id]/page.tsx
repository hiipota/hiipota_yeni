"use client";

import { useState, useEffect } from "react";
import { 
  Car, Shield, TrendingDown, Clock, ArrowLeft,
  FileText, Download, AlertTriangle, CheckCircle2,
  Calendar, Hash, Building2, User, Loader2,
  Activity, Wallet, Scale, BellRing, Settings2, Zap
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer 
} from "recharts";
import { clsx } from "clsx";

const mockFinanceData = [
  { month: "Ocak", amount: 12000 }, { month: "Şubat", amount: 15000 },
  { month: "Mart", amount: 8000 }, { month: "Nisan", amount: 18000 },
];

export default function VehicleDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [vehicle, setVehicle] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    fetch(`/api/fleet/${id}`)
      .then(r => r.json())
      .then(d => {
        setVehicle(d);
        setLoading(false);
      });
  }, [id]);

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
      <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
      <p className="text-[10px] font-black uppercase italic tracking-widest text-slate-400">Veriler Analiz Ediliyor...</p>
    </div>
  );

  if (!vehicle || vehicle.error) return <div className="p-20 text-center font-black uppercase italic text-slate-400">Araç bulunamadı.</div>;

  const detail = vehicle.vehicleDetail;

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="p-4 bg-white border-2 border-slate-100 rounded-2xl hover:border-indigo-600 transition-all text-slate-400">
             <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tighter italic uppercase flex items-center gap-3">
              {detail?.plate || vehicle.name}
              <span className={clsx(
                "px-4 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest border",
                detail?.riskLevel === "CRITICAL" ? "bg-rose-50 text-rose-600 border-rose-100" : "bg-emerald-50 text-emerald-600 border-emerald-100"
              )}>
                {detail?.riskLevel === "CRITICAL" ? "KRİTİK" : "UYUMLU"}
              </span>
            </h1>
            <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] ml-1">
              {vehicle.brand} {vehicle.model} - {vehicle.category}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
           <button className="p-4 bg-white border-2 border-slate-100 rounded-2xl hover:border-indigo-600 transition-all text-slate-400">
              <BellRing className="w-5 h-5" />
           </button>
           <button className="px-8 py-4 bg-indigo-600 text-white rounded-[2rem] font-black text-xs hover:bg-indigo-700 transition-all shadow-xl flex items-center gap-3 uppercase italic">
             <Download className="w-4 h-4" /> Rapor Al
           </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-100 rounded-[2rem] w-fit">
         <TabButton active={activeTab === "overview"} onClick={() => setActiveTab("overview")} label="Genel" icon={<Car className="w-4 h-4" />} />
         <TabButton active={activeTab === "finance"} onClick={() => setActiveTab("finance")} label="Hukuk & Finans" icon={<Wallet className="w-4 h-4" />} />
         <TabButton active={activeTab === "fuel"} onClick={() => setActiveTab("fuel")} label="Yakıt & Geçiş" icon={<Zap className="w-4 h-4" />} />
         <TabButton active={activeTab === "technical"} onClick={() => setActiveTab("technical")} label="Servis & Hasar" icon={<Settings2 className="w-4 h-4" />} />
         <TabButton active={activeTab === "tires"} onClick={() => setActiveTab("tires")} label="Ceza & Lastik" icon={<Shield className="w-4 h-4" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {activeTab === "overview" && (
            <div className="animate-in slide-in-from-left-4 duration-500 space-y-8">
               <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl grid grid-cols-2 md:grid-cols-3 gap-10">
                  <InfoItem icon={<Hash className="w-4 h-4" />} label="Plaka" value={detail?.plate} />
                  <InfoItem icon={<Building2 className="w-4 h-4" />} label="Marka/Model" value={`${vehicle.brand} ${vehicle.model}`} />
                  <InfoItem icon={<Activity className="w-4 h-4" />} label="Durum" value={vehicle.status} />
                  <InfoItem icon={<User className="w-4 h-4" />} label="Sorumlu" value={vehicle.employee ? `${vehicle.employee.firstName} ${vehicle.employee.lastName}` : "Yok"} />
                  <InfoItem icon={<Hash className="w-4 h-4" />} label="Motor No" value={detail?.motorNumber} />
                  <InfoItem icon={<TrendingDown className="w-4 h-4" />} label="Risk" value={detail?.riskLevel} isRisk />
               </div>
               <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl">
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic mb-8">Kullanım Bilgileri</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                     <StatusRow label="Mevcut KM" status={`${detail?.currentKm?.toLocaleString()} KM`} isText />
                     <StatusRow label="Son Bakım" status={detail?.lastServiceDate ? new Date(detail.lastServiceDate).toLocaleDateString() : "-"} isText />
                     <StatusRow label="Gelecek Bakım" status={detail?.nextServiceDate ? new Date(detail.nextServiceDate).toLocaleDateString() : "-"} isText />
                     <StatusRow label="Kiralama Durumu" status={detail?.leaseStatus} />
                  </div>
               </div>

                <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl">
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic mb-8">Zimmet & Tahsis Geçmişi</h3>
                  <div className="space-y-4">
                     {vehicle.assignments?.map((asn: any) => (
                        <div key={asn.id} className="flex items-center justify-between p-6 bg-slate-50/50 rounded-3xl border border-slate-100">
                           <div className="flex items-center gap-4">
                              <div className="p-3 bg-white rounded-2xl shadow-sm text-indigo-600"><User className="w-5 h-5" /></div>
                              <div>
                                 <p className="text-xs font-black text-slate-900 uppercase italic">{asn.employee.firstName} {asn.employee.lastName}</p>
                                 <p className="text-[10px] font-bold text-slate-400 uppercase italic">{new Date(asn.assignedDate).toLocaleDateString()} - {asn.returnDate ? new Date(asn.returnDate).toLocaleDateString() : 'Devam Ediyor'}</p>
                              </div>
                           </div>
                           <span className={clsx("text-[9px] font-black uppercase italic px-3 py-1 rounded-lg", asn.returnDate ? "bg-slate-100 text-slate-400" : "bg-emerald-50 text-emerald-600")}>
                              {asn.returnDate ? "İADE EDİLDİ" : "ZİMMETLİ"}
                           </span>
                        </div>
                     ))}
                     {(!vehicle.assignments || vehicle.assignments.length === 0) && <p className="text-center py-10 text-[10px] font-black text-slate-400 uppercase italic">Zimmet kaydı bulunamadı.</p>}
                  </div>
               </div>
            </div>
          )}

          {activeTab === "finance" && (
            <div className="animate-in slide-in-from-left-4 duration-500 space-y-8">
               <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl grid grid-cols-2 gap-10">
                  <InfoItem icon={<Wallet className="w-4 h-4" />} label="Gecikmiş Ödeme" value={`${detail?.delayedAmount.toLocaleString()} ₺`} />
                  <InfoItem icon={<TrendingDown className="w-4 h-4" />} label="Toplam Borç" value={`${detail?.totalDebt.toLocaleString()} ₺`} />
                  <InfoItem icon={<Shield className="w-4 h-4" />} label="Cezai Yük" value={`${detail?.penaltyAmount.toLocaleString()} ₺`} />
                  <InfoItem icon={<Calendar className="w-4 h-4" />} label="Sözleşme Bitiş" value={detail?.leaseEnd ? new Date(detail.leaseEnd).toLocaleDateString() : "Süresiz"} />
               </div>
               <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl">
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic mb-8">Yasal Uyumluluk</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                     <StatusRow label="Trafik Sigortası" status={detail?.insuranceStatus} />
                     <StatusRow label="Kasko Poliçesi" status={detail?.kaskoStatus} />
                     <StatusRow label="TÜVTÜRK Muayene" status={detail?.inspectionStatus} />
                     <StatusRow label="MTV / Vergi" status={detail?.taxStatus} />
                  </div>
               </div>
            </div>
          )}

          {activeTab === "fuel" && (
            <div className="animate-in slide-in-from-left-4 duration-500 space-y-8">
               <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl">
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic mb-8">Son Yakıt Alımları</h3>
                  <div className="space-y-4">
                     {detail?.fuelLogs?.map((log: any) => (
                        <div key={log.id} className="flex items-center justify-between p-6 bg-slate-50 rounded-3xl border border-slate-100">
                           <div className="flex items-center gap-4">
                              <div className="p-3 bg-white rounded-2xl shadow-sm text-indigo-600"><Zap className="w-5 h-5" /></div>
                              <div>
                                 <p className="text-xs font-black text-slate-900 uppercase italic">{new Date(log.date).toLocaleDateString()}</p>
                                 <p className="text-[10px] font-bold text-slate-400 uppercase">{log.kmReading.toLocaleString()} KM</p>
                              </div>
                           </div>
                           <div className="text-right">
                              <p className="text-xs font-black text-slate-900 italic">{log.totalCost.toLocaleString()} ₺</p>
                              <p className="text-[9px] font-bold text-slate-400 uppercase">{log.fuelAmount} Litre</p>
                           </div>
                        </div>
                     ))}
                     {(!detail?.fuelLogs || detail.fuelLogs.length === 0) && <p className="text-center py-10 text-[10px] font-black text-slate-400 uppercase italic">Kayıt bulunamadı.</p>}
                  </div>
               </div>
               <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl">
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic mb-8">HGS / OGS Geçişleri</h3>
                  <div className="space-y-4">
                     {detail?.tollLogs?.map((log: any) => (
                        <div key={log.id} className="flex items-center justify-between p-6 bg-slate-50 rounded-3xl border border-slate-100">
                           <div className="flex items-center gap-4">
                              <div className="p-3 bg-white rounded-2xl shadow-sm text-amber-600"><Scale className="w-5 h-5" /></div>
                              <div>
                                 <p className="text-xs font-black text-slate-900 uppercase italic">{log.location}</p>
                                 <p className="text-[10px] font-bold text-slate-400 uppercase">{new Date(log.date).toLocaleDateString()}</p>
                              </div>
                           </div>
                           <div className="text-right">
                              <p className="text-xs font-black text-slate-900 italic">{log.cost.toLocaleString()} ₺</p>
                              <p className="text-[9px] font-bold text-slate-400 uppercase">{log.costCenter}</p>
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
            </div>
          )}

          {activeTab === "technical" && (
            <div className="animate-in slide-in-from-left-4 duration-500 space-y-8">
               <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl">
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic mb-8">Hasar & Kaza Kayıtları</h3>
                  <div className="space-y-4">
                     {detail?.damageLogs?.map((log: any) => (
                        <div key={log.id} className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                           <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                 <div className="p-3 bg-white rounded-2xl shadow-sm text-rose-600"><AlertTriangle className="w-5 h-5" /></div>
                                 <div>
                                    <p className="text-xs font-black text-slate-900 uppercase italic">{new Date(log.date).toLocaleDateString()}</p>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase">{log.status}</p>
                                 </div>
                              </div>
                              <p className="text-xs font-black text-slate-900 italic">{log.repairCost?.toLocaleString()} ₺</p>
                           </div>
                           <p className="text-xs font-bold text-slate-600 italic px-2">{log.description}</p>
                        </div>
                     ))}
                     {(!detail?.damageLogs || detail.damageLogs.length === 0) && <p className="text-center py-10 text-[10px] font-black text-slate-400 uppercase italic">Kayıt bulunamadı.</p>}
                  </div>
               </div>
            </div>
          )}

          {activeTab === "tires" && (
            <div className="animate-in slide-in-from-left-4 duration-500 space-y-8">
               <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl">
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic mb-8">Lastik Oteli ve Durumu</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     {detail?.tireLogs?.map((log: any) => (
                        <div key={log.id} className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                           <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black uppercase italic bg-white px-3 py-1 rounded-lg shadow-sm border border-slate-100">
                                 {log.type === "SUMMER" ? "YAZLIK" : "KIŞLIK"}
                              </span>
                              <span className={clsx("text-[9px] font-black uppercase italic px-2 py-1 rounded-md", log.status === "ON_VEHICLE" ? "bg-emerald-50 text-emerald-600" : "bg-blue-50 text-blue-600")}>
                                 {log.status === "ON_VEHICLE" ? "ARAÇTA" : "OTELDE"}
                              </span>
                           </div>
                           <div className="space-y-1">
                              <p className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest">Konum</p>
                              <p className="text-xs font-black text-slate-900 italic">{log.storageLocation || "Araç Üzerinde"}</p>
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
               <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl">
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic mb-8">Trafik Cezaları</h3>
                  <div className="space-y-4">
                     {detail?.fineLogs?.map((log: any) => (
                        <div key={log.id} className="flex items-center justify-between p-6 bg-slate-50 rounded-3xl border border-slate-100">
                           <div className="flex items-center gap-4">
                              <div className="p-3 bg-white rounded-2xl shadow-sm text-rose-600"><Scale className="w-5 h-5" /></div>
                              <div>
                                 <p className="text-xs font-black text-slate-900 uppercase italic">{log.type}</p>
                                 <p className="text-[10px] font-bold text-slate-400 uppercase">{new Date(log.date).toLocaleDateString()}</p>
                              </div>
                           </div>
                           <div className="text-right">
                              <p className="text-xs font-black text-slate-900 italic">{log.amount.toLocaleString()} ₺</p>
                              <span className={clsx("text-[9px] font-black uppercase italic", log.isPaid ? "text-emerald-600" : "text-rose-600")}>
                                 {log.isPaid ? "ÖDENDİ" : "ÖDENMEDİ"}
                              </span>
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-8">
           <div className="bg-indigo-600 p-8 rounded-[3rem] text-white shadow-xl">
              <h3 className="text-[10px] font-black text-indigo-200 uppercase tracking-widest mb-6 italic">Yapay Zeka Analizi</h3>
              <p className="text-sm font-bold leading-relaxed">
                {detail?.riskLevel === "CRITICAL" 
                  ? "Aracın sigorta ve muayene kayıtları gecikmiş görünüyor. Hukuki riskleri minimize etmek için aracın bugün operasyondan çekilmesi önerilir."
                  : "Araç tüm kontrollerden başarıyla geçti. Yaklaşan bir bakım veya ödeme bulunmuyor. Yakıt verimliliği son 3 ayda %5 arttı."}
              </p>
           </div>
           <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6 italic">Dijital Arşiv</h3>
              <div className="space-y-3">
                 <DocItem name="Trafik Sigortası.pdf" />
                 <DocItem name="Kasko Poliçesi.pdf" />
                 <DocItem name="Ruhsat.jpg" />
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}

function TabButton({ active, onClick, label, icon }: any) {
  return (
    <button 
      onClick={onClick}
      className={clsx(
        "flex items-center gap-2 px-6 py-3 rounded-[1.5rem] text-[11px] font-black uppercase italic transition-all shrink-0",
        active ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-900"
      )}
    >
      {icon} {label}
    </button>
  );
}

function StatusRow({ label, status, isText }: any) {
  const colors: any = {
    "ÖDENDİ": "text-emerald-600 bg-emerald-50",
    "AKTİF": "text-emerald-600 bg-emerald-50",
    "ÖDENMEDİ": "text-rose-600 bg-rose-50",
    "GECİKMİŞ": "text-rose-700 bg-rose-100",
    "KRİTİK": "text-rose-700 bg-rose-100",
    "YAKLAŞIYOR": "text-amber-600 bg-amber-50",
    "BİLİNMİYOR": "text-slate-400 bg-slate-50"
  };
  return (
    <div className="flex items-center justify-between p-5 bg-slate-50/50 rounded-2xl">
       <span className="text-xs font-bold text-slate-600 uppercase italic">{label}</span>
       {isText ? (
          <span className="text-xs font-black text-slate-900 italic uppercase">{status}</span>
       ) : (
          <span className={clsx("px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider", colors[status] || "bg-slate-50")}>
             {status}
          </span>
       )}
    </div>
  );
}

function InfoItem({ icon, label, value, isRisk }: any) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-slate-400">
        {icon} <span className="text-[10px] font-black uppercase tracking-widest italic">{label}</span>
      </div>
      <p className={clsx(
        "text-base font-black tracking-tight uppercase italic",
        isRisk ? (value === "CRITICAL" ? "text-rose-600" : "text-emerald-600") : "text-slate-900"
      )}>
        {value || "N/A"}
      </p>
    </div>
  );
}

function DocItem({ name }: any) {
  return (
    <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl group hover:bg-white hover:shadow-lg transition-all">
       <div className="flex items-center gap-3">
          <FileText className="w-4 h-4 text-slate-400 group-hover:text-indigo-600" />
          <span className="text-[10px] font-black text-slate-700 truncate max-w-[120px]">{name}</span>
       </div>
       <Download className="w-4 h-4 text-slate-300 hover:text-indigo-600 cursor-pointer" />
    </div>
  );
}
