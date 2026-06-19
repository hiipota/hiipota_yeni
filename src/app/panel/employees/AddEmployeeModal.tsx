"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { X, Save, Loader2, User, Building2, Camera, Upload, Info, AlertCircle, CheckCircle2, Fingerprint, Briefcase, ShieldCheck, FileText } from "lucide-react";
import { useSession } from "next-auth/react";
import { EmployeeFieldConfig } from "@/lib/employee-fields";
import { clsx } from "clsx";
import { validateTCKN, validateIBAN } from "@/lib/validations";
import TenantSelector from "@/components/TenantSelector";

interface Props { onClose: () => void; onSuccess: () => void; isSuperAdmin?: boolean; }

export default function AddEmployeeModal({ onClose, onSuccess, isSuperAdmin }: Props) {
  const { data: session } = useSession();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<any>({ contractType: "Tam Zamanlı", salaryType: "NET" });
  const [fieldConfig, setFieldConfig] = useState<EmployeeFieldConfig[]>([]);
  const [photoPreview, setPhotoPreview] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [tenants, setTenants] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [showPreview, setShowPreview] = useState(false);
  const [orgData, setOrgData] = useState<{ depts: string[], titles: string[] }>({ depts: [], titles: [] });
  const [customRoles, setCustomRoles] = useState<any[]>([]);

  const activeTenantId = isSuperAdmin ? form.tenantId : session?.user?.tenantId;

  useEffect(() => {
    const fetchInitData = async () => {
      const [confRes, tenantRes] = await Promise.all([
        fetch(`/api/admin/employees/settings?tenantId=${activeTenantId || ""}`),
        isSuperAdmin ? fetch("/api/admin/tenants") : Promise.resolve(null)
      ]);
      const confData = await confRes.json();
      if (confData.config) setFieldConfig(confData.config.filter((f: any) => f.showOnEntry).sort((a: any, b: any) => a.order - b.order));
      if (tenantRes) { const d = await tenantRes.json(); setTenants(d.tenants || []); }
    };
    fetchInitData();
  }, [activeTenantId, isSuperAdmin]);

  useEffect(() => {
    if (!activeTenantId) return;
    fetch(`/api/employees?tenantId=${activeTenantId}&limit=200`).then(r => r.json()).then(d => setEmployees(d.employees || []));
    fetch(`/api/admin/departments?tenantId=${activeTenantId}`).then(r => r.json()).then(d => setOrgData(prev => ({ ...prev, depts: d.departments?.map((x: any) => x.name) || [] })));
    fetch(`/api/admin/positions?tenantId=${activeTenantId}`).then(r => r.json()).then(d => setOrgData(prev => ({ ...prev, titles: d.positions?.map((x: any) => x.name) || [] })));
    fetch(`/api/tenant/me`).then(r=>r.json()).then(d => {
      let s = {}; try { s = JSON.parse(d.settingsJson || "{}"); } catch(e){}
      setCustomRoles(s.customRoles || []);
    });
  }, [activeTenantId]);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    const fd = new FormData(); fd.append("photo", file);
    try {
      const res = await fetch("/api/employees/upload-photo", { method: "POST", body: fd });
      const data = await res.json();
      if (data.url) { setForm(p => ({ ...p, photoUrl: data.url })); setPhotoPreview(data.url); }
    } catch (e) {}
    setUploadingPhoto(false);
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    fieldConfig.forEach(f => {
      if (f.required === "REQUIRED" && !form[f.key] && f.key !== "photo") errs[f.key] = "Zorunlu alan";
      if (f.key === "nationalId" && form[f.key] && !validateTCKN(form[f.key])) errs[f.key] = "Geçersiz TCKN";
      if (f.key === "iban" && form[f.key] && !validateIBAN(form[f.key])) errs[f.key] = "Geçersiz IBAN";
    });
    setValidationErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    const res = await fetch("/api/employees", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    if (res.ok) onSuccess(); else { const d = await res.json(); setError(d.error || "Hata oluştu."); }
    setSaving(false);
  };

  const renderInput = (field: EmployeeFieldConfig) => {
    const common = {
      value: form[field.key] || "",
      onChange: (e: any) => setForm({ ...form, [field.key]: e.target.value }),
      className: clsx("w-full border rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-slate-500 outline-none transition-all", validationErrors[field.key] ? "border-red-500" : "border-gray-200")
    };

    if (field.type === "select") {
      let options: any[] = [];
      if (field.key === "department") options = orgData.depts;
      else if (field.key === "title") options = orgData.titles;
      else if (field.key === "gender") options = ["MALE", "FEMALE"];
      else if (field.key === "bloodType") options = ["A+", "A-", "B+", "B-", "AB+", "AB-", "0+", "0-"];
      return <select {...common}><option value="">Seçin...</option>{options.map(o => <option key={o} value={o}>{o}</option>)}</select>;
    }
    
    if (field.type === "user-select") {
      return <select {...common}><option value="">Seçin...</option>{employees.map(e => <option key={e.id} value={e.id}>{e.firstName} {e.lastName}</option>)}</select>;
    }

    return <input type={field.type === "date" ? "date" : "text"} {...common} />;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        <div className="px-8 py-6 border-b flex justify-between items-center bg-white">
          <div><h2 className="font-black text-xl">Yeni Personel Kaydı</h2><p className="text-xs text-slate-500">Sisteme yeni çalışan profili ekleyin.</p></div>
          <button onClick={onClose} className="p-2 hover:bg-slate-50 rounded-xl"><X className="w-5 h-5 text-slate-400" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-6">
          {error && <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm font-bold flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
          
          {isSuperAdmin && (
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600">ŞİRKET</label>
              <TenantSelector
                variant="light"
                tenants={tenants}
                selectedTenantId={form.tenantId || null}
                onSelect={(id) => setForm({ ...form, tenantId: id || "" })}
                showAllOption={false}
                placeholder="Şirket seçin..."
                fullWidth
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-6">

          {customRoles.length > 0 && (
            <div className="space-y-1 col-span-2">
              <label className="text-xs font-bold text-slate-600 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-green-500" /> DİNAMİK KURUMSAL ROL (OPSİYONEL)
              </label>
              <select 
                value={form.custom_Role_ID || ""} 
                onChange={e => setForm({...form, custom_Role_ID: e.target.value})} 
                className="w-full border border-green-200 bg-green-50/30 rounded-xl px-3 py-2 text-sm focus:border-green-500 outline-none"
              >
                <option value="">Standart Rol (Rol Atanmasın)</option>
                {customRoles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <p className="text-[10px] text-slate-500">Personelin sadece yetkili olduğu ekranları görebilmesi için Süper Admin tarafından tanımlanan özel rolleri atayabilirsiniz.</p>
            </div>
          )}
  
            <div className="col-span-2 p-4 bg-slate-50 rounded-2xl flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-slate-500 flex items-center justify-center overflow-hidden border-2 border-white">{photoPreview ? <img src={photoPreview} className="w-full h-full object-cover" /> : <Camera className="w-6 h-6 text-white/50" />}</div>
              <button onClick={() => fileInputRef.current?.click()} className="px-4 py-2 bg-white border rounded-lg text-xs font-bold hover:bg-gray-50 transition-all disabled:opacity-50" disabled={uploadingPhoto}>{uploadingPhoto ? "Yükleniyor..." : "Fotoğraf Yükle"}</button>
              <input ref={fileInputRef} type="file" className="hidden" onChange={handlePhotoChange} />
            </div>
            {fieldConfig.map(f => (
              <div key={f.key} className={clsx(f.type === "long-text" && "col-span-2")}>
                <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block">{f.label} {f.required === "REQUIRED" && "*"}</label>
                {renderInput(f)}
                {validationErrors[f.key] && <p className="text-[10px] text-red-500 mt-1 font-bold">{validationErrors[f.key]}</p>}
              </div>
            ))}
          </div>
        </div>

        <div className="px-8 py-6 bg-gray-50 flex gap-4">
          <button onClick={onClose} className="flex-1 py-3 bg-white border rounded-2xl font-bold text-sm">Vazgeç</button>
          <button onClick={handleSubmit} disabled={saving} className="flex-1 py-3 bg-slate-800 text-white rounded-2xl font-bold text-sm shadow-lg shadow-slate-200 disabled:opacity-50">
            {saving ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Kaydı Tamamla"}
          </button>
        </div>
      </div>
    </div>
  );
}
