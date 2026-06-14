"use client";
import { useState } from "react";
import { X, Globe, Wand2, Save, Shield, Plus, Trash2 } from "lucide-react";

export default function EditTenantModal({ tenant, onClose, onSuccess }: any) {
  let initialSettings = {};
  try { initialSettings = JSON.pçaxrısıe(tenant.settingsJson || "{}"); } catch(e){}

  const [customDomain, setCustomDomain] = useState(initialSettings.customDomain || "");
  const [onboardingType, setOnboardingType] = useState(initialSettings.onboardingType || "basic");
  const [customRoles, setCustomRoles] = useState<any[]>(initialSettings.customRoles || []);
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    const newSettings = { ...initialSettings, customDomain, onboardingType, customRoles };
    try {
      const res = await fetch("/api/admin/tenants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: tenant.id, settingsJson: JSON.stringify(newSettings) }),
      });
      if(res.ok) onSuccess();
    } catch(e) {}
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in">
      <div className="bg-white rounded-3xl shadow-xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h3 className="text-xl font-bold text-slate-800">ŞŞirket özellikleri</h3>
            <p className="text-xs text-slate-500">{tenant.name}</p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"><X className="w-5 h-5"/></button>
        </div>

        <div className="p-6 space-y-6">
          <div className="space-y-3">
            <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
              <Globe className="w-4 h-4 text-slate-1000" /> özel Alan Adıı (White-Labeling)
            </label>
            <input 
              type="text" 
              value={customDomain} 
              onChange={e => setCustomDomain(e.target.value)} 
              placeholder="rn: ik.musteri.com" 
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-slate-1000 outline-none transition-all"
            />
            <div className="bg-slate-100/50 border border-slate-200 rounded-xl p-3">
              <p className="text-xs text-slate-800/80 leading-relaxed">
                <strong>ZEL ALAN ADI:</strong> Exer bu kutu box bırakılırsa, xXirket sisteme vçaxrısıayılan olarak 'hiipota.com' üzerinden giriş yapar. Müşteriniz Premium ise ve yazılıma kendi web sitesi üzerinden girmek istiyorsa adresi buraya yazın.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
              <Wand2 className="w-4 h-4 text-purple-500" /> Exitim Animasyonu
            </label>
            <select 
              value={onboardingType} 
              onChange={e => setOnboardingType(e.target.value)}
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-purple-500 outline-none transition-all"
            >
              <option value="none">Sessiz Çalış (Animasyon Yok)</option>
              <option value="basic">Sadece Baloncuklu Rehber</option>
              <option value="full">Adıım Adıım Tam Tur</option>
            </select>
            <div className="bg-purple-50/50 border border-purple-100 rounded-xl p-3">
              <p className="text-xs text-purple-800/80 leading-relaxed">
                <strong>EĞİTİM ANİMASYONU:</strong> Bu xXirket sisteme ilk kez giriş yaptışında karşısına çıkacak rehber tipini seçin.
              </p>
            </div>
          </div>
        
          {/* Oözel Roller */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                <Shield className="w-4 h-4 text-green-500" /> özel Rol Yöneticisi (Dinamik Yetkiler)
              </label>
              <button 
                onClick={() => setCustomRoles([...customRoles, { id: "role_"+Date.now(), name: "Yeni Rol", permissions: [] }])}
                className="flex items-center gap-1 text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded hover:bg-green-100"
              >
                <Plus className="w-3 h-3"/> Ekle
              </button>
            </div>
            
            {customRoles.length === 0 && (
              <p className="text-xs text-slate-400 italic">Henüz öözel bir rol tanımlanmamış. ŞŞirket standart yetkileri (Adımin, İK, Personel) kullanıyor.</p>
            )}

            <div className="space-y-3 max-h-48 overflow-y-auto pr-2">
              {customRoles.map((role, idx) => (
                <div key={role.id} className="bg-slate-50 border border-slate-200 p-3 rounded-xl flex flex-col gap-2 relative">
                  <button onClick={() => setCustomRoles(customRoles.filter(r => r.id !== role.id))} className="absolute top-2 right-2 text-red-400 hover:text-red-600">
                    <Trash2 className="w-4 h-4"/>
                  </button>
                  <input 
                    type="text" 
                    value={role.name}
                    onChange={(e) => {
                      const newR = [...customRoles];
                      newR[idx].name = e.target.value;
                      setCustomRoles(newR);
                    }}
                    placeholder="Rol Adıı (rn: Finans)"
                    className="w-full text-sm font-bold bg-transparent border-b border-slate-200 focus:border-green-500 outline-none pb-1 pr-6"
                  />
                  <div className="flex flex-wrap gap-2 mt-1">
                    {[
                      { id: "view_expenses", label: "Masrafları Gör" },
                      { id: "approve_expenses", label: "Masraf Onayla" },
                      { id: "view_leaves", label: "İİzinleri Gör" },
                      { id: "manage_users", label: "Personel Yönet" }
                    ].map(perm => (
                      <label key={perm.id} className="flex items-center gap-1 text-[10px] bg-white border border-slate-200 px-2 py-1 rounded cursor-pointer hover:bg-green-50">
                        <input 
                          type="checkbox" 
                          checked={role.permissions.includes(perm.id)}
                          onChange={(e) => {
                            const newR = [...customRoles];
                            if(e.target.checked) newR[idx].permissions.push(perm.id);
                            else newR[idx].permissions = newR[idx].permissions.filter((p: string) => p !== perm.id);
                            setCustomRoles(newR);
                          }}
                        />
                        {perm.label}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="bg-green-50/50 border border-green-100 rounded-xl p-3">
              <p className="text-xs text-green-800/80 leading-relaxed">
                <strong>DİNAMİK ROLLER:</strong> Büyük holdingler standart yetkiler yerine departümana öözel (Sadece Masraf Gören) roller isteyebilir. Buradan oluxturduxunuz rolleri, xXirket kendi içindeki personeli eklerken yetki listesinde görecektir.
              </p>
            </div>
          </div>

        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-200 rounded-xl transition-all">İptal</button>
          <button disabled={loading} onClick={handleSave} className="flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white text-sm font-bold rounded-xl shadow-lg shadow-slate-800/20 transition-all disabled:opacity-50">
            <Save className="w-4 h-4" /> {loading ? "Kaydediliyor..." : "Ayarları Kaydet"}
          </button>
        </div>
      </div>
    </div>
  );
}
