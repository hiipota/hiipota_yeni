"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { AlertCircle, FileText, CheckCircle2, Printer, Eye, Search, Plus, XCircle, ShieldCheck, Loader2 } from "lucide-react";
import { clsx } from "clsx";
import { resolveDefaultLeaveTypeId, filterLeaveTypesByGender } from "@/lib/leave-defaults";

// --- CreateLeaveTypeForm ---
export function CreateLeaveTypeForm({ onClose, onRefresh, initialData }: any) {
  const [formData, setFormData] = useState({
    name: initialData?.name || "",
    maxDaysPerYear: initialData?.maxDaysPerYear || 0,
    color: initialData?.color || "#4f46e5",
    description: initialData?.description || "",
    status: initialData?.status || "ACTIVE"
  });

  const isLocked = initialData?.isLegalLocked;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = initialData ? "PATCH" : "POST";
    const body = initialData ? { ...formData, id: initialData.id } : formData;
    await fetch("/api/leave/types", { method, body: JSON.stringify(body) });
    onRefresh();
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {isLocked && <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 text-[10px] font-black text-amber-600 uppercase italic">Yasal Koruma: Bazı alanlar değiştirilemez.</div>}
      <div className="grid grid-cols-2 gap-6">
        <div className="col-span-2">
          <label className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest mb-2 block">İzin Türü Adı</label>
          <input disabled={isLocked} value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-bold italic" />
        </div>
        <div>
          <label className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest mb-2 block">Yıllık Hak (Gün)</label>
          <input type="number" disabled={isLocked} value={formData.maxDaysPerYear} onChange={e => setFormData({ ...formData, maxDaysPerYear: parseInt(e.target.value) })} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-bold italic" />
        </div>
        <div>
          <label className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest mb-2 block">Renk</label>
          <input type="color" value={formData.color} onChange={e => setFormData({ ...formData, color: e.target.value })} className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl outline-none p-2" />
        </div>
      </div>
      <div className="pt-8 flex gap-4">
        <button type="button" onClick={onClose} className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl text-[11px] font-black uppercase italic">Vazgeç</button>
        <button type="submit" className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl text-[11px] font-black uppercase italic shadow-xl shadow-indigo-600/30">Kaydet</button>
      </div>
    </form>
  );
}

// --- EditMailTemplateForm ---
export function EditMailTemplateForm({ onClose, data }: any) {
  const [formData, setFormData] = useState({ subject: "", body: "" });

  useEffect(() => {
    fetch(`/api/leave/mail-templates?type=${data.id}`)
      .then(res => res.json())
      .then(d => {
        const t = d.templates?.find((x: any) => x.type === data.id);
        if (t) setFormData({ subject: t.subject, body: t.body });
      });
  }, [data]);

  const handleSave = async () => {
    await fetch("/api/leave/mail-templates", { method: "POST", body: JSON.stringify({ ...formData, type: data.id, isActive: true }) });
    alert("Kaydedildi.");
    onClose();
  };

  return (
    <div className="space-y-6">
      <div className="p-4 bg-indigo-50 rounded-2xl text-[10px] font-bold text-indigo-600 italic">Değişkenler: {"{{employee_name}}"}, {"{{manager_name}}"}, {"{{leave_type}}"}, {"{{start_date}}"}, {"{{end_date}}"}</div>
      <div>
        <label className="text-[10px] font-black text-slate-400 uppercase italic mb-2 block">Konu</label>
        <input value={formData.subject} onChange={e => setFormData({ ...formData, subject: e.target.value })} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-bold italic" />
      </div>
      <div>
        <label className="text-[10px] font-black text-slate-400 uppercase italic mb-2 block">Gövde</label>
        <textarea value={formData.body} onChange={e => setFormData({ ...formData, body: e.target.value })} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-bold italic min-h-[250px]" />
      </div>
      <div className="pt-8 flex gap-4">
        <button onClick={onClose} className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl text-[11px] font-black uppercase italic">Kapat</button>
        <button onClick={handleSave} className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl text-[11px] font-black uppercase italic">Şablonu Kaydet</button>
      </div>
    </div>
  );
}

