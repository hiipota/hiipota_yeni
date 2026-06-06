"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowLeft, Camera, Plus, Trash2, Save, AlertCircle, Building2, User, Phone, MapPin, GraduationCap, Briefcase, FileText, Settings2, Loader2 } from "lucide-react";
import clsx from "clsx";
import { toast } from "sonner";

function QuickManagerModal({ type, onClose, onRefresh }: { type: "department"|"position", onClose: () => void, onRefresh: () => void }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newItem, setNewItem] = useState("");
  const [saving, setSaving] = useState(false);
  const title = type === "department" ? "Departman" : "Unvan";
  const apiPath = type === "department" ? "/api/admin/departments" : "/api/admin/positions";

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    setLoading(true);
    const res = await fetch(apiPath);
    const data = await res.json();
    setItems(data.departments || data.positions || []);
    setLoading(false);
  };

  const handleAdd = async () => {
    if (!newItem.trim()) return;
    setSaving(true);
    const res = await fetch(apiPath, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newItem.trim() })
    });
    if (res.ok) {
      setNewItem("");
      await fetchItems();
      onRefresh();
    } else {
      const data = await res.json();
      toast.error(data.error || "Ekleme başarısız.");
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Bu kaydı silmek istediğinize emin misiniz?")) return;
    const res = await fetch(`${apiPath}?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      await fetchItems();
      onRefresh();
    } else {
      const data = await res.json();
      toast.error(data.error || "Silme başarısız.");
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col">
        <div className="p-4 bg-slate-50 border-b flex items-center justify-between">
          <h3 className="font-bold text-slate-800">{title} Yönetimi</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">✕</button>
        </div>
        <div className="p-6 flex-1 flex flex-col gap-4">
          <div className="flex gap-2">
            <input value={newItem} onChange={e => setNewItem(e.target.value)} placeholder={`Yeni ${title} Adı`} className="flex-1 border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
            <button onClick={handleAdd} disabled={saving} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-indigo-700 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Ekle
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto max-h-60 border rounded-xl bg-slate-50">
            {loading ? <div className="p-4 text-center text-sm text-slate-500">Yükleniyor...</div> : (
              items.length === 0 ? <div className="p-4 text-center text-sm text-slate-500">Kayıt bulunamadı.</div> : (
                <ul className="divide-y">
                  {items.map(item => (
                    <li key={item.id} className="p-3 flex justify-between items-center bg-white hover:bg-slate-50">
                      <span className="text-sm font-medium">{item.name}</span>
                      <button onClick={() => handleDelete(item.id)} className="text-red-400 hover:text-red-600 p-1"><Trash2 className="w-4 h-4" /></button>
                    </li>
                  ))}
                </ul>
              )
            )}
          </div>
        </div>
        <div className="p-4 border-t bg-slate-50 flex justify-end">
          <button onClick={onClose} className="px-4 py-2 bg-slate-200 text-slate-700 font-bold text-sm rounded-lg hover:bg-slate-300">Bitti</button>
        </div>
      </div>
    </div>
  );
}

export default function NewEmployeePage() {
  const router = useRouter();
  const { data: session } = useSession();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<any>({
    contractType: "Belirsiz Süreli",
    salaryType: "NET",
    workMode: "Ofis",
    gender: "",
    educationLevel: "",
    department: "",
    title: "",
    militaryStatus: "",
    hrNotes: ""
  });

  const [experiences, setExperiences] = useState<any[]>([]);
  
  const [photoPreview, setPhotoPreview] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [departments, setDepartments] = useState<any[]>([]);
  const [positions, setPositions] = useState<any[]>([]);
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState("");

  const [managerType, setManagerType] = useState<"department"|"position"|null>(null);

  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const draft = localStorage.getItem("employeeDraft");
    if (draft) {
      if (window.confirm("Kaydedilmemiş bir personel taslağı bulundu. Devam etmek ister misiniz?")) {
        const parsed = JSON.parse(draft);
        setForm(parsed.form || {});
        setExperiences(parsed.experiences || []);
        if (parsed.form?.photoUrl) setPhotoPreview(parsed.form.photoUrl);
      } else {
        localStorage.removeItem("employeeDraft");
      }
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      if (form.firstName || form.lastName || form.email) {
        localStorage.setItem("employeeDraft", JSON.stringify({ form, experiences }));
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [form, experiences]);

  const loadDropdowns = async () => {
    fetch('/api/admin/departments').then(r => r.json()).then(d => setDepartments(d.departments || []));
    fetch('/api/admin/positions').then(r => r.json()).then(d => setPositions(d.positions || []));
  };

  useEffect(() => {
    loadDropdowns();
  }, []);

  const handleChange = (field: string, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
  };

  const handleExpChange = (index: number, field: string, value: any) => {
    const newExp = [...experiences];
    newExp[index][field] = value;
    setExperiences(newExp);
  };

  const addExperience = () => setExperiences([...experiences, { companyName: "", startDate: "", endDate: "", sector: "", position: "" }]);
  const removeExperience = (index: number) => setExperiences(experiences.filter((_, i) => i !== index));

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    const fd = new FormData(); fd.append("photo", file);
    try {
      const res = await fetch("/api/employees/upload-photo", { method: "POST", body: fd });
      const data = await res.json();
      if (data.url) { 
        handleChange("photoUrl", data.url); 
        setPhotoPreview(data.url); 
      }
    } catch (err) {}
    setUploadingPhoto(false);
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.firstName) errs.firstName = "Ad alanı zorunludur.";
    if (!form.lastName) errs.lastName = "Soyad alanı zorunludur.";
    if (!form.email) errs.email = "E-posta alanı zorunludur.";
    if (!form.nationalId) errs.nationalId = "TCKN zorunludur.";
    else if (form.nationalId.length !== 11) errs.nationalId = "TCKN 11 haneli olmalıdır.";
    
    if (form.iban && form.iban.replace(/\s/g, '').length !== 26) errs.iban = "Geçersiz IBAN.";

    experiences.forEach((exp, i) => {
      if (!exp.companyName) errs[`exp_${i}_companyName`] = "Şirket adı zorunlu.";
      if (!exp.startDate) errs[`exp_${i}_startDate`] = "Başlama tarihi zorunlu.";
    });

    setErrors(errs);
    return errs;
  };

  const handleSubmit = async () => {
    setGlobalError("");
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      const firstErrorKey = Object.keys(errs)[0];
      const el = document.getElementById(`field_${firstErrorKey}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setSaving(true);
    const payload = { ...form, previousExperiences: experiences };
    const res = await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      localStorage.removeItem("employeeDraft");
      router.push("/panel/employees");
      router.refresh();
    } else {
      const data = await res.json();
      setGlobalError(data.error || "Bir hata oluştu.");
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setSaving(false);
  };

  const handleIbanChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!val.startsWith('TR')) val = 'TR' + val;
    val = val.match(/.{1,4}/g)?.join(' ') || val;
    handleChange("iban", val.substring(0, 32));
  };

  const InputField = ({ id, label, type = "text", required = false, value, onChange, placeholder = "", half = false }) => (
    <div id={`field_${id}`} className={clsx("flex flex-col", half ? "col-span-1" : "col-span-2")}>
      <label className="text-xs font-bold text-slate-500 mb-1">{label} {required && <span className="text-red-500">*</span>}</label>
      <input type={type} value={value || ""} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className={clsx("w-full border rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all", errors[id] ? "border-red-500 bg-red-50" : "border-slate-200 hover:border-indigo-300")}
      />
      {errors[id] && <span className="text-xs text-red-500 mt-1 font-bold">{errors[id]}</span>}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {managerType && <QuickManagerModal type={managerType} onClose={() => setManagerType(null)} onRefresh={loadDropdowns} />}
      <div className="bg-white border-b px-8 py-4 flex items-center justify-between sticky top-0 z-40 shadow-sm">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><ArrowLeft className="w-5 h-5" /></button>
          <div>
            <h1 className="text-xl font-black text-slate-800">Yeni Personel Kaydı</h1>
            <p className="text-xs text-slate-500">Çalışan profili ve iş sözleşmesi detayları</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={handleSubmit} disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-full font-bold text-sm shadow-lg shadow-indigo-200 transition-all flex items-center gap-2 disabled:opacity-50">
            <Save className="w-4 h-4" /> {saving ? "Kaydediliyor..." : "Profili Oluştur"}
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-8 py-8 grid grid-cols-12 gap-8" ref={formRef}>
        <div className="col-span-8 space-y-8">
          {globalError && <div className="p-4 bg-red-100 text-red-700 rounded-2xl flex items-center gap-3 font-bold"><AlertCircle className="w-5 h-5"/> {globalError}</div>}
          
          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b">
              <div className="p-2 bg-blue-100 text-blue-600 rounded-lg"><User className="w-5 h-5" /></div>
              <h2 className="text-lg font-bold">Kişisel Bilgiler</h2>
            </div>
            
            <div className="grid grid-cols-2 gap-6">
              <InputField id="firstName" label="Ad" required value={form.firstName} onChange={(v) => handleChange("firstName", v)} half />
              <InputField id="lastName" label="Soyad" required value={form.lastName} onChange={(v) => handleChange("lastName", v)} half />
              <InputField id="nationalId" label="TC Kimlik No" required value={form.nationalId} onChange={(v) => handleChange("nationalId", v.replace(/\D/g, '').substring(0, 11))} half />
              <InputField id="birthDate" label="Doğum Tarihi" type="date" value={form.birthDate} onChange={(v) => handleChange("birthDate", v)} half />
              
              <div className="flex flex-col col-span-1">
                <label className="text-xs font-bold text-slate-500 mb-1">Cinsiyet</label>
                <select value={form.gender || ""} onChange={(e) => handleChange("gender", e.target.value)} className="w-full border rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all border-slate-200">
                  <option value="">Seçiniz</option><option value="Erkek">Erkek</option><option value="Kadın">Kadın</option><option value="Diğer">Diğer</option>
                </select>
              </div>
              <div className="flex flex-col col-span-1">
                <label className="text-xs font-bold text-slate-500 mb-1">Kan Grubu</label>
                <select value={form.bloodType || ""} onChange={(e) => handleChange("bloodType", e.target.value)} className="w-full border rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all border-slate-200">
                  <option value="">Seçiniz</option><option value="A+">A+</option><option value="A-">A-</option><option value="B+">B+</option><option value="B-">B-</option><option value="AB+">AB+</option><option value="AB-">AB-</option><option value="0+">0+</option><option value="0-">0-</option>
                </select>
              </div>
              
              {form.gender === "Erkek" && (
                <div className="flex flex-col col-span-1">
                  <label className="text-xs font-bold text-slate-500 mb-1">Askerlik Durumu</label>
                  <select value={form.militaryStatus || ""} onChange={(e) => handleChange("militaryStatus", e.target.value)} className="w-full border rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all border-slate-200">
                    <option value="">Seçiniz</option><option value="Yapıldı">Yapıldı</option><option value="Muaf">Muaf</option><option value="Tecilli">Tecilli</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b">
              <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg"><Phone className="w-5 h-5" /></div>
              <h2 className="text-lg font-bold">İletişim Bilgileri</h2>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <InputField id="email" label="E-Posta (Şirket/Kişisel)" required value={form.email} onChange={(v) => handleChange("email", v)} half />
              <InputField id="phone" label="Telefon" value={form.phone} onChange={(v) => handleChange("phone", v.replace(/[^\d\s\(\)\+]/g, ''))} placeholder="+90 (5XX) XXX XX XX" half />
              <div className="col-span-2">
                <InputField id="address" label="Açık Adres" value={form.address} onChange={(v) => handleChange("address", v)} />
              </div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b">
              <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg"><Building2 className="w-5 h-5" /></div>
              <h2 className="text-lg font-bold">Kurum ve Çalışma Bilgileri</h2>
            </div>
            <div className="grid grid-cols-2 gap-6">
              
              <div className="flex flex-col col-span-1">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-500">Departman</label>
                  <button onClick={() => setManagerType("department")} type="button" className="text-xs font-bold text-indigo-600 flex items-center gap-1 hover:underline"><Settings2 className="w-3 h-3"/> Hızlı Ekle/Düzenle</button>
                </div>
                <select value={form.department || ""} onChange={(e) => handleChange("department", e.target.value)} className={clsx("w-full border rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all", errors.department ? "border-red-500 bg-red-50" : "border-slate-200 hover:border-indigo-300")}>
                  <option value="">Seçiniz</option>
                  {departments.map((o: any) => <option key={o.id || o} value={o.name || o}>{o.name || o}</option>)}
                </select>
                {errors.department && <span className="text-xs text-red-500 mt-1 font-bold">{errors.department}</span>}
              </div>

              <div className="flex flex-col col-span-1">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-500">Unvan</label>
                  <button onClick={() => setManagerType("position")} type="button" className="text-xs font-bold text-indigo-600 flex items-center gap-1 hover:underline"><Settings2 className="w-3 h-3"/> Hızlı Ekle/Düzenle</button>
                </div>
                <select value={form.title || ""} onChange={(e) => handleChange("title", e.target.value)} className={clsx("w-full border rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all", errors.title ? "border-red-500 bg-red-50" : "border-slate-200 hover:border-indigo-300")}>
                  <option value="">Seçiniz</option>
                  {positions.map((o: any) => <option key={o.id || o} value={o.name || o}>{o.name || o}</option>)}
                </select>
                {errors.title && <span className="text-xs text-red-500 mt-1 font-bold">{errors.title}</span>}
              </div>

              <div className="flex flex-col col-span-1">
                <label className="text-xs font-bold text-slate-500 mb-1">Çalışma Modeli</label>
                <select value={form.workMode || "Çalışma Modeli"} onChange={(e) => handleChange("workMode", e.target.value)} className="w-full border rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all border-slate-200">
                  <option value="">Seçiniz</option><option value="Ofis">Ofis</option><option value="Hibrit">Hibrit</option><option value="Uzaktan (Remote)">Uzaktan (Remote)</option>
                </select>
              </div>

              <div className="flex flex-col col-span-1">
                <label className="text-xs font-bold text-slate-500 mb-1">Sözleşme Tipi</label>
                <select value={form.contractType || ""} onChange={(e) => handleChange("contractType", e.target.value)} className="w-full border rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all border-slate-200">
                  <option value="">Seçiniz</option><option value="Belirsiz Süreli">Belirsiz Süreli</option><option value="Belirli Süreli">Belirli Süreli</option><option value="Yarı Zamanlı">Yarı Zamanlı</option><option value="Stajyer">Stajyer</option>
                </select>
              </div>
              
              <InputField id="hireDate" label="İşe Başlama Tarihi" type="date" value={form.hireDate} onChange={(v) => handleChange("hireDate", v)} half />
              {form.contractType === "Belirli Süreli" && (
                <InputField id="terminationDate" label="Sözleşme Bitiş Tarihi" type="date" value={form.terminationDate} onChange={(v) => handleChange("terminationDate", v)} half />
              )}
              
              <div className="col-span-2 flex flex-col">
                <label className="text-xs font-bold text-slate-500 mb-1">Maaş IBAN</label>
                <input value={form.iban || ""} onChange={handleIbanChange} placeholder="TRXX XXXX XXXX XXXX XXXX XXXX XX"
                  className={clsx("w-full border rounded-xl px-4 py-3 font-mono text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all", errors.iban ? "border-red-500" : "border-slate-200")}
                />
                {errors.iban && <span className="text-xs text-red-500 mt-1 font-bold">{errors.iban}</span>}
              </div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b">
              <div className="p-2 bg-purple-100 text-purple-600 rounded-lg"><Briefcase className="w-5 h-5" /></div>
              <h2 className="text-lg font-bold">Eğitim ve İş Geçmişi</h2>
            </div>
            
            <div className="flex flex-col col-span-2 mb-8">
              <label className="text-xs font-bold text-slate-500 mb-1">Eğitim Seviyesi</label>
              <select value={form.educationLevel || ""} onChange={(e) => handleChange("educationLevel", e.target.value)} className="w-full border rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all border-slate-200">
                <option value="">Seçiniz</option><option value="İlköğretim">İlköğretim</option><option value="Lise">Lise</option><option value="Ön Lisans">Ön Lisans</option><option value="Lisans">Lisans</option><option value="Yüksek Lisans">Yüksek Lisans</option><option value="Doktora">Doktora</option>
              </select>
            </div>

            <div className="mt-8">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-sm text-slate-700">Önceki İş Deneyimleri</h3>
                <button onClick={addExperience} className="text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors"><Plus className="w-3 h-3"/> Yeni Ekle</button>
              </div>

              {experiences.length === 0 ? (
                <div className="text-center py-6 border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 text-sm">Henüz iş deneyimi eklenmedi.</div>
              ) : (
                <div className="space-y-4">
                  {experiences.map((exp, i) => (
                    <div key={i} className="p-5 border border-slate-200 rounded-2xl bg-slate-50 relative group">
                      <button onClick={() => removeExperience(i)} className="absolute top-4 right-4 text-slate-400 hover:text-red-500 transition-colors p-1"><Trash2 className="w-4 h-4" /></button>
                      <div className="grid grid-cols-2 gap-4 mr-8">
                        <div id={`field_exp_${i}_companyName`}>
                          <label className="text-xs font-bold text-slate-500 mb-1">Şirket Adı *</label>
                          <input className={clsx("w-full border p-2 rounded-lg text-sm outline-none", errors[`exp_${i}_companyName`] ? "border-red-500" : "border-slate-300")} value={exp.companyName} onChange={e => handleExpChange(i, "companyName", e.target.value)} />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-slate-500 mb-1">Sektör</label>
                          <input className="w-full border border-slate-300 p-2 rounded-lg text-sm outline-none" value={exp.sector} onChange={e => handleExpChange(i, "sector", e.target.value)} />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-slate-500 mb-1">Pozisyon</label>
                          <input className="w-full border border-slate-300 p-2 rounded-lg text-sm outline-none" value={exp.position} onChange={e => handleExpChange(i, "position", e.target.value)} />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div id={`field_exp_${i}_startDate`}>
                            <label className="text-xs font-bold text-slate-500 mb-1">Başlama *</label>
                            <input type="date" className={clsx("w-full border p-2 rounded-lg text-sm outline-none", errors[`exp_${i}_startDate`] ? "border-red-500" : "border-slate-300")} value={exp.startDate} onChange={e => handleExpChange(i, "startDate", e.target.value)} />
                          </div>
                          <div>
                            <label className="text-xs font-bold text-slate-500 mb-1">Ayrılma</label>
                            <input type="date" className="w-full border border-slate-300 p-2 rounded-lg text-sm outline-none" value={exp.endDate} onChange={e => handleExpChange(i, "endDate", e.target.value)} />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b">
              <div className="p-2 bg-orange-100 text-orange-600 rounded-lg"><FileText className="w-5 h-5" /></div>
              <h2 className="text-lg font-bold">İK İç Notlar (Gizli)</h2>
            </div>
            <p className="text-xs text-slate-500 mb-3">Bu alanı yalnızca yöneticiler ve İK yetkilileri görebilir. Mülakat intibası veya özel notları buraya ekleyebilirsiniz.</p>
            <textarea value={form.hrNotes} onChange={e => handleChange("hrNotes", e.target.value)} rows={4}
              className="w-full border border-slate-200 rounded-xl p-4 text-sm focus:ring-2 focus:ring-orange-500 outline-none" placeholder="Notlarınızı buraya yazın..."
            ></textarea>
          </div>
        </div>

        <div className="col-span-4">
          <div className="sticky top-28 space-y-6">
            <div className="bg-gradient-to-b from-indigo-900 to-indigo-800 rounded-3xl p-6 shadow-xl text-white relative overflow-hidden">
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/5 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-indigo-500/20 rounded-full blur-xl"></div>
              
              <div className="relative z-10 flex flex-col items-center">
                <div className="mb-4 relative">
                  <div className="w-28 h-28 rounded-full bg-white/10 flex items-center justify-center overflow-hidden border-4 border-white/20 shadow-xl backdrop-blur-sm">
                    {photoPreview ? <img src={photoPreview} className="w-full h-full object-cover" alt="Profile" /> : <Camera className="w-10 h-10 text-white/50" />}
                  </div>
                  <button onClick={() => fileInputRef.current?.click()} className="absolute bottom-0 right-0 bg-white text-indigo-900 p-2 rounded-full shadow-lg hover:scale-110 transition-transform">
                    <Camera className="w-4 h-4" />
                  </button>
                  <input ref={fileInputRef} type="file" className="hidden" onChange={handlePhotoChange} accept="image/*" />
                </div>

                <h3 className="text-xl font-black text-center">{form.firstName || form.lastName ? `${form.firstName} ${form.lastName}` : "İsim Soyisim"}</h3>
                <p className="text-indigo-200 text-sm font-medium mt-1 text-center">{form.title || "Unvan Belirlenmedi"}</p>
                <div className="bg-white/10 px-4 py-1.5 rounded-full text-xs font-bold mt-3 border border-white/10 backdrop-blur-md">
                  {form.department || "Departman Seçilmedi"}
                </div>
              </div>

              <div className="mt-8 space-y-3 relative z-10">
                <div className="flex items-center gap-3 text-indigo-200 text-xs">
                  <MapPin className="w-4 h-4 text-indigo-400" /> {form.workMode || "Çalışma Modeli"}
                </div>
                <div className="flex items-center gap-3 text-indigo-200 text-xs">
                  <Briefcase className="w-4 h-4 text-indigo-400" /> {form.contractType || "Sözleşme"}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 border shadow-sm">
              <h4 className="font-bold text-sm mb-4">Giriş Durumu</h4>
              <div className="space-y-3">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Kişisel Bilgiler</span>
                  {form.firstName && form.lastName && form.nationalId ? <span className="text-emerald-500 font-bold">Tamam</span> : <span className="text-amber-500 font-bold">Eksik</span>}
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">İletişim Bilgileri</span>
                  {form.email ? <span className="text-emerald-500 font-bold">Tamam</span> : <span className="text-amber-500 font-bold">Eksik</span>}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
