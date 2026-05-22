"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { 
  ShieldCheck, Save, Loader2, User, Camera, Upload, 
  Mail, Lock, CheckCircle2, AlertCircle, X, Trash2,
  Zap, Settings, Bot
} from "lucide-react";
import { clsx } from "clsx";

export default function SuperAdminProfilePage() {
  const { data: session, update: updateSession } = useSession();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    photoUrl: "",
    password: ""
  });

  const [showCamera, setShowCamera] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/admin/profile")
      .then(res => res.json())
      .then(data => {
        if (data.user) {
          setForm({
            firstName: data.user.firstName || "",
            lastName: data.user.lastName || "",
            email: data.user.email || "",
            photoUrl: data.user.photoUrl || "",
            password: ""
          });
        }
        setLoading(false);
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess(false);

    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const data = await res.json();

      if (res.ok) {
        setSuccess(true);
        const profileData = { photoUrl: form.photoUrl, name: `${form.firstName} ${form.lastName}` };
        window.dispatchEvent(new CustomEvent("profile-updated", { detail: profileData }));
        localStorage.setItem("user-profile-override", JSON.stringify(profileData));
        await updateSession({ name: `${form.firstName} ${form.lastName}` });
      } else {
        setError(data.error || "Güncelleme başarısız.");
      }
    } catch (err) {
      setError("Bir hata oluştu.");
    } finally {
      setSaving(false);
    }
  };

  const startCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true });
      setStream(s);
      if (videoRef.current) videoRef.current.srcObject = s;
      setShowCamera(true);
    } catch (err) { setError("Kamera erişimi reddedildi."); }
  };

  const stopCamera = () => {
    if (stream) { stream.getTracks().forEach(track => track.stop()); setStream(null); }
    setShowCamera(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext("2d");
      ctx?.drawImage(videoRef.current, 0, 0);
      const base64 = canvas.toDataURL("image/jpeg");
      setForm({ ...form, photoUrl: base64 });
      stopCamera();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => { setForm({ ...form, photoUrl: reader.result as string }); };
      reader.readAsDataURL(file);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex items-center gap-4 px-4">
        <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-xl shadow-indigo-600/20">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white uppercase italic tracking-tight">Süper Admin Paneli</h1>
          <p className="text-sm font-bold text-slate-400 uppercase italic">Profil ve sistem ayarlarını buradan yönetebilirsiniz.</p>
        </div>
      </div>

      {/* Profile Section */}
      <div className="bg-white dark:bg-white/5 rounded-[3rem] border border-slate-100 dark:border-white/5 shadow-2xl shadow-slate-200/50 dark:shadow-none overflow-hidden">
        <form onSubmit={handleSave} className="p-12 space-y-10">
          <div className="flex items-center gap-10">
            <div className="relative group">
              <div className="w-40 h-40 rounded-[3rem] bg-slate-100 dark:bg-white/10 flex items-center justify-center overflow-hidden border-4 border-white dark:border-white/5 shadow-2xl relative">
                {form.photoUrl ? (
                  <>
                    <img src={form.photoUrl} alt="Profil" className="w-full h-full object-cover" />
                    <button type="button" onClick={() => setForm({...form, photoUrl: ""})} className="absolute inset-0 bg-rose-500/80 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all duration-300">
                      <Trash2 className="w-8 h-8 text-white" />
                    </button>
                  </>
                ) : ( <User className="w-16 h-16 text-slate-300" /> )}
              </div>
            </div>
            
            <div className="flex-1 space-y-4">
              <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase italic">Kişisel Bilgiler</h3>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 px-6 py-3 bg-slate-100 dark:bg-white/10 rounded-2xl text-[10px] font-black uppercase italic transition-all">
                  <Upload className="w-4 h-4" /> Dosya Yükle
                </button>
                <button type="button" onClick={startCamera} className="flex items-center gap-2 px-6 py-3 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 rounded-2xl text-[10px] font-black uppercase italic transition-all">
                  <Camera className="w-4 h-4" /> Kamera
                </button>
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="text-[11px] font-black text-slate-400 uppercase italic ml-2 tracking-widest">Ad</label>
              <input type="text" value={form.firstName} onChange={e => setForm({...form, firstName: e.target.value})} className="w-full bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-3xl px-8 py-5 text-sm font-black text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none transition-all uppercase italic" />
            </div>
            <div className="space-y-2">
              <label className="text-[11px] font-black text-slate-400 uppercase italic ml-2 tracking-widest">Soyad</label>
              <input type="text" value={form.lastName} onChange={e => setForm({...form, lastName: e.target.value})} className="w-full bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-3xl px-8 py-5 text-sm font-black text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none transition-all uppercase italic" />
            </div>
            <div className="space-y-2">
              <label className="text-[11px] font-black text-slate-400 uppercase italic ml-2 tracking-widest">E-Posta</label>
              <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="w-full bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-3xl px-8 py-5 text-sm font-black text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
            </div>
            <div className="space-y-2">
              <label className="text-[11px] font-black text-slate-400 uppercase italic ml-2 tracking-widest">Şifre</label>
              <input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} placeholder="••••••••" className="w-full bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-3xl px-8 py-5 text-sm font-black text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 dark:border-white/5 flex items-center justify-between">
            <div>
              {success && <div className="flex items-center gap-2 text-emerald-600 font-black uppercase italic text-xs"><CheckCircle2 className="w-4 h-4" /> Güncellendi</div>}
              {error && <div className="flex items-center gap-2 text-rose-600 font-black uppercase italic text-xs"><AlertCircle className="w-4 h-4" /> {error}</div>}
            </div>
            <button type="submit" disabled={saving} className="flex items-center gap-3 px-12 py-5 bg-indigo-600 text-white rounded-[2rem] font-black uppercase italic text-sm shadow-2xl hover:scale-105 transition-all disabled:opacity-50">
              {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />} Kaydet
            </button>
          </div>
        </form>
      </div>

      <SystemSettingsSection />

      {/* Camera Modal */}
      {showCamera && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-xl" onClick={stopCamera} />
          <div className="relative bg-white dark:bg-slate-900 rounded-[3rem] w-full max-w-2xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="p-8 flex items-center justify-between border-b border-slate-100 dark:border-white/5">
              <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase italic flex items-center gap-3">
                <Camera className="w-6 h-6 text-indigo-500" /> Fotoğraf Çek
              </h3>
              <button onClick={stopCamera} className="w-10 h-10 bg-slate-100 dark:bg-white/5 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500"><X className="w-6 h-6" /></button>
            </div>
            <div className="relative aspect-video bg-black flex items-center justify-center">
              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover scale-x-[-1]" />
            </div>
            <div className="p-10 flex items-center justify-center gap-6">
              <button onClick={stopCamera} className="px-10 py-5 bg-slate-100 dark:bg-white/5 text-slate-600 rounded-3xl font-black uppercase italic text-xs tracking-widest">İptal</button>
              <button onClick={capturePhoto} className="w-20 h-20 bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-2xl hover:scale-110 active:scale-90 transition-all group">
                <div className="w-14 h-14 rounded-full border-4 border-white/30 flex items-center justify-center"><div className="w-10 h-10 bg-white rounded-full" /></div>
              </button>
              <div className="w-24" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SystemSettingsSection() {
  const [version, setVersion] = useState("");
  const [globalAiEnabled, setGlobalAiEnabled] = useState(false);
  const [globalAiProvider, setGlobalAiProvider] = useState("");
  const [globalAiApiKey, setGlobalAiApiKey] = useState("");
  const [globalAiModel, setGlobalAiModel] = useState("");
  
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetch("/api/admin/system-settings")
      .then(res => res.json())
      .then(data => {
        if (data.appVersion) setVersion(data.appVersion);
        if (data.globalAiEnabled !== undefined) setGlobalAiEnabled(data.globalAiEnabled);
        if (data.globalAiProvider) setGlobalAiProvider(data.globalAiProvider);
        if (data.globalAiApiKey) setGlobalAiApiKey(data.globalAiApiKey);
        if (data.globalAiModel) setGlobalAiModel(data.globalAiModel);
      });
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);

    try {
      const res = await fetch("/api/admin/system-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          appVersion: version,
          globalAiEnabled,
          globalAiProvider,
          globalAiApiKey,
          globalAiModel
        })
      });
      if (res.ok) {
        setSuccess(true);
        window.dispatchEvent(new CustomEvent("version-updated", { detail: { version } }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white dark:bg-white/5 rounded-[3rem] border border-slate-100 dark:border-white/5 shadow-2xl shadow-slate-200/50 dark:shadow-none overflow-hidden">
      <form onSubmit={handleSaveSettings} className="p-12 space-y-12">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase italic">Sistem Genel Ayarları</h3>
            <p className="text-xs font-bold text-slate-400 uppercase italic">Tüm sistemi etkileyen genel parametreler.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-10">
          {/* Version Setting */}
          <div className="space-y-2">
            <label className="text-[11px] font-black text-slate-400 uppercase italic ml-2 tracking-widest flex items-center gap-2">
              <Settings className="w-3.5 h-3.5" /> Yazılım Sürüm Notu (Sürüm)
            </label>
            <textarea 
              value={version}
              onChange={e => setVersion(e.target.value)}
              placeholder="Örn: v2.4.0-Premium"
              rows={2}
              className="w-full bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-3xl px-8 py-5 text-sm font-black text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all italic"
            />
          </div>

          {/* Global AI Setting */}
          <div className="p-8 bg-slate-50 dark:bg-white/5 rounded-[2rem] border border-slate-100 dark:border-white/5 space-y-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
                   <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase italic">Genel Yapay Zeka (AI) Servisi</h4>
                  <p className="text-[10px] font-bold text-slate-400 uppercase italic">Şirketlerin kendi yapay zekası yoksa kullanılacak ortak havuz.</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setGlobalAiEnabled(!globalAiEnabled)}
                className={clsx(
                  "relative inline-flex h-7 w-12 items-center rounded-full transition-all focus:outline-none",
                  globalAiEnabled ? "bg-indigo-600" : "bg-slate-300"
                )}
              >
                <span className={clsx(
                  "inline-block h-5 w-5 transform rounded-full bg-white transition-all shadow-sm",
                  globalAiEnabled ? "translate-x-6" : "translate-x-1"
                )} />
              </button>
            </div>

            {globalAiEnabled && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in slide-in-from-top-4 duration-300">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase italic ml-2">Servis Sağlayıcı</label>
                  <select 
                    value={globalAiProvider}
                    onChange={e => setGlobalAiProvider(e.target.value)}
                    className="w-full bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-2xl px-6 py-4 text-xs font-black text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none uppercase italic"
                  >
                    <option value="">Seçiniz</option>
                    <option value="openai">OpenAI (ChatGPT)</option>
                    <option value="anthropic">Anthropic (Claude)</option>
                    <option value="google">Google (Gemini)</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase italic ml-2">Model</label>
                  <input 
                    type="text"
                    value={globalAiModel}
                    onChange={e => setGlobalAiModel(e.target.value)}
                    placeholder="gpt-4o, claude-3-5-sonnet"
                    className="w-full bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-2xl px-6 py-4 text-xs font-black text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none italic"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase italic ml-2">API Anahtarı</label>
                  <input 
                    type="password"
                    value={globalAiApiKey}
                    onChange={e => setGlobalAiApiKey(e.target.value)}
                    placeholder="sk-..."
                    className="w-full bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-2xl px-6 py-4 text-xs font-black text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="pt-6 border-t border-slate-100 dark:border-white/5 flex items-center justify-between">
          <div>
            {success && <div className="flex items-center gap-2 text-emerald-600 font-black uppercase italic text-xs animate-bounce"><CheckCircle2 className="w-4 h-4" /> Ayarlar Kaydedildi</div>}
          </div>
          <button 
            type="submit"
            disabled={saving}
            className="flex items-center gap-3 px-10 py-4 bg-amber-500 text-white rounded-[1.5rem] font-black uppercase italic text-xs shadow-xl shadow-amber-500/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Sistem Ayarlarını Güncelle
          </button>
        </div>
      </form>
    </div>
  );
}
