"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { 
  X, Save, Loader2, User, Building2, Camera, Upload, Info, 
  AlertCircle, CheckCircle2, Briefcase, ShieldCheck,
  ChevronLeft, FileText, Fingerprint
} from "lucide-react";
import { useSession } from "next-auth/react";
import { EmployeeFieldConfig } from "@/lib/employee-fields";
import { clsx } from "clsx";
import { validateTCKN, validateIBAN } from "@/lib/validations";

interface Props {
  employee: any;
  onClose: () => void;
  onSuccess: () => void;
  isSuperAdmin?: boolean;
}

interface Tenant { id: string; name: string; }
interface EmployeeOption { id: string; firstName: string; lastName: string; }

function InfoTooltip({ text }: { text: string }) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative inline-flex items-center ml-1">
      <button
        type="button"
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
        className="text-slate-400 hover:text-blue-500 transition-colors"
      >
        <Info className="w-3.5 h-3.5" />
      </button>
      {show && (
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-50 w-64 bg-slate-800 text-white text-[10px] rounded-xl px-3 py-2 shadow-xl pointer-events-none leading-relaxed">
          {text}
          <span className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800" />
        </span>
      )}
    </span>
  );
}

function FieldLabel({ label, description, required }: { label: string; description?: string; required?: boolean }) {
  return (
    <label className="text-xs font-bold text-slate-600 mb-1 flex items-center gap-0.5 uppercase tracking-wide">
      {required && <span className="text-red-500 mr-0.5">★</span>}
      {label}
      {description && <InfoTooltip text={description} />}
    </label>
  );
}

const DEFAULT_DEPARTMENTS = ["Yazılım", "İnsan Kaynakları", "Pazarlama", "Satış", "Muhasebe", "Müşteri Hizmetleri", "Operasyon", "Lojistik", "Üretim", "AR-GE", "Hukuk", "İdari İşler"];
const DEFAULT_TITLES = ["Uzman", "Kıdemli Uzman", "Müdür", "Direktör", "Koordinatör", "Asistan", "Lider", "Mühendis", "Analist", "Danışman"];
const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "0+", "0-"];
const EDUCATION_LEVELS = ["İlköğretim", "Lise", "Önlisans", "Lisans", "Yüksek Lisans", "Doktora"];
const CONTRACT_TYPES = ["Tam Zamanlı", "Yarı Zamanlı", "Belirli Süreli", "Belirsiz Süreli", "Stajyer", "Freelance"];
const GENDERS = [{ value: "MALE", label: "Erkek" }, { value: "FEMALE", label: "Kadın" }, { value: "OTHER", label: "Diğer" }];
const SALARY_TYPES = [{ value: "NET", label: "Net" }, { value: "GROSS", label: "Brüt" }];
const MIN_WAGE = 20002.50;

