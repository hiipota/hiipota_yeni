/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { 
  ShoppingBasket, Upload, X, ArrowLeft, Loader2, Info, CheckCircle
} from "lucide-react";
import ModuleBanner from "@/components/ModuleBanner";
import { toast } from "sonner";
import { clsx } from "clsx";

// Category templates/helper guidelines
const CATEGORY_GUIDES: Record<string, string> = {
  "Araç": "• Marka:\n• Model:\n• Kilometre:\n• Hasar durumu:\n• Muayene tarihi:\n• Yakıt tipi:",
  "Satılık Araba": "• Marka:\n• Model:\n• Kilometre:\n• Hasar durumu:\n• Muayene tarihi:\n• Yakıt tipi:\n• Şanzıman:",
  "Kiralık Ev": "• Metrekare:\n• Oda sayısı:\n• Aidat:\n• Konum bilgisi:\n• Isıtma tipi:\n• Depozito:",
  "Satılık Ev": "• Metrekare:\n• Oda sayısı:\n• Konum bilgisi:\n• Isıtma tipi:\n• Bina yaşı:\n• Kat:",
  "Elektronik": "• Garanti durumu:\n• Çalışma durumu:\n• Kutu/fatura bilgisi:\n• Model/Marka:\n• Kozmetik durum:",
  "Hizmet": "• Hizmet türü:\n• Deneyim süresi:\n• Referanslar:\n• Çalışma saatleri:",
  "Duyurular": ""
};

