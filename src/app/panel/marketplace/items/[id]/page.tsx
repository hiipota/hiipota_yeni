/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";

import { 
  ShoppingBasket, ArrowLeft, MessageSquare, AlertTriangle, Eye, ChevronLeft, ChevronRight, CheckCircle2, Clock, Loader2
} from "lucide-react";
import ModuleBanner from "@/components/ModuleBanner";
import { toast } from "sonner";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { clsx } from "clsx";

export default function ItemDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  

  const [item, setItem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  
  // Complaint modal states
  const [showComplaintModal, setShowComplaintModal] = useState(false);
  const [complaintReason, setComplaintReason] = useState("");
  const [complaintNote, setComplaintNote] = useState("");
  const [complaintSubmitting, setComplaintSubmitting] = useState(false);

  const [startingChat, setStartingChat] = useState(false);

  useEffect(() => {
    fetchItem();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const fetchItem = async () => {
    try {
      const res = await fetch(`/api/marketplace/items/${id}`);
      if (res.ok) {
        const data = await res.json();
        setItem(data);
      } else {
        toast.error("İlan bulunamadı.");
        router.push("/panel/marketplace");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setLoading(false);
    }
  };

  const handleStartChat = async () => {
    if (!item) return;
    setStartingChat(true);
    try {
      const res = await fetch("/api/marketplace/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id })
      });
      if (res.ok) {
        const data = await res.json();
        router.push(`/panel/marketplace/messages?convId=${data.conversationId}`);
      } else {
        const err = await res.json();
        toast.error(err.error || "Sohbet başlatılamadı.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setStartingChat(false);
    }
  };

  const handleSendComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintReason) {
      toast.error("Lütfen şikayet nedeni seçiniz.");
      return;
    }
    setComplaintSubmitting(true);
    try {
      const res = await fetch(`/api/marketplace/items/${id}/complaints`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: complaintReason, note: complaintNote })
      });
      if (res.ok) {
        toast.success("Şikayetiniz modül sorumlusuna iletildi.");
        setShowComplaintModal(false);
        setComplaintReason("");
        setComplaintNote("");
      } else {
        toast.error("Şikayet gönderilirken bir hata oluştu.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setComplaintSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
      </div>
    );
  }

  if (!item) return null;

  const photos = JSON.parse(item.photos || "[]");

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="İLAN DETAYI"
          subtitle={item.title}
          icon={<ShoppingBasket className="w-6 h-6 text-indigo-500" />}
          rightContent={
            <button
              onClick={() => router.back()}
              className="flex items-center gap-2 px-6 py-3 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-100 dark:border-white/5 rounded-2xl text-[10px] font-black uppercase italic tracking-wider transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>GERİ DÖN</span>
            </button>
          }
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Photos & Videos */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-4 shadow-sm space-y-4">
            {/* Main Photo Gallery Component */}
            <div className="relative aspect-[4/3] w-full bg-slate-950 rounded-2xl overflow-hidden group">
              {photos.length > 0 ? (
                <img 
                  src={photos[activePhotoIndex]} 
                  alt={item.title} 
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-500">Fotoğraf Yok</div>
              )}

              {/* Navigation Arrows */}
              {photos.length > 1 && (
                <>
                  <button
                    onClick={() => setActivePhotoIndex(prev => (prev === 0 ? photos.length - 1 : prev - 1))}
                    className="absolute left-4 top-1/2 -translate-y-1/2 p-2 bg-black/60 hover:bg-black/80 text-white rounded-full transition-all opacity-0 group-hover:opacity-100"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setActivePhotoIndex(prev => (prev === photos.length - 1 ? 0 : prev + 1))}
                    className="absolute right-4 top-1/2 -translate-y-1/2 p-2 bg-black/60 hover:bg-black/80 text-white rounded-full transition-all opacity-0 group-hover:opacity-100"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail Navigation */}
            {photos.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-thin">
                {photos.map((url: string, index: number) => (
                  <button
                    key={index}
                    onClick={() => setActivePhotoIndex(index)}
                    className={clsx(
                      "w-20 h-16 rounded-xl overflow-hidden border-2 transition-all shrink-0 bg-slate-50",
                      activePhotoIndex === index ? "border-indigo-600 scale-95" : "border-transparent opacity-70 hover:opacity-100"
                    )}
                  >
                    <img src={url} alt="thumb" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Video Integration */}
            {item.video && (
              <div className="border-t border-slate-55 dark:border-white/5 pt-4">
                <h3 className="text-[10px] font-black uppercase italic text-slate-400 mb-2">İLAN VİDEOSU</h3>
                <div className="relative aspect-[16/9] w-full bg-slate-950 rounded-2xl overflow-hidden shadow">
                  <video src={item.video} controls className="w-full h-full object-contain" />
                </div>
              </div>
            )}
          </div>

          {/* Description Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-6 lg:p-8 shadow-sm space-y-4">
            <h2 className="text-xs font-black uppercase italic text-slate-400 tracking-wider">İLAN AÇIKLAMASI</h2>
            <div className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
              {item.description}
            </div>
          </div>
        </div>

        {/* Right Side: Meta details, prices & CTA */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-6 shadow-sm space-y-6">
            {/* Price section */}
            <div className="bg-slate-50 dark:bg-white/5 rounded-2xl p-5 border border-slate-100/50 dark:border-white/5 flex flex-col">
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">FİYAT</span>
              <span className="text-2xl font-black italic text-indigo-600 dark:text-indigo-400">
                {item.price.toLocaleString("tr-TR", { style: "currency", currency: "TRY" })}
              </span>
              {item.negotiable && (
                <span className="inline-block mt-2 text-[9px] text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 dark:text-emerald-400 font-black uppercase italic px-2.5 py-1 rounded-xl self-start">
                  Fiyatta Pazarlık Payı Vardır
                </span>
              )}
            </div>

            {/* Quick Details Table */}
            <div className="space-y-3.5">
              <div className="flex justify-between items-center text-xs pb-3 border-b border-slate-50 dark:border-white/5">
                <span className="font-bold text-slate-400 uppercase italic">KATEGORİ</span>
                <span className="font-black text-slate-700 dark:text-slate-200 uppercase">
                  {item.category === "Diğer" ? item.customCategory : item.category}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs pb-3 border-b border-slate-50 dark:border-white/5">
                <span className="font-bold text-slate-400 uppercase italic">YAYINLAYAN</span>
                <span className="font-black text-slate-700 dark:text-slate-200">{item.ownerName}</span>
              </div>
              <div className="flex justify-between items-center text-xs pb-3 border-b border-slate-50 dark:border-white/5">
                <span className="font-bold text-slate-400 uppercase italic">GÖRÜNTÜLENME</span>
                <span className="font-black text-slate-700 dark:text-slate-200 flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5 text-slate-400" /> {item.viewsCount}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs pb-3 border-b border-slate-50 dark:border-white/5">
                <span className="font-bold text-slate-400 uppercase italic">SON GÜNCELLEME</span>
                <span className="font-black text-slate-700 dark:text-slate-200">
                  {format(new Date(item.updatedAt), "dd MMMM yyyy", { locale: tr })}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-400 uppercase italic">BİTİŞ TARİHİ</span>
                <span className="font-black text-rose-500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {format(new Date(item.expiresAt), "dd.MM.yyyy")}
                </span>
              </div>
            </div>

            {/* CTAs */}
            <div className="space-y-3 pt-4 border-t border-slate-50 dark:border-white/5">
              {!item.isMine ? (
                <>
                  <button
                    onClick={handleStartChat}
                    disabled={startingChat}
                    className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase italic tracking-wider rounded-2xl shadow-lg shadow-indigo-600/20 active:scale-95 transition-all flex items-center justify-center gap-2"
                  >
                    {startingChat ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        <MessageSquare className="w-5 h-5" />
                        <span>SATICIYA SORU SOR / MESAJ AT</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => setShowComplaintModal(true)}
                    className="w-full py-3 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-900/30 text-rose-600 dark:text-rose-400 font-black uppercase italic tracking-wider rounded-2xl transition-all flex items-center justify-center gap-2"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>İlani Şikayet Et</span>
                  </button>
                </>
              ) : (
                <div className="bg-indigo-50/50 dark:bg-indigo-950/10 border border-indigo-100/50 dark:border-indigo-500/10 rounded-2xl p-4 flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-indigo-600" />
                  <span className="text-xs font-black uppercase italic text-indigo-600 dark:text-indigo-400">BU İLAN SİZE AİTTİR</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* COMPLAINT MODAL */}
      {showComplaintModal && (
        <div className="fixed inset-0 z-55 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-6 lg:p-8 max-w-md w-full shadow-2xl space-y-6">
            <div>
              <h3 className="text-lg font-black uppercase italic text-slate-800 dark:text-white">İlan Şikayet Formu</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-1">İlanda uygunsuz veya yanıltıcı bir durum olduğunu düşünüyorsanız şikayet nedeninizi giriniz.</p>
            </div>

            <form onSubmit={handleSendComplaint} className="space-y-4">
              <div>
                <label className="block text-[10px] font-black uppercase italic text-slate-400 mb-1.5">ŞİKAYET NEDENİ *</label>
                <select
                  required
                  value={complaintReason}
                  onChange={e => setComplaintReason(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-white/5 border-none rounded-2xl px-4 py-3 text-xs font-black uppercase italic text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/40"
                >
                  <option value="">Neden Seçiniz</option>
                  <option value="Sahte ilan">Sahte İlan</option>
                  <option value="Uygunsuz içerik">Uygunsuz İçerik</option>
                  <option value="Hakaret">Hakaret / Küfür</option>
                  <option value="Yanıltıcı bilgi">Yanıltıcı Fiyat / Bilgi</option>
                  <option value="Spam">Spam / Tekrarlanan İlan</option>
                  <option value="Yasaklı ürün">Yasaklı Ürün Satışı</option>
                  <option value="Dolandırıcılık şüphesi">Dolandırıcılık Şüphesi</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase italic text-slate-400 mb-1.5">Ekstra Açıklama (İsteğe Bağlı)</label>
                <textarea
                  rows={4}
                  placeholder="Şikayetinizi detaylandırın..."
                  value={complaintNote}
                  onChange={e => setComplaintNote(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-white/5 border-none rounded-2xl px-4 py-3 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowComplaintModal(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-350 text-xs font-black uppercase italic rounded-2xl transition-all"
                >
                  İPTAL
                </button>
                <button
                  type="submit"
                  disabled={complaintSubmitting}
                  className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black uppercase italic rounded-2xl transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-rose-600/20"
                >
                  {complaintSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>ŞİKAYETİ GÖNDER</span>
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