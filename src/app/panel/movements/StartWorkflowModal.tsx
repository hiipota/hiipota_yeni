"use client";

import { useState, useEffect } from "react";
import { X, Search, PlayCircle, Loader2, User, LayoutTemplate, Briefcase, UserMinus, RefreshCcw, CheckCircle2, ChevronRight, Building2 } from "lucide-react";
import { toast } from "sonner";

interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  department: string;
  employmentStatus: string;
}

interface Step {
  id: string;
  questionText: string;
  department: string | null;
}

interface Template {
  id: string;
  name: string;
  type: string;
  steps: Step[];
}

interface Tenant {
  id: string;
  name: string;
}

interface TenantUser {
  id: string;
  username: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
}

export default function StartWorkflowModal({ onClose, onSuccess }: { onClose: () => void, onSuccess: () => void }) {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState("");
  
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [tenantUsers, setTenantUsers] = useState<TenantUser[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isDataLoading, setIsDataLoading] = useState(false);
  
  const [stepIndex, setStepIndex] = useState(1);
  const [processType, setProcessType] = useState<"ONBOARDING" | "OFFBOARDING" | "TRANSFER" | "">("");
  
  const [search, setSearch] = useState("");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  
  const [stepConfigurations, setStepConfigurations] = useState<Record<string, { userId: string; skipped: boolean }>>({});
  
  const [movementDate, setMovementDate] = useState("");
  const [targetDepartment, setTargetDepartment] = useState("");
  const [targetTitle, setTargetTitle] = useState("");
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewEmail, setPreviewEmail] = useState<{ to: string, subject: string, body: string } | null>(null);

  const isTeknopark = selectedTenantId === "cmp2prmkk0000czmqnb8rjosq";

  useEffect(() => {
    const fetchTenants = async () => {
      try {
        const res = await fetch("/api/admin/tenants");
        const data = await res.json();
        setTenants(data.tenants || []);
        if (data.tenants?.length === 1) {
          setSelectedTenantId(data.tenants[0].id);
        }
      } catch (e) {
        toast.error("Şirket listesi alınamadı");
      }
      setIsLoading(false);
    };
    fetchTenants();
  }, []);

  useEffect(() => {
    if (!selectedTenantId) return;
    
    const fetchTenantData = async () => {
      setIsDataLoading(true);
      try {
        const [empRes, tplRes, usersRes] = await Promise.all([
          fetch(`/api/employees?limit=200&tenantId=${selectedTenantId}`),
          fetch(`/api/movements/templates?tenantId=${selectedTenantId}`),
          fetch(`/api/movements/users?tenantId=${selectedTenantId}`)
        ]);
        const empData = await empRes.json();
        const tplData = await tplRes.json();
        const usersData = await usersRes.json();
        
        setEmployees(empData.employees || []);
        setTemplates(tplData.templates || []);
        setTenantUsers(usersData.users || []);
      } catch (e) {
        toast.error("Şirkete ait veriler yüklenirken hata oluştu");
      }
      setIsDataLoading(false);
    };
    fetchTenantData();
  }, [selectedTenantId]);

  const selectedTemplate = templates.find(t => t.id === selectedTemplateId);

  useEffect(() => {
    if (selectedTemplate) {
      const initialConfigs: Record<string, { userId: string; skipped: boolean }> = {};
      selectedTemplate.steps.forEach(step => {
        initialConfigs[step.id] = { userId: "", skipped: false };
      });
      setStepConfigurations(initialConfigs);
    } else {
      setStepConfigurations({});
    }
  }, [selectedTemplateId, templates]);

  const isStepConfigurationsValid = () => {
    if (isTeknopark) return true;
    if (!selectedTemplate) return false;
    return selectedTemplate.steps.every(step => {
      const cfg = stepConfigurations[step.id];
      if (!cfg) return false;
      return cfg.skipped || cfg.userId !== "";
    });
  };

  const handleStart = async () => {
    if (!selectedEmployeeId || !selectedTemplateId) {
      toast.error("Lütfen personel ve şablon seçin");
      return;
    }

    if (processType === "TRANSFER" && (!movementDate || !targetDepartment || !targetTitle)) {
      toast.error("Lütfen geçiş tarihi, yeni departman ve unvan bilgilerini doldurun");
      return;
    }

    if (!isStepConfigurationsValid()) {
      toast.error("Lütfen tüm adımlar için sorumlu atayın veya adımı pas geçin");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/movements/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          employeeId: selectedEmployeeId, 
          templateId: selectedTemplateId,
          movementDate: processType === "TRANSFER" ? movementDate : undefined,
          targetDepartment: processType === "TRANSFER" ? targetDepartment : undefined,
          targetTitle: processType === "TRANSFER" ? targetTitle : undefined,
          stepConfigurations: !isTeknopark ? stepConfigurations : undefined
        })
      });
      const data = await res.json();
      if (data.success) {
        if (data.previewEmail) {
          setPreviewEmail(data.previewEmail);
        } else {
          toast.success("Süreç başarıyla başlatıldı");
          onSuccess();
        }
      } else {
        toast.error(data.error || "Hata oluştu");
      }
    } catch (e) {
      console.error("Workflow trigger frontend error:", e);
      toast.error("Bağlantı hatası");
    }
    setIsSubmitting(false);
  };

  if (previewEmail) {
    return (
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4 animate-in fade-in duration-300">
        <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
          <div className="px-8 py-6 bg-emerald-600 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <PlayCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-black">İlk Görev E-postası</h3>
                <p className="text-xs text-emerald-100">Süreç başlatıldı, ilk sorumluya aşağıdaki bildirim gönderildi.</p>
              </div>
            </div>
          </div>

          <div className="p-8 flex-1 overflow-y-auto space-y-6">
             <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">ALICI</label>
                <p className="text-sm font-bold text-slate-700">{previewEmail.to}</p>
             </div>
             <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">KONU</label>
                <p className="text-sm font-bold text-slate-700">{previewEmail.subject}</p>
             </div>
             <div className="space-y-1 pt-4 border-t border-slate-100">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-4">E-POSTA İÇERİĞİ</label>
                <div 
                  className="bg-slate-50 rounded-2xl p-6 border border-slate-100 text-sm overflow-auto"
                  dangerouslySetInnerHTML={{ __html: previewEmail.body }}
                />
             </div>
          </div>

          <div className="px-8 py-6 bg-slate-50 border-t border-slate-100 flex items-center justify-center">
             <button 
               onClick={() => { onSuccess(); }}
               className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-sm hover:bg-black transition-all shadow-lg"
             >
               ANLADIM, KAPAT
             </button>
          </div>
        </div>
      </div>
    );
  }

  const filteredEmployees = employees.filter(e => 
    `	her.firstName} ${e.lastName}`.toLowerCase().includes(search.toLowerCase())
  );

  const filteredTemplates = templates.filter(t => t.type === processType);

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div className="bg-white w-full max-w-3xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 flex flex-col max-h-[90vh]">
        
        <div className="px-8 py-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center">
              <PlayCircle className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900">Süreç Sihirbazı</h2>
              <p className="text-xs text-slate-500 font-medium tracking-tight">Adım {stepIndex} / 3</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="p-8 flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center">
              <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mb-4" />
              <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Yükleniyor...</p>
            </div>
          ) : (
            <div className="space-y-6">
              
              {stepIndex === 1 && (
                <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                  
                  <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
                      <Building2 className="w-4 h-4 text-indigo-500" /> İşlem Yapılacak Şirket
                    </h3>
                    <select 
                      value={selectedTenantId}
                      onChange={(e) => {
                        setSelectedTenantId(e.target.value);
                        setSelectedEmployeeId("");
                        setSelectedTemplateId("");
                      }}
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer shadow-sm"
                    >
                      <option value="" disabled>Lütfen bir Şirket seçin...</option>
                      {tenants.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="pt-2">
                    <h3 className="text-lg font-bold text-slate-900">Süreç Türünü Seçin</h3>
                    <p className="text-sm text-slate-500 mb-4">Başlatmak istediğiniz personel hareketinin türünü belirleyin.</p>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <button 
                      onClick={() => setProcessType("ONBOARDING")}
                      className={`p-6 rounded-2xl border-2 text-left transition-all ${processType === 'ONBOARDING' ? 'border-emerald-500 bg-emerald-50 ring-4 ring-emerald-500/10' : 'border-slate-100 hover:border-emerald-200 hover:bg-slate-50'}`}
                    >
                      <div className={`w-12 h-12 rounded-xl mb-4 flex items-center justify-center ${processType === 'ONBOARDING' ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        <Briefcase className="w-6 h-6" />
                      </div>
                      <h4 className={`font-bold text-lg mb-1 ${processType === 'ONBOARDING' ? 'text-emerald-700' : 'text-slate-900'}`}>İşe Giriş</h4>
                      <p className="text-xs text-slate-500 font-medium">Yeni personel için oryantasyon ve ekipman süreci.</p>
                    </button>

                    <button 
                      onClick={() => setProcessType("OFFBOARDING")}
                      className={`p-6 rounded-2xl border-2 text-left transition-all ${processType === 'OFFBOARDING' ? 'border-rose-500 bg-rose-50 ring-4 ring-rose-500/10' : 'border-slate-100 hover:border-rose-200 hover:bg-slate-50'}`}
                    >
                      <div className={`w-12 h-12 rounded-xl mb-4 flex items-center justify-center ${processType === 'OFFBOARDING' ? 'bg-rose-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        <UserMinus className="w-6 h-6" />
                      </div>
                      <h4 className={`font-bold text-lg mb-1 ${processType === 'OFFBOARDING' ? 'text-rose-700' : 'text-slate-900'}`}>İşten Çıkış</h4>
                      <p className="text-xs text-slate-500 font-medium">İlişik kesme ve zimmet iade süreci.</p>
                    </button>

                    <button 
                      onClick={() => setProcessType("TRANSFER")}
                      className={`p-6 rounded-2xl border-2 text-left transition-all ${processType === 'TRANSFER' ? 'border-blue-500 bg-blue-50 ring-4 ring-blue-500/10' : 'border-slate-100 hover:border-blue-200 hover:bg-slate-50'}`}
                    >
                      <div className={`w-12 h-12 rounded-xl mb-4 flex items-center justify-center ${processType === 'TRANSFER' ? 'bg-blue-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        <RefreshCcw className="w-6 h-6" />
                      </div>
                      <h4 className={`font-bold text-lg mb-1 ${processType === 'TRANSFER' ? 'text-blue-700' : 'text-slate-900'}`}>Şirket İçi Hareket</h4>
                      <p className="text-xs text-slate-500 font-medium">Terfi veya departman değişikliği süreci.</p>
                    </button>
                  </div>
                </div>
              )}

              {stepIndex === 2 && (
                <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                  {isDataLoading ? (
                    <div className="py-20 flex flex-col items-center">
                      <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mb-4" />
                      <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Şirket Verileri Yükleniyor...</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-3">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">1. PERSONEL SEÇİMİ</label>
                        <div className="relative">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                          <input
                            type="text"
                            placeholder="Personel ara..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                          />
                        </div>
                        <div className="grid grid-cols-1 gap-2 max-h-[250px] overflow-y-auto pr-2 custom-scrollbar">
                          {filteredEmployees.length === 0 ? (
                            <div className="p-4 bg-slate-50 rounded-xl text-center text-sm text-slate-500">
                              Personel bulunamadı.
                            </div>
                          ) : (
                            filteredEmployees.map(emp => (
                              <button
                                key={emp.id}
                                onClick={() => setSelectedEmployeeId(emp.id)}
                                className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                                  selectedEmployeeId === emp.id 
                                  ? 'bg-indigo-50 border-indigo-200 ring-1 ring-indigo-200' 
                                  : 'bg-white border-slate-100 hover:border-slate-200'
                                }`}
                              >
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center">
                                    <User className="w-4 h-4 text-slate-400" />
                                  </div>
                                  <div className="text-left">
                                    <p className="text-sm font-bold text-slate-900">${emp.firstName} ${emp.lastName}</p>
                                    <p className="text-[10px] text-slate-400 font-medium">${emp.department}</p>
                                  </div>
                                </div>
                                {selectedEmployeeId === emp.id && <div className="w-2 h-2 bg-indigo-600 rounded-full" />}
                              </button>
                            ))
                          )}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">2. ŞABLON SEÇİMİ</label>
                        <div className="grid grid-cols-1 gap-2 max-h-[250px] overflow-y-auto pr-2 custom-scrollbar">
                          {filteredTemplates.length === 0 ? (
                            <div className="p-4 bg-slate-50 rounded-xl text-center text-sm text-slate-500">
                              Bu şirkette uygun türde şablon bulunamadı.
                            </div>
                          ) : (
                            filteredTemplates.map(tpl => (
                              <button
                                key={tpl.id}
                                onClick={() => setSelectedTemplateId(tpl.id)}
                                className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                                  selectedTemplateId === tpl.id 
                                  ? 'bg-indigo-50 border-indigo-200 ring-1 ring-indigo-200' 
                                  : 'bg-white border-slate-100 hover:border-slate-200'
                                }`}
                              >
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center">
                                    <LayoutTemplate className="w-4 h-4 text-slate-400" />
                                  </div>
                                  <div className="text-left">
                                    <p className="text-sm font-bold text-slate-900">${tpl.name}</p>
                                    <p className="text-[10px] text-slate-500 font-medium">${tpl.steps?.length || 0} Görev</p>
                                  </div>
                                </div>
                                {selectedTemplateId === tpl.id && <div className="w-2 h-2 bg-indigo-600 rounded-full" />}
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {stepIndex === 3 && selectedTemplate && (
                <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                  <div className="bg-indigo-50 rounded-2xl p-6 border border-indigo-100">
                    <h3 className="text-lg font-bold text-indigo-900 mb-2">Süreç Önizlemesi</h3>
                    {isTeknopark ? (
                      <p className="text-sm text-indigo-700">Teknopark A.Ş. süreç şablonu varsayılan atamalarla salt-okunur şekilde başlatılacaktır.</p>
                    ) : (
                      <p className="text-sm text-indigo-700">Her adım için mutlaka bir sorumlu atamalı veya adımı devre dışı bırakmalısınız.</p>
                    )}
                  </div>

                  {processType === "TRANSFER" && (
                    <div className="space-y-4 p-5 bg-white border border-slate-200 rounded-2xl shadow-sm">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">TRANSFER DETAYLARI</label>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="text-xs font-bold text-slate-700 mb-2 block">Geçerlilik Tarihi *</label>
                          <input 
                            type="date" 
                            value={movementDate}
                            onChange={e => setMovementDate(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-slate-700 mb-2 block">Yeni Departman *</label>
                          <input 
                            type="text" 
                            placeholder="Örn: Bilgi İşlem"
                            value={targetDepartment}
                            onChange={e => setTargetDepartment(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-slate-700 mb-2 block">Yeni Unvan *</label>
                          <input 
                            type="text" 
                            placeholder="Örn: Kıdemli Yazılım Geliştirici"
                            value={targetTitle}
                            onChange={e => setTargetTitle(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-3 block">BU ŞABLONDAKİ GÖREVLER VE ATAMALAR</label>
                    <div className="space-y-4 max-h-[350px] overflow-y-auto pr-2 custom-scrollbar">
                      {selectedTemplate.steps?.map((step, idx) => {
                        const cfg = stepConfigurations[step.id] || { userId: "", skipped: false };
                        return (
                          <div key={step.id} className={`p-5 rounded-2xl border transition-all ${cfg.skipped ? 'bg-slate-50 border-slate-200 opacity-60' : 'bg-white border-slate-200 shadow-sm'}`}>
                            <div className="flex gap-4 items-start">
                              <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-sm font-black ${cfg.skipped ? 'bg-slate-200 text-slate-500' : 'bg-indigo-600 text-white'}`}>
                                {idx + 1}
                              </div>
                              <div className="flex-1 space-y-3">
                                <div>
                                  <p className="text-sm font-bold text-slate-900">${step.questionText}</p>
                                  {step.department && (
                                    <p className="text-xs text-slate-500 font-semibold mt-1">Sorumlu: ${step.department}</p>
                                  )}
                                </div>

                                {!isTeknopark && (
                                  <div className="flex flex-col sm:flex-row gap-4 pt-2 border-t border-slate-100 items-start sm:items-center justify-between">
                                    <div className="w-full sm:w-2/3">
                                      <label className="text-[10px] font-bold text-slate-400 block mb-1">SORUMLU ATAYIN</label>
                                      <select
                                        disabled={cfg.skipped}
                                        value={cfg.userId}
                                        onChange={(e) => {
                                          setStepConfigurations(prev => ({
                                            ...prev,
                                            [step.id]: { ...prev[step.id], userId: e.target.value }
                                          }));
                                        }}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer disabled:opacity-50"
                                      >
                                        <option value="">Lütfen sorumlu seçin (Zorunlu)...</option>
                                        {tenantUsers.map(user => (
                                          <option key={user.id} value={user.id}>
                                            {user.firstName || user.lastName 
                                              ? `${user.firstName || ''} ${user.lastName || ''} (${user.email})` 
                                              : `${user.username} (${user.email})`
                                            }
                                          </option>
                                        ))}
                                      </select>
                                    </div>

                                    <div className="flex items-center gap-2 mt-3 sm:mt-0 select-none">
                                      <input
                                        type="checkbox"
                                        id={`skip-${step.id}`}
                                        checked={cfg.skipped}
                                        onChange={(e) => {
                                          const checked = e.target.checked;
                                          setStepConfigurations(prev => ({
                                            ...prev,
                                            [step.id]: { 
                                              ...prev[step.id], 
                                              skipped: checked,
                                              userId: checked ? "" : prev[step.id].userId
                                            }
                                          }));
                                        }}
                                        className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer"
                                      />
                                      <label htmlFor={`skip-${step.id}`} className="text-xs font-bold text-slate-500 cursor-pointer">
                                        Adımı Kullanma
                                      </label>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      {(!selectedTemplate.steps || selectedTemplate.steps.length === 0) && (
                        <p className="text-sm text-slate-500 italic p-4 bg-slate-50 rounded-xl">Bu şablonda henüz soru/görev tanımlanmamış.</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}
        </div>

        <div className="px-8 py-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between shrink-0">
          <button 
            onClick={onClose}
            className="px-6 py-2.5 text-slate-500 font-bold text-sm hover:text-slate-700 transition-colors"
          >
            İPTAL
          </button>
          
          <div className="flex gap-3">
            {stepIndex > 1 && (
              <button 
                onClick={() => setStepIndex(s => s - 1)}
                className="px-6 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold text-sm hover:bg-slate-50 transition-all shadow-sm"
              >
                Geri
              </button>
            )}
            
            {stepIndex < 3 ? (
              <button 
                onClick={() => setStepIndex(s => s + 1)}
                disabled={
                  (stepIndex === 1 && (!processType || !selectedTenantId)) || 
                  (stepIndex === 2 && (!selectedEmployeeId || !selectedTemplateId))
                }
                className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-black text-sm hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                İleri <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button 
                onClick={handleStart}
                disabled={isSubmitting || !selectedEmployeeId || !selectedTemplateId || !isStepConfigurationsValid() || (processType === "TRANSFER" && (!movementDate || !targetDepartment || !targetTitle))}
                className="px-8 py-2.5 bg-indigo-600 text-white rounded-xl font-black text-sm hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                {isSubmitting ? "Başlatılıyor..." : "SÜRECİ BAŞLAT"}
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}