export default function NewMarketplaceItemPage() {
  
  const router = useRouter();

  const [categories, setCategories] = useState<any[]>([]);
  const [category, setCategory] = useState("");
  const [customCategory, setCustomCategory] = useState("");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [negotiable, setNegotiable] = useState(false);
  const [durationDays, setDurationDays] = useState(30);
  const [externalVisibility, setExternalVisibility] = useState(false);
  const [externalAllowed, setExternalAllowed] = useState(false);

  const [photos, setPhotos] = useState<string[]>([]);
  const [video, setVideo] = useState<string | null>(null);

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchCategories();
    fetchSettings();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await fetch("/api/marketplace/categories");
      if (res.ok) {
        const data = await res.json();
        setCategories(data);
      }
    } catch {}
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/marketplace/settings");
      if (res.ok) {
        const data = await res.json();
        setExternalAllowed(data.externalVisibilityEnabled);
      }
    } catch {}
  };

  const handleCategoryChange = (val: string) => {
    setCategory(val);
    // Apply template guidance
    const guide = CATEGORY_GUIDES[val] || "";
    if (guide) {
      setDescription(guide.replace(/\n/g, "\n"));
    } else {
      setDescription("");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, fileType: "photo" | "video") => {
    const filesList = e.target.files;
    if (!filesList || filesList.length === 0) return;

    setUploading(true);

    const file = filesList[0];
    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", fileType);

    try {
      const res = await fetch("/api/marketplace/upload", {
        method: "POST",
        body: formData
      });

      if (res.ok) {
        const data = await res.json();
        if (fileType === "photo") {
          if (photos.length >= 7) {
            toast.error("Maksimum 7 adet görsel yükleyebilirsiniz.");
          } else {
            setPhotos(prev => [...prev, data.url]);
            toast.success("Görsel başarıyla yüklendi.");
          }
        } else {
          setVideo(data.url);
          toast.success("Video başarıyla yüklendi.");
        }
      } else {
        const errorData = await res.json();
        toast.error(errorData.error || "Dosya yüklenemedi.");
      }
    } catch {
      toast.error("Dosya yükleme sırasında hata oluştu.");
    } finally {
      setUploading(false);
      // Reset input
      e.target.value = "";
    }
  };

  const removePhoto = (index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const removeVideo = () => {
    setVideo(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!category) {
      toast.error("Lütfen bir kategori seçiniz.");
      return;
    }
    if (category === "Diğer" && !customCategory.trim()) {
      toast.error("Lütfen kategori adını yazınız.");
      return;
    }
    if (photos.length === 0) {
      toast.error("En az 1 adet ilan fotoğrafı yüklemeniz zorunlu.");
      return;
    }
    if (!title.trim() || !description.trim() || !price) {
      toast.error("Lütfen tüm zorunlu alanları doldurunuz.");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/marketplace/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          customCategory: category === "Diğer" ? customCategory : null,
          title,
          summary,
          description,
          price: parseFloat(price),
          negotiable,
          photos,
          video,
          durationDays: parseInt(durationDays.toString()),
          externalVisibility
        })
      });

      if (res.ok) {
        toast.success("İlan başarıyla yayına alındı.");
        router.push("/panel/marketplace");
      } else {
        const err = await res.json();
        toast.error(err.error || "İlan verilirken hata oluştu.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="YENİ İLAN OLUŞTUR"
          subtitle="Gerekli bilgileri doldurarak şirket içi ilanınızı hemen paylaşın."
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

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Form Content */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-6 lg:p-8 shadow-sm space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Category Select */}
            <div>
              <label className="block text-[10px] font-black uppercase italic text-slate-400 mb-2">KATEGORİ *</label>
              <select
                value={category}
                onChange={e => handleCategoryChange(e.target.value)}
                required
                className="w-full bg-slate-50 dark:bg-white/5 border-none rounded-2xl px-4 py-3 text-xs font-black uppercase italic text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/40"
              >
                <option value="">Kategori Seçiniz</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>{c.name.toUpperCase()}</option>
                ))}
              </select>
            </div>

            {/* Custom Category Input if 'Diğer' */}
            {category === "Diğer" && (
              <div>
                <label className="block text-[10px] font-black uppercase italic text-slate-400 mb-2">KATEGORİ ADI YAZINIZ *</label>
                <input
                  type="text"
                  required
                  placeholder="Kategori Adı..."
                  value={customCategory}
                  onChange={e => setCustomCategory(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-white/5 border-none rounded-2xl px-4 py-3 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase italic text-slate-400 mb-2">İLAN BAŞLIĞI *</label>
            <input
              type="text"
              required
              maxLength={100}
              placeholder="Örn: Kusursuz Durumda Bisiklet, iPhone 13 Pro Max vb."
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full bg-slate-50 dark:bg-white/5 border-none rounded-2xl px-4 py-3 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase italic text-slate-400 mb-2">İLAN ÖN BİLGİLENDİRME METNİ</label>
            <input
              type="text"
              maxLength={200}
              placeholder="İlan listesinde görünecek kısa açıklama (Maks 200 karakter)"
              value={summary}
              onChange={e => setSummary(e.target.value)}
              className="w-full bg-slate-50 dark:bg-white/5 border-none rounded-2xl px-4 py-3 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-[10px] font-black uppercase italic text-slate-400">AYRINTILI AÇIKLAMA *</label>
              {CATEGORY_GUIDES[category] && (
                <span className="flex items-center gap-1 text-[9px] text-indigo-500 font-bold uppercase italic">
                  <Info className="w-3 h-3" /> Şablon Yönlendirici Aktif
                </span>
              )}
            </div>
            <textarea
              required
              rows={8}
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full bg-slate-50 dark:bg-white/5 border-none rounded-2xl px-4 py-4 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/40"
              placeholder="Ürününüzü veya hizmetinizi detaylandırın..."
            />
          </div>

          {/* Pricing & Duration */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-[10px] font-black uppercase italic text-slate-400 mb-2">FİYAT (₺) *</label>
              <input
                type="number"
                required
                min={0}
                placeholder="0.00"
                value={price}
                onChange={e => setPrice(e.target.value)}
                className="w-full bg-slate-50 dark:bg-white/5 border-none rounded-2xl px-4 py-3 text-xs font-black italic text-indigo-600 dark:text-indigo-400 outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase italic text-slate-400 mb-2">İLAN SÜRESİ (GÜN) *</label>
              <input
                type="number"
                required
                min={10}
                max={90}
                value={durationDays}
                onChange={e => setDurationDays(parseInt(e.target.value))}
                className="w-full bg-slate-50 dark:bg-white/5 border-none rounded-2xl px-4 py-3 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            <div className="flex flex-col justify-end pb-3">
              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={negotiable}
                  onChange={e => setNegotiable(e.target.checked)}
                  className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:bg-slate-800 dark:border-white/10"
                />
                <span className="text-[10px] font-black uppercase italic text-slate-600 dark:text-slate-400 group-hover:text-slate-800 transition-colors">
                  PAZARLIK DURUMU AKTİF
                </span>
              </label>
            </div>
          </div>

          {/* Visibility settings if allowed */}
          {externalAllowed && (
            <div className="bg-indigo-50/50 dark:bg-indigo-950/10 border border-indigo-100/50 dark:border-indigo-500/10 rounded-2xl p-4 flex flex-col gap-2">
              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={externalVisibility}
                  onChange={e => setExternalVisibility(e.target.checked)}
                  className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:bg-slate-850 dark:border-white/10"
                />
                <span className="text-xs font-black uppercase italic text-indigo-600 dark:text-indigo-400 group-hover:text-indigo-800 transition-colors">
                  DİĞER ŞİRKETLERDE DE GÖRÜNTÜLENSİN Mİ?
                </span>
              </label>
              <p className="text-[10px] text-slate-500 dark:text-slate-450 italic leading-relaxed">
                * Bu özellik seçilse dahi şirket adınız, logonuz, çalışan/departman isminiz gibi kurumsal ve kişisel bilgiler hiçbir durumda dışarı sızmayacak, ilanınız tamamen anonim olarak listelenecektir.
              </p>
            </div>
          )}
        </div>

        {/* Right Col: Photo & Video Upload */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-6 shadow-sm space-y-6">
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-[10px] font-black uppercase italic text-slate-400">İLAN GÖRSELLERİ * (EN AZ 1, EN FAZLA 7)</label>
                <span className="text-[10px] text-indigo-500 font-bold">{photos.length}/7</span>
              </div>

              {/* Photo grid */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                {photos.map((url, i) => (
                  <div key={i} className="relative aspect-square rounded-2xl overflow-hidden border border-slate-100 dark:border-white/5 group bg-slate-50">
                    <img src={url} alt="upload" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removePhoto(i)}
                      className="absolute top-1 right-1 p-1 bg-black/60 hover:bg-red-500 text-white rounded-full transition-all"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {photos.length < 7 && (
                  <label className={clsx(
                    "relative aspect-square rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all hover:bg-slate-50 dark:hover:bg-white/5",
                    uploading ? "border-slate-300" : "border-slate-200 dark:border-white/10"
                  )}>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={e => handleFileUpload(e, "photo")}
                      disabled={uploading}
                      className="hidden"
                    />
                    <Upload className="w-5 h-5 text-slate-400 mb-1" />
                    <span className="text-[8px] text-slate-400 font-bold uppercase">GÖRSEL EKLE</span>
                  </label>
                )}
              </div>
              <p className="text-[9px] text-slate-400 italic">Maksimum görsel boyutu: her biri 10MB (JPG, PNG, WEBP)</p>
            </div>

            <div className="border-t border-slate-50 dark:border-white/5 pt-6">
              <label className="block text-[10px] font-black uppercase italic text-slate-400 mb-2">OPSİYONEL VİDEO (MAKS 1)</label>

              {video ? (
                <div className="relative aspect-[16/9] rounded-2xl overflow-hidden border border-slate-100 dark:border-white/5 bg-slate-950 mb-3">
                  <video src={video} controls className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={removeVideo}
                    className="absolute top-2 right-2 p-1.5 bg-black/60 hover:bg-red-500 text-white rounded-full transition-all"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <label className="w-full py-8 border-2 border-dashed border-slate-200 dark:border-white/10 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5 transition-all mb-3">
                  <input
                    type="file"
                    accept="video/mp4"
                    onChange={e => handleFileUpload(e, "video")}
                    disabled={uploading}
                    className="hidden"
                  />
                  <Upload className="w-6 h-6 text-slate-400 mb-1" />
                  <span className="text-[10px] text-slate-400 font-black uppercase italic">VİDEO YÜKLE</span>
                </label>
              )}
              <p className="text-[9px] text-slate-400 italic">Desteklenen format: MP4 (Maks 60 saniye, 100MB)</p>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || uploading}
            className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase italic tracking-wider rounded-2xl shadow-lg shadow-indigo-600/20 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            {submitting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <CheckCircle className="w-5 h-5" />
                <span>İLAN YAYINLA</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}