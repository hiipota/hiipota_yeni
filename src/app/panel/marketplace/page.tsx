/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { 
  ShoppingBasket, Plus, Filter, MessageSquare, Settings, FolderOpen, ArrowUpDown, Eye, RefreshCw
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import ModuleBanner from "@/components/ModuleBanner";
import { toast } from "sonner";
import { clsx } from "clsx";

export default function MarketplacePage() {
  const { data: session } = useSession();
  const router = useRouter();

  const [items, setItems] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("newest");
  const [showFilters, setShowFilters] = useState(false);

  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const isCompanyAdmin = session?.user?.role === "COMPANY_ADMIN";
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    fetchCategories();
    fetchItems();
    checkAdminRole();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, sort]);

  const checkAdminRole = async () => {
    if (isSuperAdmin || isCompanyAdmin) {
      setIsAdmin(true);
      return;
    }
    // Modül sorumlusu kontrolü
    try {
      const res = await fetch("/api/admin/module-managers");
      if (res.ok) {
        const data = await res.json();
        const marketplaceManagers = data.moduleManagers.marketplace || [];
        if (marketplaceManagers.includes(session?.user?.id)) {
          setIsAdmin(true);
        }
      }
    } catch {}
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch("/api/marketplace/categories");
      if (res.ok) {
        const data = await res.json();
        setCategories(data);
      }
    } catch {
      console.error(e);
    }
  };

  const fetchItems = async () => {
    setLoading(true);
    try {
      let url = `/api/marketplace/items?sort=${sort}`;
      if (selectedCategory) url += `&category=${encodeURIComponent(selectedCategory)}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;
      if (minPrice) url += `&minPrice=${minPrice}`;
      if (maxPrice) url += `&maxPrice=${maxPrice}`;

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setItems(data);
      }
    } catch {
      toast.error("İlanlar yüklenirken bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="PAZAR YERİ SEPETİ"
          subtitle="Şirket içi kontrollü ve anonim alışveriş platformu. Ürünlerinizi, hizmetlerinizi güvenle paylaşın."
          icon={<ShoppingBasket className="w-6 h-6 text-indigo-500" />}
          onSearch={(q) => {
            setSearch(q);
          }}
          searchPlaceholder="İlanlarda ara..."
          rightContent={
            <div className="flex items-center gap-3">
              <button 
                onClick={() => router.push("/panel/marketplace/messages")}
                className="p-3 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-2xl border border-slate-100 dark:border-white/5 shadow-sm transition-all relative"
                title="Mesajlarım"
              >
                <MessageSquare className="w-5 h-5" />
              </button>
              <button 
                onClick={() => router.push("/panel/marketplace/my-items")}
                className="p-3 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-2xl border border-slate-100 dark:border-white/5 shadow-sm transition-all"
                title="İlanlarım"
              >
                <FolderOpen className="w-5 h-5" />
              </button>
              {isAdmin && (
                <button 
                  onClick={() => router.push("/panel/marketplace/admin")}
                  className="p-3 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-indigo-600 dark:text-indigo-400 rounded-2xl border border-slate-100 dark:border-white/5 shadow-sm transition-all"
                  title="Yönetim Paneli"
                >
                  <Settings className="w-5 h-5" />
                </button>
              )}
              <button 
                onClick={() => router.push("/panel/marketplace/new")}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-[10px] font-black uppercase italic shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-2 group active:scale-95"
              >
                <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
                <span>YENİ İLAN</span>
              </button>
            </div>
          }
        />
      </div>

      {/* FILTER CONTROLS */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-6 shadow-sm flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Categories Horizontal Scroller */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin max-w-full">
            <button
              onClick={() => setSelectedCategory("")}
              className={clsx(
                "px-4 py-2 rounded-2xl text-xs font-black uppercase italic transition-all shrink-0",
                selectedCategory === "" 
                  ? "bg-indigo-600 text-white" 
                  : "bg-slate-50 hover:bg-slate-100 dark:bg-white/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300"
              )}
            >
              TÜMÜ
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.name)}
                className={clsx(
                  "px-4 py-2 rounded-2xl text-xs font-black uppercase italic transition-all shrink-0",
                  selectedCategory === cat.name 
                    ? "bg-indigo-600 text-white" 
                    : "bg-slate-50 hover:bg-slate-100 dark:bg-white/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300"
                )}
              >
                {cat.name.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-4 py-2 bg-slate-50 dark:bg-white/5 rounded-2xl text-xs font-black uppercase italic text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-all"
            >
              <Filter className="w-4 h-4" />
              <span>FİLTRELER</span>
            </button>
            <button
              onClick={fetchItems}
              className="p-2 bg-slate-50 dark:bg-white/5 rounded-2xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-all"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Extended Filters Drawer */}
        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-t border-slate-100 dark:border-white/5 animate-in slide-in-from-top-4 duration-300">
            <div>
              <label className="block text-[10px] font-black uppercase italic text-slate-400 mb-1.5">FİYAT ARALIĞI (MİN)</label>
              <input 
                type="number" 
                placeholder="Min ₺"
                value={minPrice}
                onChange={e => setMinPrice(e.target.value)}
                className="w-full bg-slate-50 dark:bg-white/5 border-none rounded-2xl px-4 py-3 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase italic text-slate-400 mb-1.5">FİYAT ARALIĞI (MAKS)</label>
              <input 
                type="number" 
                placeholder="Maks ₺"
                value={maxPrice}
                onChange={e => setMaxPrice(e.target.value)}
                className="w-full bg-slate-50 dark:bg-white/5 border-none rounded-2xl px-4 py-3 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase italic text-slate-400 mb-1.5">SIRALAMA</label>
              <div className="relative">
                <select
                  value={sort}
                  onChange={e => setSort(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-white/5 border-none rounded-2xl px-4 py-3 text-xs font-black uppercase italic text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/40 appearance-none"
                >
                  <option value="newest">YENİDEN ESKİYE</option>
                  <option value="priceAsc">FİYAT: DÜŞÜKTEN YÜKSEĞE</option>
                  <option value="priceDesc">FİYAT: YÜKSEKTEN DÜŞÜĞE</option>
                </select>
                <ArrowUpDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              </div>
            </div>
            <div className="flex items-end">
              <button
                onClick={fetchItems}
                className="w-full py-3.5 bg-slate-800 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-[10px] font-black uppercase italic tracking-wider rounded-2xl transition-all"
              >
                UYGULA
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ITEMS LISTING GRID */}
      {loading ? (
        <div className="flex h-[40vh] items-center justify-center">
          <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-12 text-center shadow-sm">
          <ShoppingBasket className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-base font-black uppercase italic text-slate-700 dark:text-slate-200 mb-1">İLAN BULUNAMADI</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Kriterlerinize uygun aktif ilan bulunmamaktadır.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map((item) => {
            const photos = JSON.parse(item.photos || "[]");
            const mainPhoto = photos[0] || "/public/placeholder.png";

            return (
              <div 
                key={item.id}
                onClick={() => router.push(`/panel/marketplace/items/${item.id}`)}
                className="group cursor-pointer bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1 flex flex-col"
              >
                {/* Image Container */}
                <div className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-950 overflow-hidden">
                  <img 
                    src={mainPhoto} 
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md text-white text-[9px] font-black uppercase italic px-2.5 py-1 rounded-xl">
                    {item.category === "Diğer" ? item.customCategory?.toUpperCase() : item.category.toUpperCase()}
                  </div>
                  {item.negotiable && (
                    <div className="absolute top-3 right-3 bg-emerald-500 text-white text-[9px] font-black uppercase italic px-2.5 py-1 rounded-xl shadow">
                      PAZARLIKLI
                    </div>
                  )}
                  {item.externalVisibility && (
                    <div className="absolute bottom-3 left-3 bg-indigo-600 text-white text-[9px] font-black uppercase italic px-2 py-0.5 rounded-lg shadow">
                      DIŞA AÇIK
                    </div>
                  )}
                </div>

                {/* Content Container */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <h2 className="font-black text-sm uppercase italic tracking-tight text-slate-800 dark:text-white line-clamp-1 group-hover:text-indigo-600 transition-colors">
                      {item.title}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {item.summary || item.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-50 dark:border-white/5 pt-4 mt-4">
                    <div className="flex flex-col">
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">FİYAT</span>
                      <span className="text-sm font-black italic text-indigo-600 dark:text-indigo-400">
                        {item.price.toLocaleString("tr-TR", { style: "currency", currency: "TRY" })}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-[9px] text-slate-400 font-bold uppercase italic">
                      <Eye className="w-3.5 h-3.5" />
                      <span>{item.viewsCount}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}