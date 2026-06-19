"use client";

import React, { useState, useEffect } from 'react';
import { Settings, ShieldAlert, BrainCircuit, Save, Loader2, Database, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

export default function DisciplineSettings({ tenantId, tenants = [] }: { tenantId?: string | null, tenants?: {id: string, name: string}[] }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isGlobalView, setIsGlobalView] = useState(false);
  const [globalSettings, setGlobalSettings] = useState<any[]>([]);
  const [settings, setSettings] = useState({
    burnoutAlertEnabled: false,
    legalCountdownEnabled: true,
    retentionYears: 5,
    personnelCanView: false,
    riskThresholdDiscipline: 3,
    riskThresholdDefense: 2,
    customStatuses: "[]",
  });

  // Category State
  const [categoryType, setCategoryType] = useState<'DISCIPLINE'|'REWARD'>('DISCIPLINE');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryPoints, setNewCategoryPoints] = useState(0);
  const [addingCategory, setAddingCategory] = useState(false);
  const [selectedTenantsForCat, setSelectedTenantsForCat] = useState<string[]>([]); // [] means Global

  const fetchSettings = () => {
    setLoading(true);
    fetch(`/api/discipline-settings?tenantId=${tenantId || ''}`)
      .then(r => r.json())
      .then(data => {
        if (!data.error) {
          if (data.isGlobal) {
            setIsGlobalView(true);
            setGlobalSettings(data.settings || []);
          } else {
            setIsGlobalView(false);
            setSettings(data);
          }
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchSettings();
  }, [tenantId]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await fetch('/api/discipline-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...settings, tenantId }),
      });
      alert("Ayarlar kaydedildi.");
    } catch (error) {
      console.error(error);
    }
    setSaving(false);
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    setAddingCategory(true);
    try {
      const endpoint = categoryType === 'DISCIPLINE' ? '/api/discipline/categories' : '/api/rewards/categories';
      
      const targets = selectedTenantsForCat.length > 0 ? selectedTenantsForCat : [null];
      
      for (const tId of targets) {
        const body: any = { name: newCategoryName, tenantId: tId };
        if (categoryType === 'REWARD') body.points = newCategoryPoints;

        await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
      }
      
      alert('Kategori başarıyla eklendi.');
      setNewCategoryName('');
      setNewCategoryPoints(0);
      setSelectedTenantsForCat([]);
    } catch (error) {
      console.error(error);
      alert('Kategori eklenirken bir hata oluştu.');
    }
    setAddingCategory(false);
  };

  if (loading) return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-slate-400 dark:text-slate-100" /></div>;

  if (isGlobalView) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-3">
            <Database className="w-6 h-6 text-slate-100" />
            Global Şirket Ayarları Matrisi
          </h2>
        </div>

        <div className="bg-white/80 dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 rounded-3xl overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-white/5 text-slate-500 dark:text-slate-400 text-xs uppercase font-bold">
                  <th className="p-4">Şirket Adı</th>
                  <th className="p-4 text-center">KVKK Saklama Süresi</th>
                  <th className="p-4 text-center">Tükenmişlik Önleyici</th>
                  <th className="p-4 text-center">Hukuki Süre Bekçisi</th>
                  <th className="p-4 text-center">Personel Görünürlüğü</th>
                  <th className="p-4 text-center">Son Değiştiren</th>
                  <th className="p-4 text-right">Son Güncelleme</th>
                </tr>
              </thead>
              <tbody>
                {globalSettings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-12 text-center text-slate-500">Ayarı kaydedilmiş şirket bulunamadı.</td>
                  </tr>
                ) : (
                  globalSettings.map((s) => {
                    // Default checks
                    const isRetentionChanged = s.retentionYears !== 5;
                    const isBurnoutChanged = s.burnoutAlertEnabled !== false;
                    const isLegalChanged = s.legalCountdownEnabled !== true;
                    const isPersonnelChanged = s.personnelCanView !== false;

                    return (
                      <tr key={s.id} className="border-b border-slate-200 dark:border-white/5 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors">
                        <td className="p-4 font-bold text-slate-900 dark:text-white text-sm">{s.tenant?.name || 'Bilinmeyen Şirket'}</td>
                        <td className="p-4 text-center">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold ${isRetentionChanged ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' : 'text-slate-400'}`}>
                            {isRetentionChanged && <AlertTriangle className="w-3 h-3" />}
                            {s.retentionYears === 99 ? 'Süresiz' : `${s.retentionYears} Yıl`}
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <span className={`inline-flex px-3 py-1 rounded-lg text-xs font-bold ${isBurnoutChanged ? 'bg-slate-100/20 text-slate-500' : 'text-slate-500'}`}>
                            {s.burnoutAlertEnabled ? 'Açık' : 'Kapalı'}
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <span className={`inline-flex px-3 py-1 rounded-lg text-xs font-bold ${isLegalChanged ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'text-slate-400'}`}>
                            {!s.legalCountdownEnabled && <AlertTriangle className="w-3 h-3 mr-1 inline" />}
                            {s.legalCountdownEnabled ? 'Açık' : 'Kapalı'}
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <span className={`inline-flex px-3 py-1 rounded-lg text-xs font-bold ${isPersonnelChanged ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' : 'text-slate-500'}`}>
                            {s.personnelCanView ? 'Açık' : 'Kapalı'}
                          </span>
                        </td>
                        <td className="p-4 text-center text-xs text-slate-600 dark:text-slate-300">
                          {s.isDefault ? '-' : (s.lastUpdater || 'Sistem')}
                        </td>
                        <td className="p-4 text-right text-xs text-slate-400">
                          {s.isDefault ? '-' : format(new Date(s.updatedAt), 'dd MMM yyyy HH:mm', { locale: tr })}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
        
        <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-white/5 text-sm text-slate-500 dark:text-slate-400 mb-8">
          <p><strong className="text-orange-400">Not:</strong> Renkli çerçeve içerisine alınan değerler sistem varsayılan değerlerinden (Default) farklı olanları gösterir.</p>
        </div>

        {/* Global ve Çoklu Şirket Kategori Ekleme */}
        <div className="bg-white/80 dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 rounded-2xl p-6 shadow-xl backdrop-blur-md">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-6">
            <ShieldAlert className="w-6 h-6 text-slate-500" />
            Gelişmiş Kategori Yönetimi
          </h2>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
              <div>
                <label className="text-sm font-semibold text-slate-600 dark:text-slate-300 block mb-2">Tür</label>
                <select value={categoryType} onChange={(e) => setCategoryType(e.target.value as 'DISCIPLINE'|'REWARD')} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white">
                  <option value="DISCIPLINE">Disiplin Kategorisi</option>
                  <option value="REWARD">Ödül Kategorisi</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="text-sm font-semibold text-slate-600 dark:text-slate-300 block mb-2">Kategori Adı</label>
                <input type="text" value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} placeholder="Örn: Geç Kalma" className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white" />
              </div>
              {categoryType === 'REWARD' && (
                <div>
                  <label className="text-sm font-semibold text-slate-600 dark:text-slate-300 block mb-2">Puan</label>
                  <input type="number" value={newCategoryPoints} onChange={(e) => setNewCategoryPoints(Number(e.target.value))} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white" />
                </div>
              )}
            </div>
            
            <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-200 dark:border-white/10">
              <label className="text-sm font-semibold text-slate-600 dark:text-slate-300 block mb-3">Hangi Şirketlere Eklenecek?</label>
              <div className="flex flex-wrap gap-3">
                <label className="flex items-center gap-2 text-sm text-slate-900 dark:text-white cursor-pointer bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/5 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                  <input 
                    type="checkbox" 
                    checked={selectedTenantsForCat.length === 0} 
                    onChange={() => setSelectedTenantsForCat([])} 
                    className="rounded bg-slate-900 border-white/10 text-slate-100 focus:ring-slate-100/50"
                  />
                  Tüm Şirketler (Global - Ortak)
                </label>
                {tenants.map(t => (
                  <label key={t.id} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 cursor-pointer bg-slate-100 dark:bg-slate-800/50 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/5 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                    <input 
                      type="checkbox" 
                      checked={selectedTenantsForCat.includes(t.id)} 
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedTenantsForCat([...selectedTenantsForCat, t.id]);
                        } else {
                          setSelectedTenantsForCat(selectedTenantsForCat.filter(id => id !== t.id));
                        }
                      }} 
                      className="rounded bg-slate-900 border-white/10 text-slate-100 focus:ring-slate-100/50"
                    />
                    {t.name}
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button onClick={handleAddCategory} disabled={addingCategory || !newCategoryName.trim()} className="bg-slate-800 hover:bg-slate-100 text-slate-900 dark:text-white px-8 py-3 rounded-xl font-bold disabled:opacity-50 shadow-lg shadow-slate-100/20">
                {addingCategory ? 'Ekleniyor...' : '+ Kategoriyi Ekle'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* Akıllı Özellikler */}
      <div className="bg-white/80 dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 rounded-2xl p-6 shadow-xl backdrop-blur-md">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-6">
          <BrainCircuit className="w-6 h-6 text-slate-500" />
          Akıllı & Önleyici Sistemler
        </h2>
        
        <div className="space-y-6">
          {/* Burnout Alert */}
          <div className="flex items-start justify-between p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-white/5">
            <div className="flex-1 pr-6">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-200">Tükenmişlik (Burnout) Önleyici Uyarı Sistemi</h3>
                <span className="text-[10px] bg-slate-100/20 text-slate-500 px-2 py-0.5 rounded-full border border-slate-100/30">Yeni Özellik</span>
              </div>
              <p className="text-sm text-slate-400 mt-2">
                Disiplin modülü, izin ve mesai verileriyle çalışarak riskli durumları tespit eder. 
                Örneğin uzun süre izin kullanmayan bir personel ani disiplin ihlalleri yapacağına, HR departmanına ceza yerine 
                "Tükenmişlik Görüşmesi" öneren proaktif bir bildirim gönderilir.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-2">
              <input 
                type="checkbox" 
                className="sr-only peer" 
                checked={settings.burnoutAlertEnabled}
                onChange={e => setSettings({...settings, burnoutAlertEnabled: e.target.checked})}
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-slate-100"></div>
            </label>
          </div>

          {/* Legal Countdown */}
          <div className="flex items-start justify-between p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-white/5">
            <div className="flex-1 pr-6">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-200">Akıllı Hukuki Süre Bekçisi (Legal Countdown)</h3>
              </div>
              <p className="text-sm text-slate-400 mt-2">
                İş Kanunu gereği disiplin ve savunma süreçlerinin belirli yasal süreleri vardır (örn: 6 iş günü). 
                Bu özellik aktif edildiğinde, personelden savunma istendiğinde hukuki kronometre başlar ve süre dolmasına yakın uyarı üretir.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-2">
              <input 
                type="checkbox" 
                className="sr-only peer" 
                checked={settings.legalCountdownEnabled}
                onChange={e => setSettings({...settings, legalCountdownEnabled: e.target.checked})}
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-slate-100"></div>
            </label>
          </div>
        </div>
      </div>

      {/* Genel Ayarlar */}
      <div className="bg-white/80 dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 rounded-2xl p-6 shadow-xl backdrop-blur-md">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-6">
          <Settings className="w-6 h-6 text-slate-400" />
          Genel Modül Ayarları
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-600 dark:text-slate-300">Saklama Politikası (KVKK)</label>
            <select 
              value={settings.retentionYears}
              onChange={e => setSettings({...settings, retentionYears: parseInt(e.target.value)})}
              className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white focus:border-slate-100 focus:ring-1 focus:ring-slate-100 outline-none transition-all"
            >
              <option value={2}>2 Yıl</option>
              <option value={5}>5 Yıl</option>
              <option value={10}>10 Yıl</option>
              <option value={99}>Süresiz</option>
            </select>
            <p className="text-xs text-slate-500">Süresi dolan kayıtlar otomatik anonimleştirilir.</p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-600 dark:text-slate-300">Personel Görünürlüğü</label>
            <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2.5">
              <input 
                type="checkbox" 
                id="personnelCanView"
                checked={settings.personnelCanView}
                onChange={e => setSettings({...settings, personnelCanView: e.target.checked})}
                className="w-4 h-4 rounded border-white/20 bg-slate-800 text-slate-100 focus:ring-slate-100/50"
              />
              <label htmlFor="personnelCanView" className="text-sm text-slate-900 dark:text-slate-900 dark:text-white cursor-pointer select-none">
                Personel Kendi Kayıtlarını Görebilsin
              </label>
            </div>
          </div>
          
          <div className="col-span-1 md:col-span-2 space-y-2 mt-4">
            <label className="text-sm font-semibold text-slate-600 dark:text-slate-300">Özel Durumlar (Virgülle Ayırın)</label>
            <input 
              type="text" 
              placeholder="Örn: Kurulda, Mahkemede, Beklemede"
              value={(() => {
                try {
                  const parsed = JSON.parse(settings.customStatuses || "[]");
                  return Array.isArray(parsed) ? parsed.join(", ") : "";
                } catch { return ""; }
              })()}
              onChange={e => {
                const arr = e.target.value.split(",").map(s => s.trim()).filter(s => s);
                setSettings({...settings, customStatuses: JSON.stringify(arr)});
              }}
              className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white focus:border-slate-100 focus:ring-1 focus:ring-slate-100 outline-none transition-all"
            />
            <p className="text-xs text-slate-500">Bu durumlar Olay Tarihçesi bölümünde durum değixikliği yaparken kullanılabilir.</p>
          </div>
        </div>
      </div>

      <div className="bg-white/80 dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 rounded-2xl p-6 shadow-xl backdrop-blur-md">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-6">
          <ShieldAlert className="w-6 h-6 text-slate-500" />
          Şirkete Özel Kategori Ekle
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="text-sm font-semibold text-slate-600 dark:text-slate-300 block mb-2">Tür</label>
            <select value={categoryType} onChange={(e) => setCategoryType(e.target.value as 'DISCIPLINE'|'REWARD')} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white">
              <option value="DISCIPLINE">Disiplin Kategorisi</option>
              <option value="REWARD">Ödül Kategorisi</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="text-sm font-semibold text-slate-600 dark:text-slate-300 block mb-2">Kategori Adı</label>
            <input type="text" value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} placeholder="Örn: Şirket İçi Yenilik" className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white" />
          </div>
          {categoryType === 'REWARD' && (
            <div>
              <label className="text-sm font-semibold text-slate-600 dark:text-slate-300 block mb-2">Puan</label>
              <input type="number" value={newCategoryPoints} onChange={(e) => setNewCategoryPoints(Number(e.target.value))} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white" />
            </div>
          )}
          <button onClick={handleAddCategory} disabled={addingCategory || !newCategoryName.trim()} className="bg-slate-800 hover:bg-slate-100 text-slate-900 dark:text-white px-4 py-2.5 rounded-xl font-bold disabled:opacity-50">
            {addingCategory ? 'Ekleniyor...' : '+ Ekle'}
          </button>
        </div>
      </div>

      <div className="flex justify-end">
        <button 
          onClick={handleSave}
          disabled={saving}
          className="bg-slate-800 hover:bg-slate-100 text-slate-900 dark:text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-slate-100/20 transition-all flex items-center gap-2 disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
          Ayarları Kaydet
        </button>
      </div>
    </div>
  );
}
