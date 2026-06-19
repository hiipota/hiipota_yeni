"use client";

import { useState, useEffect } from "react";
import { Save, Check, Loader2, Paintbrush } from "lucide-react";
import { toast } from "react-hot-toast";

interface TenantTheme {
  id: string;
  name: string;
  themeColor: string;
  theme: {
    mode: "light" | "dark" | "system";
    light: { primary: string; background: string; menuBackground?: string; };
    dark: { primary: string; background: string; menuBackground?: string; };
  } | null;
}

const PALETTES = [
  {
    name: "Standart (Premium Slate)",
    config: {
      mode: "system",
      light: { primary: "#334155", background: "#f8fafc", menuBackground: "#0f172a" },
      dark: { primary: "#94a3b8", background: "#020617", menuBackground: "#020617" }
    }
  },
  {
    name: "Yapay Zeka (Neon Indigo)",
    config: {
      mode: "system",
      light: { primary: "#4f46e5", background: "#f5f3ff", menuBackground: "#312e81" },
      dark: { primary: "#818cf8", background: "#0f172a", menuBackground: "#0f172a" }
    }
  }
];

export default function ThemeMatrixPage() {
  const [tenants, setTenants] = useState<TenantTheme[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [customPrimary, setCustomPrimary] = useState("#000000");
  const [customBg, setCustomBg] = useState("#ffffff");

  useEffect(() => {
    fetch("/api/admin/theme-matrix")
      .then(res => res.json())
      .then(data => {
        setTenants(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const toggleSelect = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const applyTheme = async (themeConfig: any) => {
    if (selectedIds.size === 0) return toast.error("Lütfen en az bir şirket seçin");
    setSaving(true);
    
    try {
      const res = await fetch("/api/admin/theme-matrix", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantIds: Array.from(selectedIds),
          theme: themeConfig
        })
      });

      if (!res.ok) throw new Error("Güncelleme başarısız");

      toast.success("Seçili şirketlerin temaları güncellendi!");
      
      // Update local state
      setTenants(prev => prev.map(t => 
        selectedIds.has(t.id) ? { ...t, theme: themeConfig } : t
      ));
      setSelectedIds(new Set());
    } catch (error) {
      toast.error("Bir hata oluştu");
    } finally {
      setSaving(false);
    }
  };

  const applyCustom = () => {
    applyTheme({
      mode: "system",
      light: { primary: customPrimary, background: customBg, menuBackground: customPrimary },
      dark: { primary: customPrimary, background: "#000000", menuBackground: "#000000" }
    });
  };

  if (loading) return <div className="flex items-center justify-center p-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black italic tracking-tighter text-slate-900 dark:text-white uppercase">Genel Renkler (Tema Matrisi)</h1>
          <p className="text-sm text-slate-500 font-medium">Tüm şirketlerin menü ve arka plan renklerini merkezi olarak yönetin.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-xl shadow-slate-200/50 dark:shadow-none">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Şirketler</h2>
            <button 
              onClick={() => setSelectedIds(selectedIds.size === tenants.length ? new Set() : new Set(tenants.map(t => t.id)))}
              className="text-sm font-bold text-primary"
            >
              {selectedIds.size === tenants.length ? "Tüm Seçimi Kaldır" : "Tümünü Seç"}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50 dark:bg-slate-800/50">
                <tr>
                  <th className="px-4 py-3 w-10"></th>
                  <th className="px-4 py-3 font-black">Şirket Adı</th>
                  <th className="px-4 py-3 font-bold">Mevcut Tema (Light / Dark)</th>
                </tr>
              </thead>
              <tbody>
                {tenants.map(t => (
                  <tr key={t.id} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-4 py-3">
                      <input 
                        type="checkbox" 
                        checked={selectedIds.has(t.id)} 
                        onChange={() => toggleSelect(t.id)}
                        className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary"
                      />
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{t.name}</td>
                    <td className="px-4 py-3">
                      {t.theme ? (
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1">
                            <div className="w-4 h-4 rounded-full border border-slate-200" style={{ backgroundColor: t.theme.light?.primary }} />
                            <div className="w-4 h-4 rounded border border-slate-200" style={{ backgroundColor: t.theme.light?.background }} />
                          </div>
                          <span className="text-slate-300">/</span>
                          <div className="flex items-center gap-1">
                            <div className="w-4 h-4 rounded-full border border-slate-700" style={{ backgroundColor: t.theme.dark?.primary }} />
                            <div className="w-4 h-4 rounded border border-slate-700" style={{ backgroundColor: t.theme.dark?.background }} />
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Sistem Varsayılanı</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-xl shadow-slate-200/50 dark:shadow-none">
            <h3 className="text-sm font-black italic uppercase tracking-wider mb-4 text-slate-500">Hazır Paletler</h3>
            <div className="space-y-3">
              {PALETTES.map(p => (
                <button
                  key={p.name}
                  onClick={() => applyTheme(p.config)}
                  disabled={saving || selectedIds.size === 0}
                  className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-primary disabled:opacity-50 transition-all text-left group"
                >
                  <span className="text-sm font-bold text-slate-700 dark:text-slate-300 group-hover:text-primary">{p.name}</span>
                  <div className="flex gap-1">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: p.config.light.primary }} />
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: p.config.dark.primary }} />
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-xl shadow-slate-200/50 dark:shadow-none">
            <h3 className="text-sm font-black italic uppercase tracking-wider mb-4 text-slate-500">Özel Renk Seç</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Ana Renk (Primary)</label>
                <div className="flex gap-2">
                  <input 
                    type="color" 
                    value={customPrimary} 
                    onChange={e => setCustomPrimary(e.target.value)}
                    className="w-10 h-10 rounded cursor-pointer border-0 p-0"
                  />
                  <input 
                    type="text" 
                    value={customPrimary}
                    onChange={e => setCustomPrimary(e.target.value)}
                    className="flex-1 rounded-xl border-slate-200 dark:border-slate-800 bg-transparent text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Arka Plan Rengi</label>
                <div className="flex gap-2">
                  <input 
                    type="color" 
                    value={customBg} 
                    onChange={e => setCustomBg(e.target.value)}
                    className="w-10 h-10 rounded cursor-pointer border-0 p-0"
                  />
                  <input 
                    type="text" 
                    value={customBg}
                    onChange={e => setCustomBg(e.target.value)}
                    className="flex-1 rounded-xl border-slate-200 dark:border-slate-800 bg-transparent text-sm"
                  />
                </div>
              </div>
              <button 
                onClick={applyCustom}
                disabled={saving || selectedIds.size === 0}
                className="w-full py-2 bg-primary text-primary-foreground font-black rounded-xl hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {saving ? "Uygulanıyor..." : "Uygula"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
