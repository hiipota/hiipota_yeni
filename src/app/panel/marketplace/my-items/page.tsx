/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { 
  ShoppingBasket, ArrowLeft, Edit2, Trash2, Ban, Loader2, RefreshCw
} from "lucide-react";
import ModuleBanner from "@/components/ModuleBanner";
import { toast } from "sonner";
import { clsx } from "clsx";
import { format } from "date-fns";

export default function MyMarketplaceItemsPage() {
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Close Listing Modal States
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState("");
  const [closeReason, setCloseReason] = useState("");
  const [closeDescription, setCloseDescription] = useState("");
  const [closeSubmitting, setCloseSubmitting] = useState(false);

  useEffect(() => {
    fetchMyItems();
  }, []);

  const fetchMyItems = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/marketplace/items?myItems=true");
      if (res.ok) {
        const data = await res.json();
        setItems(data);
      }
    } catch {
      toast.error("İlanlar yüklenirken hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCloseModal = (itemId: string) => {
    setSelectedItemId(itemId);
    setShowCloseModal(true);
  };

  const handleCloseItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!closeReason) {
      toast.error("Lütfen kapatma nedeni seçiniz.");
      return;
    }

    setCloseSubmitting(true);
    try {
      const res = await fetch(`/api/marketplace/items/${selectedItemId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "CLOSED",
          closeReason,
          closeDescription
        })
      });

      if (res.ok) {
        toast.success("İlan başarıyla kapatıldı.");
        setShowCloseModal(false);
        setCloseReason("");
        setCloseDescription("");
        fetchMyItems();
      } else {
        toast.error("İlan kapatılırken hata oluştu.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setCloseSubmitting(false);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!confirm("Bu ilanı tamamen silmek istediğinize emin misiniz?")) return;

    try {
      const res = await fetch(`/api/marketplace/items/${itemId}`, {
        method: "DELETE"
      });
      if (res.ok) {
        toast.success("İlan tamamen silindi.");
        fetchMyItems();
      } else {
        toast.error("İlan silinemedi.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="İLANLARIM"
          subtitle="Yayınladığınız ilanları düzenleyebilir, pasife alabilir veya silebilirsiniz."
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

      {loading ? (
        <div className="flex h-[40vh] items-center justify-center">
          <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-12 text-center shadow-sm">
          <ShoppingBasket className="w-12 h-12 text-slate-350 mx-auto mb-4" />
          <h3 className="text-sm font-black uppercase italic text-slate-700 dark:text-slate-300">HENÜZ İLANINIZ YOK</h3>
          <p className="text-xs text-slate-550 dark:text-slate-400">Ürün veya hizmetlerinizi satmak için yeni ilan oluşturun.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {items.map((item) => {
            const photos = JSON.parse(item.photos || "[]");
            const isClosed = item.status === "CLOSED" || item.status === "INACTIVE";

            return (
              <div 
                key={item.id}
                className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-5 shadow-sm flex flex-col md:flex-row gap-5"
              >
                {/* Photo Thumbnail */}
                <div className="w-full md:w-32 aspect-video md:aspect-square bg-slate-100 rounded-2xl overflow-hidden shrink-0">
                  <img src={photos[0] || "/placeholder.png"} alt={item.title} className="w-full h-full object-cover" />
                </div>

                {/* Details */}
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={clsx(
                        "text-[9px] font-black uppercase italic px-2 py-0.5 rounded-lg",
                        isClosed 
                          ? "bg-slate-150 text-slate-600 dark:bg-slate-800 dark:text-slate-400" 
                          : "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/20 dark:text-indigo-400"
                      )}>
                        {item.status === "ACTIVE" ? "YAYINDA" : "KAPALI"}
                      </span>
                      <span className="text-[10px] text-slate-400 font-bold">{format(new Date(item.createdAt), "dd.MM.yyyy")}</span>
                    </div>

                    <h4 className="text-sm font-black uppercase italic text-slate-800 dark:text-white line-clamp-1">{item.title}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed mt-1">{item.summary || item.description}</p>
                    
                    <div className="text-xs font-black italic text-indigo-650 dark:text-indigo-400 mt-2">
                      {item.price.toLocaleString("tr-TR", { style: "currency", currency: "TRY" })}
                    </div>

                    {/* Displays close details if closed */}
                    {isClosed && item.closeReason && (
                      <div className="mt-2.5 p-2 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-100 dark:border-white/5">
                        <p className="text-[9px] font-black uppercase text-slate-400 italic">KAPATMA NEDENİ</p>
                        <p className="text-[10px] font-bold text-slate-600 dark:text-slate-350">{item.closeReason}</p>
                        {item.closeDescription && (
                          <p className="text-[9px] text-slate-500 italic mt-0.5">{item.closeDescription}</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  {!isClosed && (
                    <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-50 dark:border-white/5">
                      <button
                        onClick={() => router.push(`/panel/marketplace/edit/${item.id}`)}
                        className="flex-1 py-2 bg-slate-55 hover:bg-slate-100 dark:bg-white/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 text-[10px] font-black uppercase italic rounded-xl transition-all flex items-center justify-center gap-1.5"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>DÜZENLE</span>
                      </button>

                      <button
                        onClick={() => handleOpenCloseModal(item.id)}
                        className="flex-1 py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-900/30 text-rose-600 dark:text-rose-455 text-[10px] font-black uppercase italic rounded-xl transition-all flex items-center justify-center gap-1.5"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>KAPAT</span>
                      </button>

                      <button
                        onClick={() => handleDeleteItem(item.id)}
                        className="p-2 bg-slate-55 hover:bg-rose-500 dark:hover:bg-rose-900 hover:text-white rounded-xl text-rose-600 dark:text-rose-400 transition-all"
                        title="Tamamen Sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CLOSE ITEM MODAL */}
      {showCloseModal && (
        <div className="fixed inset-0 z-55 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-6 lg:p-8 max-w-md w-full shadow-2xl space-y-6">
            <div>
              <h3 className="text-lg font-black uppercase italic text-slate-800 dark:text-white">İlan Kapatma Formu</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">İlanınızı kapatma nedenini giriniz.</p>
            </div>

            <form onSubmit={handleCloseItemSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-black uppercase italic text-slate-400 mb-1.5">KAPATMA NEDENİ *</label>
                <select
                  required
                  value={closeReason}
                  onChange={e => setCloseReason(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-white/5 border-none rounded-2xl px-4 py-3 text-xs font-black uppercase italic text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/40"
                >
                  <option value="">Neden Seçiniz</option>
                  <option value="Ürün/Hizmet Satıldı">Ürün/Hizmet Satıldı</option>
                  <option value="Şirket İçinde Değerlendirildi">Şirket İçinde Değerlendirildi</option>
                  <option value="Ücretsiz Olarak Verildi">Ücretsiz Olarak Verildi</option>
                  <option value="İlandan Vazgeçildi">İlandan Vazgeçildi</option>
                  <option value="Yanlış İlan Açıldı">Yanlış İlan Açıldı</option>
                  <option value="Süreç Tamamlandı">Süreç Tamamlandı</option>
                  <option value="Başka Platformda Sonuçlandı">Başka Platformda Sonuçlandı</option>
                  <option value="Geçici Olarak Yayından Kaldırıldı">Geçici Olarak Yayından Kaldırıldı</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase italic text-slate-400 mb-1.5">Kapatma Açıklaması (İsteğe Bağlı)</label>
                <textarea
                  rows={4}
                  placeholder="Ekstra ayrıntılar..."
                  value={closeDescription}
                  onChange={e => setCloseDescription(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-white/5 border-none rounded-2xl px-4 py-3 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCloseModal(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-350 text-xs font-black uppercase italic rounded-2xl transition-all"
                >
                  İPTAL
                </button>
                <button
                  type="submit"
                  disabled={closeSubmitting}
                  className="flex-1 py-3 bg-rose-650 hover:bg-rose-700 text-white text-xs font-black uppercase italic rounded-2xl transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-rose-600/20"
                >
                  {closeSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>İLANIMI KAPAT</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}