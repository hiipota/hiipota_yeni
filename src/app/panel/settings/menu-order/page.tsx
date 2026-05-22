"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { GripVertical, ChevronUp, ChevronDown, Save, Check, RefreshCw } from "lucide-react";
import { MENU_DEFINITIONS } from "@/lib/menu-definitions";
import { DEFAULT_MENU_ORDER, useMenuOrder } from "@/context/MenuOrderContext";
import TenantSelector from "@/components/TenantSelector";


export default function MenuOrderPage() {
  const { data: session } = useSession();
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const isAdmin = isSuperAdmin || session?.user?.role === "COMPANY_ADMIN";
  const { refresh: refreshMenuOrder } = useMenuOrder();

  const [selectedTenantId, setSelectedTenantId] = useState<string>("");
  const [order, setOrder] = useState<string[]>(DEFAULT_MENU_ORDER);
  const [applyToAll, setApplyToAll] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [dragging, setDragging] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);

  // Şirket admini kendi tenant'ını kullanır
  const tenantId = isSuperAdmin ? selectedTenantId : (session?.user?.tenantId ?? "");

  const fetchOrder = useCallback(async () => {
    if (!tenantId) return;
    setLoading(true);
    const res = await fetch(`/api/admin/menu-order?tenantId=${tenantId}`).catch(() => null);
    if (res?.ok) {
      const d = await res.json();
      if (Array.isArray(d.menuOrder) && d.menuOrder.length > 0) {
        setOrder(d.menuOrder);
      }
    }
    setLoading(false);
  }, [tenantId]);

  useEffect(() => { fetchOrder(); }, [fetchOrder]);

  // Şirket admin otomatik tenant seç
  useEffect(() => {
    if (!isSuperAdmin && session?.user?.tenantId) {
      setSelectedTenantId(session.user.tenantId);
    }
  }, [isSuperAdmin, session]);

  const moveItem = (from: number, to: number) => {
    const newOrder = [...order];
    const [item] = newOrder.splice(from, 1);
    newOrder.splice(to, 0, item);
    setOrder(newOrder);
  };

  const handleSave = async () => {
    if (!tenantId && !applyToAll) return;
    setLoading(true);
    const res = await fetch("/api/admin/menu-order", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenantId, menuOrder: order, applyToAll }),
    });
    if (res.ok) {
      setSaved(true);
      refreshMenuOrder(); // Sidebar'ı güncelle
      setTimeout(() => setSaved(false), 2000);
    }
    setLoading(false);
  };

  const resetDefault = () => setOrder([...DEFAULT_MENU_ORDER]);

  // Drag & Drop handlers
  const onDragStart = (i: number) => setDragging(i);
  const onDragOver = (e: React.DragEvent, i: number) => { e.preventDefault(); setDragOver(i); };
  const onDrop = (i: number) => {
    if (dragging !== null && dragging !== i) moveItem(dragging, i);
    setDragging(null);
    setDragOver(null);
  };
  const onDragEnd = () => { setDragging(null); setDragOver(null); };

  if (!isAdmin) {
    return <div className="text-slate-500 text-sm">Bu sayfa sadece admin kullanıcılar için görünür.</div>;
  }

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
          <GripVertical className="w-7 h-7 text-blue-600" />
          Menü Sırası
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          Modülleri sürükleyerek veya ok tuşlarıyla sıralayın. Ayarlar her zaman en sonda kalır.
        </p>
      </div>

      {/* Şirket Seçici — sadece süper admin */}
      {isSuperAdmin && (
        <TenantSelector
          selectedTenantId={selectedTenantId}
          onSelect={(id) => { setSelectedTenantId(id || ""); }}
        />
      )}

      {/* Menü Listesi */}
      {tenantId || applyToAll ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Menü Öğeleri (Sürükle veya Ok ile Sırala)</p>
            <button
              onClick={resetDefault}
              className="text-xs text-slate-400 hover:text-slate-600 flex items-center gap-1 transition-colors"
            >
              <RefreshCw className="w-3 h-3" /> Varsayılan
            </button>
          </div>

          <div className="divide-y divide-gray-50">
            {order.map((key, i) => {
              const def = MENU_DEFINITIONS[key];
              if (!def) return null;
              const Icon = def.icon;
              const isDragged = dragging === i;
              const isOver = dragOver === i;

              return (
                <div
                  key={key}
                  draggable
                  onDragStart={() => onDragStart(i)}
                  onDragOver={(e) => onDragOver(e, i)}
                  onDrop={() => onDrop(i)}
                  onDragEnd={onDragEnd}
                  className={`flex items-center gap-4 px-5 py-4 transition-all cursor-grab active:cursor-grabbing select-none
                    ${isDragged ? "opacity-40 bg-blue-50" : ""}
                    ${isOver && !isDragged ? "bg-indigo-50 border-l-4 border-indigo-400" : ""}
                    hover:bg-gray-50
                  `}
                >
                  <GripVertical className="w-5 h-5 text-slate-300 shrink-0" />

                  <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-blue-600" />
                  </div>

                  <span className="flex-1 font-medium text-slate-700 text-sm">{def.name}</span>

                  <div className="flex flex-col gap-0.5">
                    <button
                      onClick={() => i > 0 && moveItem(i, i - 1)}
                      disabled={i === 0}
                      className="p-1 hover:bg-gray-100 rounded-lg disabled:opacity-20 transition-colors text-slate-400"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => i < order.length - 1 && moveItem(i, i + 1)}
                      disabled={i === order.length - 1}
                      className="p-1 hover:bg-gray-100 rounded-lg disabled:opacity-20 transition-colors text-slate-400"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Ayarlar — her zaman sonda, değiştirilemez */}
          <div className="flex items-center gap-4 px-5 py-4 bg-slate-50 border-t border-dashed border-gray-200 opacity-60">
            <GripVertical className="w-5 h-5 text-slate-200 shrink-0" />
            <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              </svg>
            </div>
            <span className="flex-1 font-medium text-slate-500 text-sm">Ayarlar <span className="text-[10px] bg-slate-200 text-slate-500 px-1.5 py-0.5 rounded-full ml-1">Her zaman sonda</span></span>
          </div>
        </div>
      ) : (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center text-amber-700 text-sm">
          {isSuperAdmin ? "Lütfen hangi şirkete uygulanacağını seçin." : "Şirket bilgisi bulunamadı."}
        </div>
      )}

      {/* Kaydet */}
      {(tenantId || (isSuperAdmin && order.length > 0)) && (
        <div className="space-y-4">
          {isSuperAdmin && (
            <label className="flex items-center gap-3 p-4 bg-blue-50 border border-blue-100 rounded-2xl cursor-pointer hover:bg-blue-100 transition-colors group">
              <div className="relative flex items-center">
                <input
                  type="checkbox"
                  checked={applyToAll}
                  onChange={(e) => setApplyToAll(e.target.checked)}
                  className="peer h-5 w-5 cursor-pointer appearance-none rounded-md border border-blue-300 bg-white checked:bg-blue-600 transition-all"
                />
                <Check className="absolute h-3.5 w-3.5 text-white opacity-0 peer-checked:opacity-100 left-0.5 pointer-events-none" />
              </div>
              <div>
                <p className="text-sm font-bold text-blue-900 leading-tight">Tüm Şirketlere Uygula</p>
                <p className="text-[10px] text-blue-600 font-medium">Bu menü sırasını sistemdeki tüm şirketlere yansıt.</p>
              </div>
            </label>
          )}

          <button
            onClick={handleSave}
            disabled={loading || (!tenantId && !applyToAll)}
            className={`w-full flex items-center justify-center gap-2 px-6 py-4 rounded-2xl font-bold text-sm transition-all shadow-lg ${
              saved ? "bg-green-600 text-white" : "bg-blue-600 hover:bg-blue-700 text-white"
            } disabled:opacity-50`}
          >
            {saved ? <Check className="w-5 h-5" /> : loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
            {saved ? "Tüm Şirketlere Uygulandı!" : loading ? "İşlem Yapılıyor..." : applyToAll ? "Sırayı Tüm Şirketlere Uygula" : "Sırayı Kaydet"}
          </button>
        </div>
      )}
    </div>
  );
}
