/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { 
  ShoppingBasket, ArrowLeft, ShieldAlert, FolderOpen, Plus, Loader2, ToggleLeft, ToggleRight, RefreshCw, Layers, Shield
} from "lucide-react";
import ModuleBanner from "@/components/ModuleBanner";
import { toast } from "sonner";
import { clsx } from "clsx";
import { format } from "date-fns";

export default function MarketplaceAdminPage() {
  const router = useRouter();
  const { data: session } = useSession();

  const [activeTab, setActiveTab] = useState("complaints"); // complaints, categories, words, logs, settings
  const [complaints, setComplaints] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [words, setWords] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);

  const [loading, setLoading] = useState(true);

  // New Category & Word States
  const [newCatName, setNewCatName] = useState("");
  const [newWord, setNewWord] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  // Suspend modal states
  const [showSuspendModal, setShowSuspendModal] = useState(false);
  const [suspendComplaintId, setSuspendComplaintId] = useState("");
  const [suspendReason, setSuspendReason] = useState("");

  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const isCompanyAdmin = session?.user?.role === "COMPANY_ADMIN";

  useEffect(() => {
    loadTabData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const loadTabData = async () => {
    setLoading(true);
    try {
      if (activeTab === "complaints") {
        const res = await fetch("/api/marketplace/admin/complaints");
        if (res.ok) setComplaints(await res.json());
      } else if (activeTab === "categories") {
        const res = await fetch("/api/marketplace/categories");
        if (res.ok) setCategories(await res.json());
      } else if (activeTab === "words") {
        const res = await fetch("/api/marketplace/banned-words");
        if (res.ok) setWords(await res.json());
      } else if (activeTab === "logs") {
        const res = await fetch("/api/marketplace/admin/logs");
        if (res.ok) setLogs(await res.json());
      } else if (activeTab === "settings") {
        const res = await fetch("/api/marketplace/settings");
        if (res.ok) setSettings(await res.json());
      }
    } catch {
      toast.error("Veriler yüklenirken hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  const handleComplaintAction = async (complaintId: string, action: "RESOLVE" | "DISMISS" | "SUSPEND_ITEM", reason?: string) => {
    setActionLoading(true);
    try {
      const res = await fetch("/api/marketplace/admin/complaints", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ complaintId, action, reason })
      });
      if (res.ok) {
        toast.success("İşlem başarıyla uygulandı.");
        setShowSuspendModal(false);
        setSuspendReason("");
        setSuspendComplaintId("");
        loadTabData();
      } else {
        toast.error("İşlem başarısız.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setActionLoading(true);
    try {
      const res = await fetch("/api/marketplace/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCatName })
      });
      if (res.ok) {
        toast.success("Kategori başarıyla eklendi.");
        setNewCatName("");
        loadTabData();
      } else {
        toast.error("Kategori eklenemedi.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddWord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim()) return;
    setActionLoading(true);
    try {
      const res = await fetch("/api/marketplace/banned-words", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word: newWord })
      });
      if (res.ok) {
        toast.success("Yasaklı kelime eklendi.");
        setNewWord("");
        loadTabData();
      } else {
        toast.error("Kelime eklenemedi.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateSettings = async (externalEnabled: boolean) => {
    try {
      const res = await fetch("/api/marketplace/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ externalVisibilityEnabled: externalEnabled })
      });
      if (res.ok) {
        toast.success("Ayarlar güncellendi.");
        loadTabData();
      }
    } catch {
      toast.error("Bağlantı hatası.");
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="MARKETPLACE YÖNETİMİ"
          subtitle="Yönetici ekranlarından ilan şikayetlerini, kategorileri, yasaklı kelimeleri ve log kayıtlarını inceleyebilirsiniz."
          icon={<ShoppingBasket className="w-6 h-6 text-indigo-500" />}
          rightContent={
            <button
              onClick={() => router.push("/panel/marketplace")}
              className="flex items-center gap-2 px-6 py-3 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-100 dark:border-white/5 rounded-2xl text-[10px] font-black uppercase italic tracking-wider transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>GERİ DÖN</span>
            </button>
          }
        />
      </div>

      {/* Tabs list */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-3 shadow-sm flex flex-wrap gap-2">
        <button
          onClick={() => setActiveTab("complaints")}
          className={clsx(
            "px-5 py-3 rounded-2xl text-xs font-black uppercase italic transition-all flex items-center gap-2",
            activeTab === "complaints" ? "bg-indigo-600 text-white" : "hover:bg-slate-50 dark:hover:bg-white/5 text-slate-500 dark:text-slate-400"
          )}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>ŞİKAYETLER</span>
        </button>
        {isSuperAdmin && (
          <>
            <button
              onClick={() => setActiveTab("categories")}
              className={clsx(
                "px-5 py-3 rounded-2xl text-xs font-black uppercase italic transition-all flex items-center gap-2",
                activeTab === "categories" ? "bg-indigo-600 text-white" : "hover:bg-slate-50 dark:hover:bg-white/5 text-slate-500 dark:text-slate-400"
              )}
            >
              <Layers className="w-4 h-4" />
              <span>KATEGORİLER</span>
            </button>
            <button
              onClick={() => setActiveTab("words")}
              className={clsx(
                "px-5 py-3 rounded-2xl text-xs font-black uppercase italic transition-all flex items-center gap-2",
                activeTab === "words" ? "bg-indigo-600 text-white" : "hover:bg-slate-50 dark:hover:bg-white/5 text-slate-500 dark:text-slate-400"
              )}
            >
              <Shield className="w-4 h-4" />
              <span>YASAKLI KELİMELER</span>
            </button>
          </>
        )}
        {(isSuperAdmin || isCompanyAdmin) && (
          <>
            <button
              onClick={() => setActiveTab("logs")}
              className={clsx(
                "px-5 py-3 rounded-2xl text-xs font-black uppercase italic transition-all flex items-center gap-2",
                activeTab === "logs" ? "bg-indigo-600 text-white" : "hover:bg-slate-50 dark:hover:bg-white/5 text-slate-500 dark:text-slate-400"
              )}
            >
              <FolderOpen className="w-4 h-4" />
              <span>LOG KAYITLARI</span>
            </button>
            <button
              onClick={() => setActiveTab("settings")}
              className={clsx(
                "px-5 py-3 rounded-2xl text-xs font-black uppercase italic transition-all flex items-center gap-2",
                activeTab === "settings" ? "bg-indigo-600 text-white" : "hover:bg-slate-50 dark:hover:bg-white/5 text-slate-500 dark:text-slate-400"
              )}
            >
              <ToggleLeft className="w-4 h-4" />
              <span>AYARLAR</span>
            </button>
          </>
        )}
      </div>

      {/* Tab Contents */}
      {loading ? (
        <div className="flex h-[40vh] items-center justify-center">
          <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-6 lg:p-8 shadow-sm">
          {/* 1. Complaints */}
          {activeTab === "complaints" && (
            <div className="space-y-4">
              <h3 className="text-xs font-black uppercase italic text-slate-400 mb-4">ŞİKAYET LİSTESİ</h3>
              {complaints.length === 0 ? (
                <div className="text-center py-12 text-slate-400 italic">Herhangi bir şikayet bulunmuyor.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-white/5 text-[10px] font-black uppercase italic text-slate-400">
                        <th className="py-3 px-4">İlan Başlığı</th>
                        <th className="py-3 px-4">Rapor Eden</th>
                        <th className="py-3 px-4">Şikayet Nedeni</th>
                        <th className="py-3 px-4">Açıklama</th>
                        <th className="py-3 px-4">Tarih</th>
                        <th className="py-3 px-4 text-center">Durum</th>
                        <th className="py-3 px-4 text-right">İşlemler</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                      {complaints.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50/50 dark:hover:bg-white/5 transition-all">
                          <td className="py-4 px-4 font-black uppercase italic text-slate-800 dark:text-white">{c.item?.title || "Kaldırılmış İlan"}</td>
                          <td className="py-4 px-4 font-bold text-slate-650 dark:text-slate-300">{c.reporter?.firstName} {c.reporter?.lastName}</td>
                          <td className="py-4 px-4"><span className="text-rose-500 font-semibold">{c.reason}</span></td>
                          <td className="py-4 px-4 text-slate-500 max-w-[200px] truncate">{c.note || "-"}</td>
                          <td className="py-4 px-4 text-slate-400">{format(new Date(c.createdAt), "dd.MM.yyyy HH:mm")}</td>
                          <td className="py-4 px-4 text-center">
                            <span className={clsx(
                              "px-2 py-0.5 rounded-lg text-[9px] font-black uppercase italic",
                              c.status === "PENDING" ? "bg-amber-100 text-amber-800" : c.status === "RESOLVED" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-800"
                            )}>
                              {c.status}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-right space-x-2">
                            {c.status === "PENDING" && (
                              <>
                                <button
                                  onClick={() => handleComplaintAction(c.id, "DISMISS")}
                                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 rounded-xl text-[9px] font-black uppercase italic transition-all"
                                >
                                  REDDET
                                </button>
                                <button
                                  onClick={() => {
                                    setSuspendComplaintId(c.id);
                                    setShowSuspendModal(true);
                                  }}
                                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-[9px] font-black uppercase italic transition-all shadow"
                                >
                                  İlani Askıya Al
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 2. Categories */}
          {activeTab === "categories" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-black uppercase italic text-slate-400">KATEGORİ LİSTESİ</h3>
                <form onSubmit={handleAddCategory} className="flex gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Yeni Kategori..."
                    value={newCatName}
                    onChange={e => setNewCatName(e.target.value)}
                    className="bg-slate-50 dark:bg-white/5 border-none rounded-xl px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-655 hover:bg-indigo-700 text-white rounded-xl text-xs font-black uppercase italic transition-all flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> EKLE
                  </button>
                </form>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {categories.map((c) => (
                  <div key={c.id} className="p-4 bg-slate-50 dark:bg-white/5 rounded-2xl flex items-center justify-between border border-slate-100 dark:border-white/5">
                    <span className="text-xs font-black uppercase italic text-slate-700 dark:text-slate-200">{c.name}</span>
                    <span className="text-[8px] font-bold text-slate-400 uppercase italic">
                      {c.isDefault ? "VARSAYILAN" : "KULLANICI"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Banned Words */}
          {activeTab === "words" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-black uppercase italic text-slate-400">YASAKLI KELİME FİLTRESİ</h3>
                <form onSubmit={handleAddWord} className="flex gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Kelime ekle..."
                    value={newWord}
                    onChange={e => setNewWord(e.target.value)}
                    className="bg-slate-50 dark:bg-white/5 border-none rounded-xl px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl text-xs font-black uppercase italic transition-all flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> EKLE
                  </button>
                </form>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {words.map((w) => (
                  <div key={w.id} className="px-4 py-2 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-100 dark:border-white/5 flex items-center gap-2">
                    <span className="text-xs font-semibold text-rose-500">{w.word}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Audit Logs */}
          {activeTab === "logs" && (
            <div className="space-y-4">
              <h3 className="text-xs font-black uppercase italic text-slate-400 mb-4">MODÜL HAREKET LOGLARI</h3>
              {logs.length === 0 ? (
                <div className="text-center py-12 text-slate-400 italic">Log kaydı bulunmuyor.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-white/5 text-[10px] font-black uppercase italic text-slate-400">
                        <th className="py-3 px-4">Kullanıcı</th>
                        <th className="py-3 px-4">Aksiyon</th>
                        <th className="py-3 px-4">Detaylar</th>
                        <th className="py-3 px-4">IP Adresi</th>
                        <th className="py-3 px-4">Tarih</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                      {logs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-55/50 dark:hover:bg-white/5 transition-all">
                          <td className="py-3 px-4 font-bold text-slate-700 dark:text-slate-200">
                            {log.user ? `${log.user.firstName} ${log.user.lastName}` : "Sistem"}
                          </td>
                          <td className="py-3 px-4 font-black uppercase italic text-indigo-600 dark:text-indigo-400">{log.action}</td>
                          <td className="py-3 px-4 text-slate-500 font-mono text-[10px] max-w-[300px] truncate" title={log.details}>
                            {log.details}
                          </td>
                          <td className="py-3 px-4 text-slate-400">{log.ipAddress || "-"}</td>
                          <td className="py-3 px-4 text-slate-400">{format(new Date(log.createdAt), "dd.MM.yyyy HH:mm:ss")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 5. Settings */}
          {activeTab === "settings" && settings && (
            <div className="space-y-6 max-w-xl">
              <h3 className="text-xs font-black uppercase italic text-slate-400">MODÜL AYARLARI</h3>
              <div className="bg-slate-50 dark:bg-white/5 rounded-3xl p-6 border border-slate-100 dark:border-white/5 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h4 className="text-xs font-black uppercase italic text-slate-700 dark:text-slate-200">Şirketler Arası Görünürlük</h4>
                    <p className="text-[10px] text-slate-550 dark:text-slate-400 italic leading-relaxed mt-1">
                      Bu ayar açık olduğunda, çalışanlarınız ilan oluştururken ilanlarının diğer şirketlerde de anonim olarak listelenmesini talep edebilirler.
                    </p>
                  </div>
                  <button
                    onClick={() => handleUpdateSettings(!settings.externalVisibilityEnabled)}
                    className="shrink-0 text-slate-500 hover:text-indigo-600 transition-colors"
                  >
                    {settings.externalVisibilityEnabled ? (
                      <ToggleRight className="w-12 h-12 text-indigo-600" />
                    ) : (
                      <ToggleLeft className="w-12 h-12 text-slate-400" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUSPEND ITEM MODAL */}
      {showSuspendModal && (
        <div className="fixed inset-0 z-55 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-6 lg:p-8 max-w-md w-full shadow-2xl space-y-6">
            <div>
              <h3 className="text-lg font-black uppercase italic text-slate-800 dark:text-white">İlanı Askıya Al</h3>
              <p className="text-xs text-slate-550 dark:text-slate-400 mt-1">İlanın askıya alınma sebebini girin. Sebep ilanın sahibine bildirilecektir.</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black uppercase italic text-slate-400 mb-1.5">ASKIYA ALMA NEDENİ *</label>
                <select
                  required
                  value={suspendReason}
                  onChange={e => setSuspendReason(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-white/5 border-none rounded-2xl px-4 py-3.5 text-xs font-black uppercase italic text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/40"
                >
                  <option value="">Neden Seçiniz</option>
                  <option value="Uygunsuz İçerik Paylaşımı">Uygunsuz İçerik Paylaşımı</option>
                  <option value="Sahte/Yanıltıcı İlan Şüphesi">Sahte/Yanıltıcı İlan Şüphesi</option>
                  <option value="Yasaklı Ürün/Hizmet Listeleme">Yasaklı Ürün/Hizmet Listeleme</option>
                  <option value="Küfür / Hakaret İçeren Yazışma veya İlan">Küfür / Hakaret İçeren Yazışma veya İlan</option>
                  <option value="Spam / Kural İhlali">Spam / Kural İhlali</option>
                  <option value="Geçici Olarak Yayından Kaldırıldı">Geçici Olarak Yayından Kaldırıldı</option>
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowSuspendModal(false);
                    setSuspendReason("");
                    setSuspendComplaintId("");
                  }}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-350 text-xs font-black uppercase italic rounded-2xl transition-all"
                >
                  İPTAL
                </button>
                <button
                  onClick={() => {
                    if (!suspendReason) {
                      toast.error("Lütfen bir askıya alma nedeni seçiniz.");
                      return;
                    }
                    handleComplaintAction(suspendComplaintId, "SUSPEND_ITEM", suspendReason);
                  }}
                  disabled={actionLoading}
                  className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black uppercase italic rounded-2xl transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-rose-600/20"
                >
                  {actionLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>ASKIYA AL VE BİLDİR</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}