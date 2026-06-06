const fs = require('fs');

const content = `
"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowLeft, Camera, Plus, Trash2, Save, AlertCircle, Building2, User, Phone, MapPin, GraduationCap, Briefcase, FileText } from "lucide-react";
import clsx from "clsx";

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

  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Check local storage for drafts
    const draft = localStorage.getItem("employeeDraft");
    if (draft) {
      if (window.confirm("Kaydedilmemiþ bir personel taslaðý bulundu. Devam etmek ister misiniz?")) {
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
    // Save draft every 5 seconds if form is dirty
    const timer = setInterval(() => {
      if (form.firstName || form.lastName || form.email) {
        localStorage.setItem("employeeDraft", JSON.stringify({ form, experiences }));
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [form, experiences]);

  useEffect(() => {
    fetch('/api/admin/departments').then(r => r.json()).then(d => setDepartments(d.departments || []));
    fetch('/api/admin/positions').then(r => r.json()).then(d => setPositions(d.positions || []));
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
    if (!form.firstName) errs.firstName = "Ad alaný zorunludur.";
    if (!form.lastName) errs.lastName = "Soyad alaný zorunludur.";
    if (!form.email) errs.email = "E-posta alaný zorunludur.";
    if (!form.nationalId) errs.nationalId = "TCKN zorunludur.";
    else if (form.nationalId.length !== 11) errs.nationalId = "TCKN 11 haneli olmalýdýr.";
    
    if (form.iban && form.iban.replace(/\s/g, '').length !== 26) errs.iban = "Geçersiz IBAN.";

    experiences.forEach((exp, i) => {
      if (!exp.companyName) errs[\`exp_\${i}_companyName\`] = "Þirket adý zorunlu.";
      if (!exp.startDate) errs[\`exp_\${i}_startDate\`] = "Baþlama tarihi zorunlu.";
    });

    setErrors(errs);
    return errs;
  };

  const handleSubmit = async () => {
    setGlobalError("");
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      const firstErrorKey = Object.keys(errs)[0];
      const el = document.getElementById(\`field_\${firstErrorKey}\`);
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
      setGlobalError(data.error || "Bir hata oluþtu.");
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setSaving(false);
  };

  // Format IBAN as TRXX XXXX XXXX XXXX XXXX XXXX XX
  const handleIbanChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!val.startsWith('TR')) val = 'TR' + val;
    val = val.match(/.{1,4}/g)?.join(' ') || val;
    handleChange("iban", val.substring(0, 32));
  };

  const InputField = ({ id, label, type = "text", required = false, value, onChange, placeholder = "", half = false }) => (
    <div id={\`field_\${id}\`} className={clsx("flex flex-col", half ? "col-span-1" : "col-span-2")}>
      <label className="text-xs font-bold text-slate-500 mb-1">{label} {required && <span className="text-red-500">*</span>}</label>
      <input type={type} value={value || ""} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className={clsx("w-full border rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all", errors[id] ? "border-red-500 bg-red-50" : "border-slate-200 hover:border-indigo-300")}
      />
      {errors[id] && <span className="text-xs text-red-500 mt-1 font-bold">{errors[id]}</span>}
    </div>
  );

  const SelectField = ({ id, label, required = false, value, onChange, options, half = false }) => (
    <div id={\`field_\${id}\`} className={clsx("flex flex-col", half ? "col-span-1" : "col-span-2")}>
      <label className="text-xs font-bold text-slate-500 mb-1">{label} {required && <span className="text-red-500">*</span>}</label>
      <select value={value || ""} onChange={(e) => onChange(e.target.value)}
        className={clsx("w-full border rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all", errors[id] ? "border-red-500 bg-red-50" : "border-slate-200 hover:border-indigo-300")}
      >
        <option value="">Seçiniz</option>
        {options.map((o: any) => <option key={o.id || o} value={o.name || o}>{o.name || o}</option>)}
      </select>
      {errors[id] && <span className="text-xs text-red-500 mt-1 font-bold">{errors[id]}</span>}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <div className="bg-white border-b px-8 py-4 flex items-center justify-between sticky top-0 z-40 shadow-sm">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><ArrowLeft className="w-5 h-5" /></button>
          <div>
            <h1 className="text-xl font-black text-slate-800">Yeni Personel Kaydý</h1>
            <p className="text-xs text-slate-500">Çalýþan profili ve iþ sözleþmesi detaylarý</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={handleSubmit} disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-full font-bold text-sm shadow-lg shadow-indigo-200 transition-all flex items-center gap-2 disabled:opacity-50">
            <Save className="w-4 h-4" /> {saving ? "Kaydediliyor..." : "Profili Oluþtur"}
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-8 py-8 grid grid-cols-12 gap-8" ref={formRef}>
        <div className="col-span-8 space-y-8">
          {globalError && <div className="p-4 bg-red-100 text-red-700 rounded-2xl flex items-center gap-3 font-bold"><AlertCircle className="w-5 h-5"/> {globalError}</div>}
          
          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b">
              <div className="p-2 bg-blue-100 text-blue-600 rounded-lg"><User className="w-5 h-5" /></div>
              <h2 className="text-lg font-bold">Kiþisel Bilgiler</h2>
            </div>
            
            <div className="grid grid-cols-2 gap-6">
              <InputField id="firstName" label="Ad" required value={form.firstName} onChange={(v) => handleChange("firstName", v)} half />
              <InputField id="lastName" label="Soyad" required value={form.lastName} onChange={(v) => handleChange("lastName", v)} half />
              <InputField id="nationalId" label="TC Kimlik No" required value={form.nationalId} onChange={(v) => handleChange("nationalId", v.replace(/\D/g, '').substring(0, 11))} half />
              <InputField id="birthDate" label="Doðum Tarihi" type="date" value={form.birthDate} onChange={(v) => handleChange("birthDate", v)} half />
              <SelectField id="gender" label="Cinsiyet" value={form.gender} onChange={(v) => handleChange("gender", v)} options={["Erkek", "Kadýn", "Diðer"]} half />
              <SelectField id="bloodType" label="Kan Grubu" value={form.bloodType} onChange={(v) => handleChange("bloodType", v)} options={["A+", "A-", "B+", "B-", "AB+", "AB-", "0+", "0-"]} half />
              
              {form.gender === "Erkek" && (
                <SelectField id="militaryStatus" label="Askerlik Durumu" value={form.militaryStatus} onChange={(v) => handleChange("militaryStatus", v)} options={["Yapýldý", "Muaf", "Tecilli"]} half />
              )}
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b">
              <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg"><Phone className="w-5 h-5" /></div>
              <h2 className="text-lg font-bold">Ýletiþim Bilgileri</h2>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <InputField id="email" label="E-Posta (Þirket/Kiþisel)" required value={form.email} onChange={(v) => handleChange("email", v)} half />
              <InputField id="phone" label="Telefon" value={form.phone} onChange={(v) => handleChange("phone", v.replace(/[^\d\s\(\)\+]/g, ''))} placeholder="+90 (5XX) XXX XX XX" half />
              <div className="col-span-2">
                <InputField id="address" label="Açýk Adres" value={form.address} onChange={(v) => handleChange("address", v)} />
              </div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b">
              <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg"><Building2 className="w-5 h-5" /></div>
              <h2 className="text-lg font-bold">Kurum ve Çalýþma Bilgileri</h2>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <SelectField id="department" label="Departman" value={form.department} onChange={(v) => handleChange("department", v)} options={departments} half />
              <SelectField id="title" label="Unvan" value={form.title} onChange={(v) => handleChange("title", v)} options={positions} half />
              <SelectField id="workMode" label="Çalýþma Modeli" value={form.workMode} onChange={(v) => handleChange("workMode", v)} options={["Ofis", "Hibrit", "Uzaktan (Remote)"]} half />
              <SelectField id="contractType" label="Sözleþme Tipi" value={form.contractType} onChange={(v) => handleChange("contractType", v)} options={["Belirsiz Süreli", "Belirli Süreli", "Yarý Zamanlý", "Stajyer"]} half />
              
              <InputField id="hireDate" label="Ýþe Baþlama Tarihi" type="date" value={form.hireDate} onChange={(v) => handleChange("hireDate", v)} half />
              {form.contractType === "Belirli Süreli" && (
                <InputField id="terminationDate" label="Sözleþme Bitiþ Tarihi" type="date" value={form.terminationDate} onChange={(v) => handleChange("terminationDate", v)} half />
              )}
              
              <div className="col-span-2 flex flex-col">
                <label className="text-xs font-bold text-slate-500 mb-1">Maaþ IBAN</label>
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
              <h2 className="text-lg font-bold">Eðitim ve Ýþ Geçmiþi</h2>
            </div>
            
            <SelectField id="educationLevel" label="Eðitim Seviyesi" value={form.educationLevel} onChange={(v) => handleChange("educationLevel", v)} 
              options={["Ýlköðretim", "Lise", "Ön Lisans", "Lisans", "Yüksek Lisans", "Doktora"]} half={false} 
            />

            <div className="mt-8">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-sm text-slate-700">Önceki Ýþ Deneyimleri</h3>
                <button onClick={addExperience} className="text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors"><Plus className="w-3 h-3"/> Yeni Ekle</button>
              </div>

              {experiences.length === 0 ? (
                <div className="text-center py-6 border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 text-sm">Henüz iþ deneyimi eklenmedi.</div>
              ) : (
                <div className="space-y-4">
                  {experiences.map((exp, i) => (
                    <div key={i} className="p-5 border border-slate-200 rounded-2xl bg-slate-50 relative group">
                      <button onClick={() => removeExperience(i)} className="absolute top-4 right-4 text-slate-400 hover:text-red-500 transition-colors p-1"><Trash2 className="w-4 h-4" /></button>
                      <div className="grid grid-cols-2 gap-4 mr-8">
                        <div id={\`field_exp_\${i}_companyName\`}>
                          <label className="text-xs font-bold text-slate-500 mb-1">Þirket Adý *</label>
                          <input className={clsx("w-full border p-2 rounded-lg text-sm outline-none", errors[\`exp_\${i}_companyName\`] ? "border-red-500" : "border-slate-300")} value={exp.companyName} onChange={e => handleExpChange(i, "companyName", e.target.value)} />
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
                          <div id={\`field_exp_\${i}_startDate\`}>
                            <label className="text-xs font-bold text-slate-500 mb-1">Baþlama *</label>
                            <input type="date" className={clsx("w-full border p-2 rounded-lg text-sm outline-none", errors[\`exp_\${i}_startDate\`] ? "border-red-500" : "border-slate-300")} value={exp.startDate} onChange={e => handleExpChange(i, "startDate", e.target.value)} />
                          </div>
                          <div>
                            <label className="text-xs font-bold text-slate-500 mb-1">Ayrýlma</label>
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
              <h2 className="text-lg font-bold">ÝK Ýç Notlar (Gizli)</h2>
            </div>
            <p className="text-xs text-slate-500 mb-3">Bu alaný yalnýzca yöneticiler ve ÝK yetkilileri görebilir. Mülakat intibasý veya özel notlarý buraya ekleyebilirsiniz.</p>
            <textarea value={form.hrNotes} onChange={e => handleChange("hrNotes", e.target.value)} rows={4}
              className="w-full border border-slate-200 rounded-xl p-4 text-sm focus:ring-2 focus:ring-orange-500 outline-none" placeholder="Notlarýnýzý buraya yazýn..."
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

                <h3 className="text-xl font-black text-center">{form.firstName || form.lastName ? \`\${form.firstName} \${form.lastName}\` : "Ýsim Soyisim"}</h3>
                <p className="text-indigo-200 text-sm font-medium mt-1 text-center">{form.title || "Unvan Belirlenmedi"}</p>
                <div className="bg-white/10 px-4 py-1.5 rounded-full text-xs font-bold mt-3 border border-white/10 backdrop-blur-md">
                  {form.department || "Departman Seçilmedi"}
                </div>
              </div>

              <div className="mt-8 space-y-3 relative z-10">
                <div className="flex items-center gap-3 text-indigo-200 text-xs">
                  <MapPin className="w-4 h-4 text-indigo-400" /> {form.workMode || "Çalýþma Modeli"}
                </div>
                <div className="flex items-center gap-3 text-indigo-200 text-xs">
                  <Briefcase className="w-4 h-4 text-indigo-400" /> {form.contractType || "Sözleþme"}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 border shadow-sm">
              <h4 className="font-bold text-sm mb-4">Giriþ Durumu</h4>
              <div className="space-y-3">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Kiþisel Bilgiler</span>
                  {form.firstName && form.lastName && form.nationalId ? <span className="text-emerald-500 font-bold">Tamam</span> : <span className="text-amber-500 font-bold">Eksik</span>}
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Ýletiþim Bilgileri</span>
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
`;

fs.mkdirSync('src/app/panel/employees/new', { recursive: true });
fs.writeFileSync('src/app/panel/employees/new/page.tsx', content);
console.log('New employee page created successfully.');