export default function EditEmployeeModal({ employee, onClose, onSuccess, isSuperAdmin }: Props) {
  const { data: session, update: updateSession } = useSession();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<any>(() => {
     const initial = { ...employee };
     ["birthDate", "hireDate", "seniorityDate", "terminationDate"].forEach(key => {
        if (initial[key]) initial[key] = new Date(initial[key]).toISOString().split('T')[0];
     });
     return initial;
  });
  
  const [fieldConfig, setFieldConfig] = useState<EmployeeFieldConfig[]>([]);
  const fieldConfigRef = useRef<EmployeeFieldConfig[]>([]);

  useEffect(() => {
    fieldConfigRef.current = fieldConfig;
  }, [fieldConfig]);

  const [photoPreview, setPhotoPreview] = useState<string>(employee.photoUrl || "");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [departments, setDepartments] = useState<string[]>(DEFAULT_DEPARTMENTS);
  const [titles, setTitles] = useState<string[]>(DEFAULT_TITLES);

  const activeTenantId = employee.tenantId;

  useEffect(() => {
    const fetchSettings = async () => {
      const res = await fetch(`/api/admin/employees/settings?tenantId=${activeTenantId || ""}`);
      const data = await res.json();
      if (data.config) {
        setFieldConfig(data.config.filter((f: any) => f.required !== "NOT_NEEDED").sort((a: any, b: any) => a.order - b.order));
      }
    };

    const fetchOrgData = async () => {
      if (!activeTenantId) return;
      try {
        const [deptRes, posRes] = await Promise.all([
          fetch(`/api/admin/departments?tenantId=${activeTenantId}`),
          fetch(`/api/admin/positions?tenantId=${activeTenantId}`)
        ]);
        const deptData = await deptRes.json();
        const posData = await posRes.json();
        if (deptData.departments?.length > 0) setDepartments(deptData.departments.map((d: any) => d.name));
        if (posData.positions?.length > 0) setTitles(posData.positions.map((p: any) => p.name));
      } catch (error) {
        console.error("Error fetching org data:", error);
      }
    };
    fetchSettings();
    fetchOrgData();
  }, [activeTenantId]);

  useEffect(() => {
    if (!activeTenantId) return;
    fetch(`/api/employees?tenantId=${activeTenantId}&limit=200`)
      .then((r) => r.json())
      .then((d) => setEmployees(d.employees ?? []));
  }, [activeTenantId]);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
    setUploadingPhoto(true);
    const fd = new FormData();
    fd.append("photo", file);
    try {
      const res = await fetch("/api/employees/upload-photo", { method: "POST", body: fd });
      const data = await res.json();
      if (data.url) setForm((prev: any) => ({ ...prev, photoUrl: data.url }));
      else setError(data.error ?? "Fotoğraf yüklenemedi.");
    } catch { setError("Fotoğraf yüklenemedi."); }
    setUploadingPhoto(false);
  };

  const validateField = useCallback((key: string, value: any, currentForm: any) => {
    // Find the field config to check if it's required
    const field = fieldConfigRef.current.find(f => f.key === key);
    const isRequired = field?.required === "REQUIRED";
    
    let err = "";
    const hasValue = value !== undefined && value !== null && String(value).trim() !== "";

    if (key === "nationalId" && hasValue) {
      if (!validateTCKN(String(value))) err = "Geçersiz TCKN formatı.";
    } else if (key === "iban" && hasValue) {
      if (!validateIBAN(String(value))) err = "Geçersiz IBAN formatı.";
    } else if (key === "salary" && hasValue) {
      const num = parseFloat(value);
      if (currentForm.contractType === "Tam Zamanlı" && num < MIN_WAGE) {
        err = `Asgari ücretten (${MIN_WAGE} TL) düşük olamaz.`;
      }
    } else if (key === "birthDate" && hasValue) {
      const birth = new Date(value);
      const now = new Date();
      if (birth > now) err = "Doğum tarihi gelecekte olamaz.";
      if (now.getFullYear() - birth.getFullYear() < 15) err = "Çalışan en az 15 yaşında olmalıdır.";
    }

    setValidationErrors(prev => {
      if (err) return { ...prev, [key]: err };
      const next = { ...prev };
      delete next[key];
      return next;
    });
    return err;
  }, []);

  const validateForm = () => {
    const errors: Record<string, string> = {};
    fieldConfig.forEach(field => {
      const value = field.key === "photo" ? form.photoUrl : form[field.key];
      const isRequired = field.required === "REQUIRED";
      const hasValue = value !== undefined && value !== null && String(value).trim() !== "";

      if (isRequired && !hasValue) {
        errors[field.key] = "Bu alan zorunludur.";
      } else if (hasValue) {
        const err = validateField(field.key, value, form);
        if (err) errors[field.key] = err;
      }
    });
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!validateForm()) {
      setError("Lütfen formdaki hataları düzeltin.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/employees", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Güncelleme başarısız.");
      } else {
        // If updating self, refresh session
        if (session?.user?.email === employee.email) {
          await updateSession();
        }
        onSuccess();
      }
    } catch (err) {
      setError("Bağlantı hatası oluştu.");
    } finally {
      setSaving(false);
    }
  };

  const f = useCallback((field: string, value: any) => {
    setForm((prev: any) => {
      const next = { ...prev, [field]: value };
      validateField(field, value, next);
      return next;
    });
  }, [validateField]);

  const inputCls = "w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white transition-all";
  const selectCls = `${inputCls} cursor-pointer`;

  const renderField = (field: EmployeeFieldConfig) => {
    if (field.key === "photo") {
      return (
        <div key={field.key} className="col-span-2 bg-slate-50/50 p-4 rounded-2xl border border-slate-100 flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center overflow-hidden border-2 border-white shadow-sm shrink-0">
            {photoPreview ? (
              <img src={photoPreview} alt="Önizleme" className="w-full h-full object-cover" />
            ) : (
              <Camera className="w-6 h-6 text-white/60" />
            )}
          </div>
          <div className="flex-1">
            <FieldLabel label={field.label} description={field.description} required={field.required === "REQUIRED"} />
            <div className="flex items-center gap-2 mt-1">
              <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploadingPhoto} className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold text-slate-600 hover:bg-gray-50 transition-colors">
                {uploadingPhoto ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                {uploadingPhoto ? "Yükleniyor..." : "Değiştir"}
              </button>
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
          </div>
        </div>
      );
    }
    const isRequired = field.required === "REQUIRED";
    const hasError = !!validationErrors[field.key];
    return (
      <div key={field.key} className={clsx(field.type === "long-text" ? "col-span-2" : "col-span-1")}>
        <div className="flex items-center justify-between mb-1">
          <FieldLabel label={field.label} description={field.description} required={isRequired} />
          {hasError && <span className="text-[10px] font-bold text-red-500 animate-pulse">{validationErrors[field.key]}</span>}
        </div>
        {field.type === "select" && (
          <select value={form[field.key] || ""} onChange={(e) => f(field.key, e.target.value)} className={selectCls}>
            <option value="">Seçin...</option>
            {field.key === "department" && departments.map(d => <option key={d} value={d}>{d}</option>)}
            {field.key === "gender" && GENDERS.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
            {field.key === "bloodType" && BLOOD_TYPES.map(b => <option key={b} value={b}>{b}</option>)}
            {field.key === "educationLevel" && EDUCATION_LEVELS.map(e => <option key={e} value={e}>{e}</option>)}
            {field.key === "contractType" && CONTRACT_TYPES.map(c => <option key={c} value={c}>{c}</option>)}
            {field.key === "title" && titles.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        )}
        {field.type === "user-select" && (
          <select value={form[field.key] || ""} onChange={(e) => f(field.key, e.target.value)} className={selectCls}>
            <option value="">Seçin...</option>
            {employees.filter(emp => emp.id !== form.id).map(emp => <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>)}
          </select>
        )}
        {field.type === "date" && (
          <input type="date" value={form[field.key] || ""} onChange={(e) => f(field.key, e.target.value)} className={inputCls} />
        )}
        {field.type === "currency" && (
          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">₺</span>
              <input type="text" value={form[field.key] || ""} onChange={(e) => f(field.key, e.target.value.replace(/[^0-9.]/g, ""))} className={clsx(inputCls, "pr-8 font-mono")} />
            </div>
            <select value={form.salaryType || "NET"} onChange={(e) => f("salaryType", e.target.value)} className="w-24 border border-gray-200 rounded-xl px-2 py-2 text-xs font-bold text-slate-600 bg-slate-50">
              {SALARY_TYPES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
        )}
        {(field.type === "text" || field.type === "tel" || field.type === "number") && (
          <input
            type="text"
            value={form[field.key] || ""}
            onChange={(e) => f(field.key, e.target.value)}
            className={clsx(inputCls, hasError && "border-red-300 ring-2 ring-red-50")}
            disabled={field.key === "email"}
          />
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden z-10 flex flex-col max-h-[90vh]">
        <div className="bg-white px-8 py-6 flex items-center justify-between border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><User className="w-5 h-5" /></div>
            <div>
              <h2 className="text-slate-900 font-black text-xl tracking-tight">Personel Bilgilerini Düzenle</h2>
              <p className="text-slate-500 text-xs font-medium">{employee.firstName} {employee.lastName} profili güncelleniyor.</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors p-2 rounded-xl hover:bg-slate-50"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-2xl flex flex-col gap-2 shadow-sm animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-5 h-5" />
                <span className="font-bold text-sm">{error}</span>
              </div>
              {Object.keys(validationErrors).length > 0 && (
                <div className="ml-8 grid grid-cols-2 gap-x-4 gap-y-1">
                  {Object.keys(validationErrors).map(key => {
                    const field = fieldConfig.find(f => f.key === key);
                    return (
                      <div key={key} className="text-[10px] font-bold flex items-center gap-1.5 opacity-80 uppercase tracking-tight">
                        <span className="w-1 h-1 rounded-full bg-red-400 shrink-0" />
                        {field?.label || key}: <span className="italic font-medium normal-case opacity-70">{validationErrors[key]}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
          <div className="grid grid-cols-2 gap-x-6 gap-y-5">{fieldConfig.map(renderField)}</div>
        </form>
        <div className="px-8 py-6 border-t border-gray-100 flex gap-4 shrink-0 bg-gray-50/50">
          <button type="button" onClick={onClose} className="flex-1 py-3 bg-white border border-gray-200 text-slate-700 rounded-2xl font-bold text-sm hover:bg-gray-50">Vazgeç</button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex-[2] flex items-center justify-center gap-2 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold text-sm transition-all shadow-lg"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Değişiklikleri Kaydet
          </button>
        </div>
      </div>
    </div>
  );
}