// --- LeaveRequestDetail ---
export function LeaveRequestDetail({ onClose, onPreviewDoc, requestId, onRefresh }: any) {
  const { data: session } = useSession();
  const [request, setRequest] = useState<any>(null);
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);

  useEffect(() => {
    if (requestId) {
      fetchRequest();
    }
  }, [requestId]);

  const fetchRequest = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/leave/requests/${requestId}`);
      const data = await res.json();
      if (res.ok) {
        setRequest(data.request);
        setConfig(data.config);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRequest = async () => {
    if (!cancelReason.trim()) {
      alert("İptal nedeni zorunludur!");
      return;
    }

    setIsCancelling(true);
    try {
      const response = await fetch(`/api/leave/requests/${requestId}/cancel`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: cancelReason }),
      });

      if (response.ok) {
        alert("✅ İptal talebi alındı. İptal formunu imzalayıp İK'ya teslim ettiğinizde bakiyeniz iade edilecektir.");
        fetchRequest();
        if (onRefresh) onRefresh();
      } else {
        const data = await response.json();
        alert(data.error || "İptal işlemi başarısız oldu.");
      }
    } catch (error) {
      console.error("İptal hatası:", error);
      alert("Bir hata oluştu.");
    } finally {
      setIsCancelling(false);
      setShowCancelModal(false);
      setCancelReason("");
    }
  };

  const handleConfirmCancelForm = async () => {
    try {
      const response = await fetch(`/api/leave/requests/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CONFIRM_CANCEL_FORM" }),
      });

      if (response.ok) {
        alert("✅ İptal formu onaylandı ve bakiye iade edildi.");
        fetchRequest();
        if (onRefresh) onRefresh();
      }
    } catch (error) {
      console.error(error);
    }
  };

  if (loading) return <div className="p-20 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>;
  if (!request) return <div className="p-20 text-center text-slate-400 font-bold italic uppercase">Talep bulunamadı.</div>;

  const isOwner = session?.user?.email === request.employee?.email;
  const isHR = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session?.user?.role || "");
  const isCancelled = request.status === "CANCELLED";
  
  // --- AY KİLİDİ KONTROLÜ ---
  const now = new Date();
  const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const leaveStartDate = new Date(request.startDate);
  const isPastMonth = leaveStartDate < currentMonthStart;
  const isLockedByPayroll = isPastMonth && !config?.allowPastLeaveCancellation;

  // Yazdır butonu kısıtı: İptal edilmişse sadece form HR tarafından onaylanmışsa (isCancelFormReceived true ise) çıksın.
  const showPrintButton = !isCancelled || (isCancelled && request.isCancelFormReceived);

  return (
    <div className="space-y-8">
       <div className="bg-slate-50 p-8 rounded-[3rem] border border-slate-100">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-6">
               <div className="relative">
                  <div className="w-16 h-16 rounded-full bg-indigo-500 flex items-center justify-center text-white text-2xl font-black italic shadow-lg">
                     {request.employee?.firstName?.[0]}{request.employee?.lastName?.[0]}
                  </div>
                  {request.employee?.systemCode && (
                    <div className="absolute -top-2 -left-2 px-2 py-1 bg-indigo-900 text-white text-[8px] font-black italic rounded-lg shadow-xl border border-indigo-400/50 z-20">
                      #{request.employee.systemCode}
                    </div>
                  )}
               </div>
               <div>
                  <h3 className="text-xl font-black text-slate-900 uppercase tracking-tighter italic leading-none">
                    {request.employee?.firstName} {request.employee?.lastName}
                  </h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase italic mt-1 tracking-widest">{request.employee?.department || "Personel"}</p>
               </div>
            </div>
            
            <div className="flex gap-2">
             {showPrintButton && onPreviewDoc && (
              <button onClick={() => onPreviewDoc(`/panel/leave/print/${request.id}?preview=true`)} className="p-3 bg-white rounded-2xl hover:bg-indigo-600 hover:text-white transition-all shadow-sm flex items-center gap-2 text-[10px] font-black uppercase italic border border-slate-100">
                 <FileText className="w-4 h-4" /> Belge Önizleme
              </button>
             )}
             {showPrintButton && (
              <button onClick={() => window.open(`/panel/leave/print/${request.id}`, "_blank")} className="p-3 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 transition-all shadow-sm flex items-center gap-2 text-[10px] font-black uppercase italic border border-indigo-500">
                 <Printer className="w-4 h-4" /> Yazdır
              </button>
             )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-[11px] font-black uppercase italic">
             <div className="p-4 bg-white rounded-2xl border border-slate-100">
                <span className="text-[9px] text-slate-400 block mb-1">İzin Türü</span>
                <span className="text-indigo-600">{request.leaveType?.name}</span>
             </div>
             <div className="p-4 bg-white rounded-2xl border border-slate-100">
                <span className="text-[9px] text-slate-400 block mb-1">Süre / Durum</span>
                <span className={clsx(isCancelled ? "text-red-500" : "text-slate-900")}>
                  {request.workingDays} İş Günü - {isCancelled ? "İPTAL EDİLDİ" : request.status}
                </span>
             </div>
          </div>

          {isCancelled && request.cancellationReason && (
            <div className="mt-4 p-4 bg-red-50 border border-red-100 rounded-2xl">
              <span className="text-[9px] text-red-400 font-black uppercase italic block mb-1">İptal Nedeni</span>
              <p className="text-[11px] font-bold italic text-red-700">{request.cancellationReason}</p>
              {request.isCancelFormReceived ? (
                <div className="mt-2 flex items-center gap-1 text-[9px] text-emerald-600 font-black uppercase italic">
                  <CheckCircle2 className="w-3 h-3" /> İptal Onaylandı ve Bakiye İade Edildi
                </div>
              ) : (
                <div className="mt-2 flex items-center gap-1 text-[9px] text-amber-600 font-black uppercase italic">
                  <AlertCircle className="w-3 h-3" /> İptal Formu Bekleniyor (Bakiye henüz iade edilmedi)
                </div>
              )}
            </div>
          )}

          {isLockedByPayroll && !isCancelled && (
            <div className="mt-4 p-4 bg-amber-50 border border-amber-100 rounded-2xl flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-amber-600" />
              <p className="text-[10px] font-bold text-amber-700 uppercase italic leading-tight">
                Bordro kilidi nedeniyle bu izni kendiniz iptal edemezsiniz. Lütfen İK ile iletişime geçiniz.
              </p>
            </div>
          )}
       </div>

       <div className="pt-8 flex flex-wrap gap-4">
          <button onClick={onClose} className="flex-1 py-4 bg-slate-100 text-slate-400 rounded-2xl text-[11px] font-black uppercase italic min-w-[120px]">Kapat</button>
          
          {/* İptal Butonu: Sahibi görebilir, iptal edilmemişse VE bordro kilidi yoksa */}
          {isOwner && !isCancelled && !isLockedByPayroll && (
            <button
              onClick={() => setShowCancelModal(true)}
              className="flex-1 flex items-center justify-center gap-2 py-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl text-[11px] font-black uppercase italic transition-all shadow-xl shadow-red-600/20 min-w-[120px]"
              disabled={isCancelling}
            >
              <AlertCircle className="w-4 h-4" />
              İZNİMİ İPTAL ET
            </button>
          )}

          {/* HR İçin İptal Formu Onay Butonu */}
          {isHR && isCancelled && !request.isCancelFormReceived && (
            <button
              onClick={handleConfirmCancelForm}
              className="flex-1 flex items-center justify-center gap-2 py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-[11px] font-black uppercase italic transition-all shadow-xl shadow-emerald-600/20 min-w-[120px]"
            >
              <ShieldCheck className="w-4 h-4" />
              İPTAL FORMUNU ONAYLA VE BAKİYE İADE ET
            </button>
          )}
       </div>

       {showCancelModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl border border-slate-100">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-black text-red-600 uppercase italic tracking-tight">İzin İptali</h3>
              <button onClick={() => setShowCancelModal(false)} className="text-slate-400 hover:text-slate-600">
                <XCircle className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-4 bg-red-50 text-red-600 rounded-2xl text-[11px] font-black uppercase italic mb-6 border border-red-100 space-y-2">
              <p>• Bu işlem geri alınamaz.</p>
              <p>• Bakiye iadesi, form İK'ya teslim edildiğinde yapılacaktır.</p>
            </div>
            
            <div className="mb-6">
              <label className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest mb-2 block">İptal Nedeni (Zorunlu)</label>
              <textarea
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 outline-none focus:border-red-300 font-bold italic text-sm min-h-[120px]"
                placeholder="İptal nedeninizi buraya yazın..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
            </div>
            
            <div className="flex gap-3">
              <button onClick={() => setShowCancelModal(false)} className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl text-[11px] font-black uppercase italic">Vazgeç</button>
              <button onClick={handleCancelRequest} disabled={isCancelling} className="flex-1 py-4 bg-red-600 text-white rounded-2xl text-[11px] font-black uppercase italic shadow-lg shadow-red-600/30 flex justify-center items-center gap-2">
                {isCancelling ? <Loader2 className="w-4 h-4 animate-spin" /> : "Evet, İptal Et"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- NewLeaveRequestForm ---
export function NewLeaveRequestForm({ onClose, types, onRefresh }: any) {
  const { data: session } = useSession();
  const [employeeGender, setEmployeeGender] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    leaveTypeId: "",
    startDate: "",
    endDate: "",
    isHalfDay: false,
    reason: "",
    selectedApproverId: ""
  });
  const [requiredDays, setRequiredDays] = useState<number | null>(null);
  const [calculating, setCalculating] = useState(false);

  const visibleTypes = filterLeaveTypesByGender(types ?? [], employeeGender);

  useEffect(() => {
    if (!session?.user?.email) return;
    fetch("/api/employees?limit=200")
      .then((r) => r.json())
      .then((d) => {
        const me = (d.employees ?? []).find((e: any) => e.email === session.user?.email);
        if (me?.gender) setEmployeeGender(me.gender);
      })
      .catch(() => {});
  }, [session?.user?.email]);

  useEffect(() => {
    if (!visibleTypes.length || formData.leaveTypeId) return;
    const defaultId = resolveDefaultLeaveTypeId(visibleTypes);
    if (defaultId) {
      setFormData((prev) => ({ ...prev, leaveTypeId: defaultId }));
    }
  }, [visibleTypes, formData.leaveTypeId]);

  useEffect(() => {
    if (!formData.leaveTypeId) return;
    if (!visibleTypes.some((t: any) => t.id === formData.leaveTypeId)) {
      setFormData((prev) => ({ ...prev, leaveTypeId: resolveDefaultLeaveTypeId(visibleTypes) }));
    }
  }, [visibleTypes, formData.leaveTypeId]);

  useEffect(() => {
    if (formData.startDate && formData.endDate && formData.leaveTypeId) {
      setCalculating(true);
      fetch('/api/leave/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          startDate: formData.startDate,
          endDate: formData.endDate,
          leaveTypeId: formData.leaveTypeId
        })
      })
      .then(res => res.json())
      .then(data => {
        if (data.requiredDays !== undefined) {
          setRequiredDays(data.requiredDays);
        } else {
          setRequiredDays(null);
        }
      })
      .catch(() => setRequiredDays(null))
      .finally(() => setCalculating(false));
    } else {
      setRequiredDays(null);
    }
  }, [formData.startDate, formData.endDate, formData.leaveTypeId]);

  const handleSubmit = async () => {
    const selectedType = visibleTypes.find((t: any) => t.id === formData.leaveTypeId);
    const reasonRequired = selectedType?.reasonFieldRequired ?? false;
    const reasonLabel = selectedType?.reasonFieldLabel || "Açıklama";
    if (!formData.startDate || !formData.endDate || !formData.leaveTypeId || (reasonRequired && !formData.reason)) {
      alert(reasonRequired ? `${reasonLabel} dahil tüm zorunlu alanları doldurun.` : "Lütfen tüm zorunlu alanları doldurun.");
      return;
    }
    try {
      const res = await fetch('/api/leave/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        alert("Talep başarıyla iletildi.");
        if (onRefresh) onRefresh();
        onClose();
      } else {
        const d = await res.json();
        alert(d.error || "Talebiniz iletilemedi.");
      }
    } catch (err) {
      alert("Sistem hatası oluştu.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-6">
          <div className="col-span-2">
             <label className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest mb-2 block">İzin Türü</label>
             <select 
               value={formData.leaveTypeId} 
               onChange={e => setFormData({ ...formData, leaveTypeId: e.target.value })} 
               className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-bold italic"
             >
                <option value="">Seçiniz...</option>
                {visibleTypes.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
             </select>
          </div>
          <div>
             <label className="text-[10px] font-black text-slate-400 uppercase italic mb-2 block">Başlangıç Tarihi</label>
             <input type="date" value={formData.startDate} onChange={e => setFormData({ ...formData, startDate: e.target.value })} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-bold italic" />
          </div>
          <div>
             <label className="text-[10px] font-black text-slate-400 uppercase italic mb-2 block">Bitiş Tarihi</label>
             <input type="date" value={formData.endDate} onChange={e => setFormData({ ...formData, endDate: e.target.value })} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-bold italic" />
          </div>
          <div className="col-span-2">
             <label className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest mb-2 block">
               {(visibleTypes.find((t: any) => t.id === formData.leaveTypeId)?.reasonFieldLabel) || "Açıklama"}
               {(visibleTypes.find((t: any) => t.id === formData.leaveTypeId)?.reasonFieldRequired) ? " *" : ""}
             </label>
             <textarea value={formData.reason} onChange={e => setFormData({ ...formData, reason: e.target.value })} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-bold italic text-xs min-h-[100px]" placeholder={(visibleTypes.find((t: any) => t.id === formData.leaveTypeId)?.reasonFieldPlaceholder) || "İzin gerekçesi..."} />
          </div>
      </div>
      
      {requiredDays !== null && (
        <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-2xl flex items-center justify-between">
          <span className="text-[11px] font-black text-indigo-400 uppercase italic">Hesaplanan Süre</span>
          {calculating ? (
             <span className="text-indigo-600 font-bold italic text-sm">Hesaplanıyor...</span>
          ) : (
             <span className="text-indigo-600 font-bold italic text-lg">{requiredDays} Gün</span>
          )}
        </div>
      )}

      <div className="pt-8 flex gap-4">
          <button onClick={onClose} className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl text-[11px] font-black uppercase italic">Vazgeç</button>
          <button onClick={handleSubmit} disabled={calculating} className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl text-[11px] font-black uppercase italic shadow-xl shadow-indigo-600/30 disabled:opacity-50">Talebi Gönder</button>
      </div>
    </div>
  );
}
