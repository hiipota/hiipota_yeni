"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  Plus, Users, Calendar, Rocket, 
  FileSpreadsheet, Search, ChevronRight,
  ShieldCheck, Loader2, Info, X, Building2
} from "lucide-react";
import { clsx } from "clsx";
import { toast } from "react-hot-toast";
import { useSession } from "next-auth/react";

export default function Initiate360Page() {
  const router = useRouter();
  const { data: session } = useSession();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [templates, setTemplates] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [orgData, setOrgData] = useState<any>({ departments: [], positions: [] });
  const [formData, setFormData] = useState({
    tenantId: "",
    name: "2024 Yıllık Performans Değerlendirmesi",
    templateId: "",
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    criteria: {
      departmentIds: [] as string[],
      positionIds: [] as string[],
      employeeIds: [],
      minSeniorityMonths: 6
    }
  });

  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";

  useEffect(() => {
    if (isSuperAdmin) {
      setStep(0); // Start with company selection
      fetch("/api/admin/tenants")
        .then(r => r.json())
        .then(d => setTenants(d.tenants || []));
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    // Only fetch if we have a tenantId (either from session or selected by Super Admin)
    const effectiveTenantId = isSuperAdmin ? formData.tenantId : session?.user?.tenantId;
    
    if (effectiveTenantId) {
      const query = isSuperAdmin ? `?tenantId=${effectiveTenantId}` : "";
      
      fetch(`/api/performance/360/templates${query}`)
        .then(r => r.json())
        .then(d => {
          const list = Array.isArray(d) ? d : [];
          setTemplates(list);
          if (list.length > 0) setFormData(prev => ({ ...prev, templateId: list[0].id }));
        });
      
      fetch(`/api/performance/360/initiate/org-data${query}`)
        .then(r => r.json())
        .then(d => setOrgData(d));
    }
  }, [formData.tenantId, session?.user?.tenantId, isSuperAdmin]);

  const handleInitiate = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/performance/360/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        toast.success("Değerlendirme süreci başarıyla başlatıldı!");
        router.push("/panel/performance/360");
      }
    } catch (err) {
      toast.error("Hata oluştu.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleCriteria = (type: 'departmentIds' | 'positionIds', value: string) => {
    const current = formData.criteria[type];
    const updated = current.includes(value) 
      ? current.filter(v => v !== value) 
      : [...current, value];
    
    setFormData({
      ...formData,
      criteria: { ...formData.criteria, [type]: updated }
    });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-10 animate-in fade-in duration-700 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 bg-slate-900 rounded-3xl flex items-center justify-center shadow-2xl">
              <Rocket className="w-8 h-8 text-white animate-bounce" />
            </div>
            <div>
              <h1 className="text-4xl font-black text-slate-900 tracking-tight">Yeni Süreç Başlat</h1>
              <p className="text-slate-400 font-medium">Değerlendirme dönemini ve katılımcıları yapılandırın.</p>
            </div>
          </div>
        </div>
        
        {/* Step Indicator */}
        <div className="flex items-center gap-4 bg-white p-2 rounded-full border border-slate-100 shadow-sm">
           {(isSuperAdmin ? [0, 1, 2, 3] : [1, 2, 3]).map((s) => (
             <div 
               key={s} 
               className={clsx(
                 "w-10 h-10 rounded-full flex items-center justify-center font-black text-sm transition-all",
                 step === s ? "bg-indigo-600 text-white shadow-lg" : "text-slate-300"
               )}
             >
               {s === 0 ? "🏢" : s}
             </div>
           ))}
        </div>
      </div>

      {/* Step 0: Company Selection (Super Admin Only) */}
      {step === 0 && isSuperAdmin && (
        <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-xl space-y-10 animate-in slide-in-from-right-4 duration-500">
          <div className="space-y-6">
            <div className="text-center space-y-2">
              <h3 className="text-2xl font-black text-slate-900">Şirket Seçimi</h3>
              <p className="text-slate-400 font-medium">Süreci hangi şirket için başlatmak istiyorsunuz?</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[400px] overflow-y-auto p-2">
              {tenants.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setFormData({ ...formData, tenantId: t.id })}
                  className={clsx(
                    "p-6 rounded-[2.5rem] border-2 transition-all text-left flex items-center gap-4 group",
                    formData.tenantId === t.id 
                      ? "border-indigo-600 bg-indigo-50" 
                      : "border-slate-50 bg-slate-50 hover:border-slate-200"
                  )}
                >
                  <div className={clsx(
                    "w-12 h-12 rounded-2xl flex items-center justify-center transition-all",
                    formData.tenantId === t.id ? "bg-indigo-600 text-white" : "bg-white text-slate-400 group-hover:scale-110"
                  )}>
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-black text-slate-900 truncate">{t.name}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t.slug}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end">
            <button 
              onClick={() => setStep(1)}
              disabled={!formData.tenantId}
              className="px-12 py-5 bg-slate-900 text-white rounded-[2.5rem] font-black hover:bg-indigo-600 transition-all shadow-xl flex items-center gap-3 disabled:opacity-50"
            >
              DEVAM ET
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Step 1: Basic Info */}
      {step === 1 && (
        <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-xl space-y-10 animate-in slide-in-from-right-4 duration-500">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3 md:col-span-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">DÖNEM ADI</label>
              <input 
                type="text" 
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="w-full px-8 py-5 bg-slate-50 rounded-3xl border-none font-black text-xl text-slate-900 focus:ring-2 focus:ring-indigo-600 outline-none" 
              />
            </div>
            <div className="space-y-3 md:col-span-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">SORU ŞABLONU</label>
              <select 
                value={formData.templateId}
                onChange={(e) => setFormData({...formData, templateId: e.target.value})}
                className="w-full px-8 py-5 bg-slate-50 rounded-3xl border-none font-black text-sm text-slate-900 focus:ring-2 focus:ring-indigo-600 outline-none appearance-none"
              >
                {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">BAŞLANGIÇ TARİHİ</label>
              <input 
                type="date" 
                value={formData.startDate}
                onChange={(e) => setFormData({...formData, startDate: e.target.value})}
                className="w-full px-8 py-5 bg-slate-50 rounded-3xl border-none font-black text-sm text-slate-900 focus:ring-2 focus:ring-indigo-600 outline-none" 
              />
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">BİTİŞ TARİHİ</label>
              <input 
                type="date" 
                value={formData.endDate}
                onChange={(e) => setFormData({...formData, endDate: e.target.value})}
                className="w-full px-8 py-5 bg-slate-50 rounded-3xl border-none font-black text-sm text-slate-900 focus:ring-2 focus:ring-indigo-600 outline-none" 
              />
            </div>
          </div>

          <div className="flex justify-between items-center">
            {isSuperAdmin ? (
              <button onClick={() => setStep(0)} className="text-slate-400 font-black text-xs underline">GERİ (ŞİRKET SEÇİMİ)</button>
            ) : <div />}
            <button 
              onClick={() => setStep(2)}
              className="px-12 py-5 bg-slate-900 text-white rounded-[2.5rem] font-black hover:bg-indigo-600 transition-all shadow-xl flex items-center gap-3"
            >
              KATILIMCILARI SEÇ
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Selection & Criteria */}
      {step === 2 && (
        <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-xl space-y-10 animate-in slide-in-from-right-4 duration-500">
           <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              <div className="space-y-8">
                 <div>
                    <h3 className="text-2xl font-black text-slate-900">Katılımcı Kriterleri</h3>
                    <p className="text-sm text-slate-400 font-medium">Sürece dahil edilecek personelleri filtreleyin.</p>
                 </div>
                 
                 <div className="space-y-6">
                    <OrgFilter 
                       label="DEPARTMANLAR" 
                       options={orgData.departments} 
                       selected={formData.criteria.departmentIds}
                       onToggle={(val: string) => toggleCriteria('departmentIds', val)}
                    />
                    <OrgFilter 
                       label="POZİSYONLAR" 
                       options={orgData.positions} 
                       selected={formData.criteria.positionIds}
                       onToggle={(val: string) => toggleCriteria('positionIds', val)}
                    />
                    <div className="space-y-3">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">MİN. KIDEM (AY)</label>
                       <input 
                         type="number" 
                         value={formData.criteria.minSeniorityMonths}
                         onChange={(e) => setFormData({...formData, criteria: {...formData.criteria, minSeniorityMonths: parseInt(e.target.value) || 0}})}
                         className="w-full px-8 py-4 bg-slate-50 rounded-2xl border-none font-black text-lg outline-none focus:ring-2 focus:ring-indigo-600" 
                       />
                    </div>
                 </div>
              </div>

              <div className="space-y-6 bg-slate-900 p-10 rounded-[3rem] text-white shadow-2xl relative overflow-hidden">
                 <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
                 <div className="flex items-center gap-3 mb-4">
                    <Info className="w-6 h-6 text-indigo-400" />
                    <h3 className="text-xl font-black italic uppercase">Bilgilendirme</h3>
                 </div>
                 <p className="text-sm font-medium leading-relaxed italic opacity-80">
                   Seçtiğiniz kriterlere uyan tüm aktif personeller için sistem otomatik olarak "Kendi Değerlendirmesi" ve "Yönetici Değerlendirmesi" görevlerini oluşturacaktır. 
                   <br/><br/>
                   Diğer katılımcılar (astlar, dengiler vb.) personellerin kendileri tarafından seçilecektir.
                 </p>
              </div>
           </div>

           <div className="flex justify-between items-center pt-6">
              <button onClick={() => setStep(1)} className="text-slate-400 font-black text-xs hover:text-slate-900 transition-all uppercase italic tracking-widest underline">GERİ DÖN</button>
              <button 
                onClick={() => setStep(3)}
                className="px-12 py-5 bg-indigo-600 text-white rounded-[2.5rem] font-black hover:bg-indigo-700 transition-all shadow-xl flex items-center gap-3"
              >
                SON KONTROL
                <ChevronRight className="w-5 h-5" />
              </button>
           </div>
        </div>
      )}

      {/* Step 3: Review & Launch */}
      {step === 3 && (
        <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-xl space-y-10 animate-in slide-in-from-right-4 duration-500">
           <div className="text-center space-y-4">
              <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-600">
                 <ShieldCheck className="w-10 h-10" />
              </div>
              <h3 className="text-3xl font-black text-slate-900">Süreci Başlatmaya Hazır mısınız?</h3>
              <p className="text-slate-400 font-medium max-w-md mx-auto">
                Kriterlere uyan personellere bildirim gönderilecek ve portalları üzerinden katılım süreci başlayacaktır.
              </p>
           </div>

           <div className="bg-slate-50 p-10 rounded-[3.5rem] border border-slate-100 divide-y divide-slate-100">
              {isSuperAdmin && <ReviewRow label="Hedef Şirket" value={tenants.find(t => t.id === formData.tenantId)?.name || "Bilinmiyor"} />}
              <ReviewRow label="Süreç Adı" value={formData.name} />
              <ReviewRow label="Şablon" value={templates.find(t => t.id === formData.templateId)?.name || "Seçilmedi"} />
              <ReviewRow label="Tarih Aralığı" value={`${formData.startDate} / ${formData.endDate}`} />
              <ReviewRow label="Departman Kısıtı" value={formData.criteria.departmentIds.length > 0 ? `${formData.criteria.departmentIds.length} Departman` : "Tüm Şirket"} />
           </div>

           <div className="flex justify-between items-center pt-6">
              <button onClick={() => setStep(2)} className="text-slate-400 font-black text-xs hover:text-slate-900 transition-all underline">KRİTERLERİ DÜZENLE</button>
              <button 
                onClick={handleInitiate}
                disabled={isSubmitting}
                className="px-16 py-6 bg-indigo-600 text-white rounded-[2.5rem] font-black text-lg hover:bg-indigo-700 transition-all shadow-2xl shadow-indigo-100 flex items-center gap-4 active:scale-95 disabled:opacity-50"
              >
                {isSubmitting ? <Loader2 className="w-6 h-6 animate-spin" /> : <Rocket className="w-6 h-6" />}
                SÜRECİ RESMEN BAŞLAT
              </button>
           </div>
        </div>
      )}
    </div>
  );
}

function OrgFilter({ label, options, selected, onToggle }: any) {
  return (
    <div className="space-y-3">
      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{label}</label>
      <div className="flex flex-wrap gap-2">
         {options.length === 0 && <span className="text-xs text-slate-300 font-bold italic px-2">Veri bulunamadı...</span>}
         {options.map((opt: string) => (
           <button
             key={opt}
             onClick={() => onToggle(opt)}
             className={clsx(
               "px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all border",
               selected.includes(opt) 
                ? "bg-slate-900 text-white border-slate-900" 
                : "bg-white text-slate-400 border-slate-100 hover:border-indigo-200"
             )}
           >
             {opt}
           </button>
         ))}
      </div>
    </div>
  );
}

function ReviewRow({ label, value }: any) {
  return (
    <div className="flex items-center justify-between py-6">
       <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</span>
       <span className="font-black text-slate-900 italic">{value}</span>
    </div>
  );
}
