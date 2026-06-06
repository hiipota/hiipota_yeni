"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical,
  Plus,
  Save,
  ArrowLeft,
  Settings2, LayoutGrid,
  FileText,
  Clock,
  ShieldAlert,
  Loader2,
  Trash2,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileBox, Building2
} from "lucide-react";
import { clsx } from "clsx";
import Link from "next/link";
import ModuleBanner from "@/components/ModuleBanner";

interface DocSetting {
  id: string;
  name: string;
  description: string;
  status: "MANDATORY" | "OPTIONAL" | "NOT_REQUIRED";
  order: number;
  hasExpiry: boolean;
  expiryWarningDays: number;
  isCustom: boolean;
  isArchived?: boolean;
}

function SortableItem({
  doc,
  onEdit,
}: {
  doc: DocSetting;
  onEdit: (doc: DocSetting) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: doc.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const getStatusBadge = () => {
    if (doc.isArchived || doc.status === "NOT_REQUIRED") {
      return (
        <span className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/5 text-slate-500 text-[10px] font-black uppercase italic flex items-center gap-1">
          <EyeOff className="w-3 h-3" />
          İstenmiyor / Arşiv
        </span>
      );
    }
    if (doc.status === "OPTIONAL") {
      return (
        <span className="px-2 py-1 rounded-lg bg-sky-500/10 text-sky-600 text-[10px] font-black uppercase italic flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3" />
          Opsiyonel
        </span>
      );
    }
    return (
      <span className="px-2 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 text-[10px] font-black uppercase italic flex items-center gap-1">
        <ShieldAlert className="w-3 h-3" />
        Zorunlu
      </span>
    );
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={clsx(
        "flex items-center gap-3 p-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl mb-2 transition-all",
        isDragging && "opacity-50 shadow-2xl scale-[1.02] z-50 ring-2 ring-indigo-500",
        doc.isArchived && "opacity-60 bg-slate-50 dark:bg-transparent"
      )}
    >
      <div
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing p-1.5 hover:bg-slate-100 dark:hover:bg-white/10 rounded-lg text-slate-400"
      >
        <GripVertical className="w-5 h-5" />
      </div>

      <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center shrink-0">
        <FileText className="w-4 h-4 text-indigo-500" />
      </div>

      <div className="flex-1 min-w-0 flex items-center gap-3">
        <div className="flex items-center gap-2 shrink-0">
          <h4 className={clsx("text-xs font-bold truncate max-w-[180px] sm:max-w-[250px]", doc.isArchived ? "text-slate-500 line-through" : "text-slate-800 dark:text-white")}>
            {doc.name}
          </h4>
          {doc.isCustom && (
            <span className="px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-600 text-[9px] font-black uppercase italic">
              Özel
            </span>
          )}
          {doc.hasExpiry && (
            <span className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-600 text-[9px] font-black uppercase italic flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Süreli
            </span>
          )}
        </div>
        
        <div className="group relative flex-1 min-w-0 flex items-center cursor-help">
          <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate transition-opacity group-hover:opacity-0">
            {doc.description ? `— ${doc.description}` : ""}
          </p>
          {doc.description && (
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-max max-w-[300px] sm:max-w-[500px] opacity-0 pointer-events-none group-hover:opacity-100 transition-all bg-slate-800 text-white text-xs p-2.5 rounded-lg shadow-xl z-50 whitespace-normal font-medium leading-relaxed">
              {doc.description}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-4">
        {getStatusBadge()}
        <button
          onClick={() => onEdit(doc)}
          className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-white/5 dark:hover:bg-white/10 text-indigo-600 dark:text-indigo-400 transition-all"
          title="Düzenle"
        >
          <Settings2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export default function SettingsPage() {
    const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [documents, setDocuments] = useState<DocSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Tenant logic
  const [tenants, setTenants] = useState<any[]>([]);
  const [showTenantPicker, setShowTenantPicker] = useState(false);
  const isSuperAdmin = (session?.user as any)?.role === "SUPER_ADMIN";
  const activeTenantId = isSuperAdmin ? (searchParams.get("tenantId") || (session?.user as any)?.tenantId) : (session?.user as any)?.tenantId;
  const activeTenantName = tenants.find(t => t.id === activeTenantId)?.name || "";

  useEffect(() => {
    if (isSuperAdmin) {
      fetch("/api/admin/tenants").then(r => r.json()).then(d => setTenants(d.tenants || []));
    }
  }, [isSuperAdmin]);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<DocSetting | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const fetchData = useCallback(async () => {
    setLoading(true);
        try {
      const url = activeTenantId ? `/api/onboarding/settings?tenantId=${activeTenantId}` : "/api/onboarding/settings";
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (data.documents) {
          setDocuments(data.documents);
        } else if (data.globalTemplates) { // Fallback for old API style
           const unified = [
             ...data.globalTemplates.map((t:any) => ({...t, isCustom: false})),
             ...data.customDocuments.map((t:any) => ({...t, isCustom: true}))
           ];
           setDocuments(unified);
        }
      } else {
         if (res.status === 403 || res.status === 401) {
             toast.error("Yetkisiz erişim");
             router.push("/panel/onboarding/tracking");
         }
      }
    } catch {
      toast.error("Veriler yüklenemedi");
    } finally {
      setLoading(false);
    }
  }, [router, activeTenantId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (active.id !== over?.id) {
      setDocuments((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over?.id);
        
        const newArray = arrayMove(items, oldIndex, newIndex);
        // Update order property
        return newArray.map((item, index) => ({ ...item, order: index }));
      });
    }
  };

  const handleSaveAll = async () => {
    setSaving(true);
        try {
      const url = activeTenantId ? `/api/onboarding/settings?tenantId=${activeTenantId}` : "/api/onboarding/settings";
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documents }),
      });
      if (res.ok) {
        toast.success("Tüm ayarlar kaydedildi");
        fetchData();
      } else {
        toast.error("Kaydetme başarısız");
      }
    } catch {
      toast.error("Bir hata oluştu");
    } finally {
      setSaving(false);
    }
  };

  const openNewDocModal = () => {
    setEditingDoc({
      id: `new_${Date.now()}`,
      name: "",
      description: "",
      status: "MANDATORY",
      order: documents.length,
      hasExpiry: false,
      expiryWarningDays: 15,
      isCustom: true,
      isArchived: false
    });
    setIsModalOpen(true);
  };

  const saveModal = () => {
    if (!editingDoc) return;
    if (!editingDoc.name.trim()) {
      toast.error("Lütfen belge adını giriniz");
      return;
    }

    setDocuments((prev) => {
      const exists = prev.find((d) => d.id === editingDoc.id);
      if (exists) {
        return prev.map((d) => (d.id === editingDoc.id ? editingDoc : d));
      } else {
        return [...prev, editingDoc];
      }
    });
    setIsModalOpen(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-20 max-w-5xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/panel/onboarding/tracking"
          className="w-10 h-10 rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 hover:text-indigo-600 hover:border-indigo-300 transition-all"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white uppercase italic tracking-tight">
            Evrak Ayarları
          </h1>
          <p className="text-sm text-slate-500 font-medium">
            Şablonları sıralayın, süre atayın, kurumunuza özel evraklar oluşturun.
          </p>
        </div>
                <div className="ml-auto flex items-center gap-3">
          {isSuperAdmin && (
            <div className="relative">
              <button onClick={() => setShowTenantPicker(!showTenantPicker)} className="px-4 py-2.5 bg-white dark:bg-white/10 hover:bg-slate-50 dark:hover:bg-white/20 text-slate-700 dark:text-white rounded-2xl font-black uppercase text-[10px] italic border border-slate-200 dark:border-white/10 flex items-center gap-2 transition-all">
                <Building2 className="w-4 h-4 text-indigo-500" />
                <span>{activeTenantName || "ŞİRKET SEÇ"}</span>
              </button>
              {showTenantPicker && (
                <div className="absolute top-full mt-2 right-0 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl z-[100] p-3 border border-slate-100 dark:border-white/10 animate-in zoom-in-95 duration-200">
                  <div className="space-y-1 max-h-[300px] overflow-y-auto scrollbar-hide">
                    {tenants.map(t => (
                      <button key={t.id} onClick={() => { router.push(`/panel/onboarding/settings?tenantId=${t.id}`); setShowTenantPicker(false); }}
                        className={["w-full text-left p-3 hover:bg-indigo-50 dark:hover:bg-white/5 rounded-xl text-[10px] font-black uppercase italic transition-all", activeTenantId === t.id ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-400"].join(" ")}>
                        {t.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
                    {isSuperAdmin && (
            <Link
              href="/panel/onboarding/settings/matrix"
              className="px-4 py-2.5 bg-white dark:bg-white/10 text-indigo-600 dark:text-indigo-400 rounded-2xl font-black text-[10px] uppercase italic border border-slate-200 dark:border-white/10 transition-all flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-white/20"
            >
              <LayoutGrid className="w-4 h-4" /> Matris Raporu
            </Link>
          )}
          <button
            className="px-4 py-2.5 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-2xl font-black text-[10px] uppercase italic transition-all flex items-center gap-2 hover:bg-indigo-100"
          >
            <Plus className="w-4 h-4" /> Özel Evrak Ekle
          </button>
          <button
            onClick={handleSaveAll}
            disabled={saving}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-black text-[10px] uppercase italic shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Ayarları Kaydet
          </button>
        </div>
      </div>

      <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-2xl p-4 flex gap-4">
        <ShieldAlert className="w-6 h-6 text-amber-600 shrink-0" />
        <div className="text-sm text-amber-800 dark:text-amber-500 font-medium leading-relaxed">
          <strong>Önemli Bilgi:</strong> Evrakların sırasını sol taraftaki tutamaklardan <GripVertical className="w-4 h-4 inline" /> sürükleyerek değiştirebilirsiniz. Yaptığınız tüm değişikliklerin geçerli olması için yukarıdaki <strong>"Ayarları Kaydet"</strong> butonuna basmayı unutmayın. İstenmeyen evrakları tamamen silmek yerine "İstenmiyor / Arşiv" statüsüne çekmeniz, geçmiş personellerdeki verilerin kaybolmamasını sağlar.
        </div>
      </div>

      <div className="mt-8">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={documents.map((d) => d.id)} strategy={verticalListSortingStrategy}>
            {documents.map((doc) => (
              <SortableItem key={doc.id} doc={doc} onEdit={(d) => { setEditingDoc(d); setIsModalOpen(true); }} />
            ))}
          </SortableContext>
        </DndContext>
        {documents.length === 0 && (
          <div className="text-center py-12 bg-white dark:bg-white/5 rounded-3xl border border-dashed border-slate-300 dark:border-white/10">
             <FileBox className="w-12 h-12 text-slate-300 mx-auto mb-4" />
             <p className="text-slate-500 font-medium">Henüz hiçbir evrak tanımlanmamış.</p>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {isModalOpen && editingDoc && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-lg w-full p-8 animate-in zoom-in-95 fade-in duration-200">
            <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase italic mb-6 flex items-center gap-2">
              <Settings2 className="w-5 h-5 text-indigo-500" />
              Evrak Detayı: {editingDoc.name || "Yeni Özel Evrak"}
            </h3>

            <div className="space-y-5">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase italic mb-2">
                  Evrak Adı {editingDoc.isCustom ? "" : "(Sistem Belgesi - Değiştirilemez)"}
                </label>
                <input
                  type="text"
                  value={editingDoc.name}
                  onChange={(e) => setEditingDoc({ ...editingDoc, name: e.target.value })}
                  disabled={!editingDoc.isCustom}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-sm font-medium text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                  placeholder="Örn: Sağlık Raporu"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase italic mb-2">
                  Zorunluluk Durumu
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "MANDATORY", label: "Zorunlu", color: "bg-emerald-50 text-emerald-600 border-emerald-200" },
                    { id: "OPTIONAL", label: "Opsiyonel", color: "bg-sky-50 text-sky-600 border-sky-200" },
                    { id: "NOT_REQUIRED", label: "Arşiv / İstenmiyor", color: "bg-slate-100 text-slate-500 border-slate-200" },
                  ].map((status) => (
                    <button
                      key={status.id}
                      onClick={() => {
                        setEditingDoc({ ...editingDoc, status: status.id as any, isArchived: status.id === "NOT_REQUIRED" });
                      }}
                      className={clsx(
                        "py-2.5 rounded-xl text-[10px] font-black uppercase italic border transition-all",
                        editingDoc.status === status.id
                          ? status.color + " shadow-sm ring-2 ring-indigo-500 ring-offset-1"
                          : "bg-white dark:bg-white/5 text-slate-400 border-slate-200 dark:border-white/10 hover:bg-slate-50"
                      )}
                    >
                      {status.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase italic mb-2">
                  Kuruma Özel Açıklama (Opsiyonel)
                </label>
                <textarea
                  value={editingDoc.description}
                  onChange={(e) => setEditingDoc({ ...editingDoc, description: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-sm font-medium text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none h-24"
                  placeholder="Personel evrakı yüklerken göreceği ekstra açıklamalar..."
                />
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 space-y-4">
                <label className="flex items-center gap-3 cursor-pointer">
                  <div className="relative">
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={editingDoc.hasExpiry}
                      onChange={(e) => setEditingDoc({ ...editingDoc, hasExpiry: e.target.checked })}
                    />
                    <div className={clsx("w-10 h-6 rounded-full transition-colors", editingDoc.hasExpiry ? "bg-indigo-500" : "bg-slate-300 dark:bg-slate-600")}></div>
                    <div className={clsx("absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform", editingDoc.hasExpiry ? "translate-x-4" : "")}></div>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-800 dark:text-white">Zamansal (Süreli) Evrak</span>
                    <p className="text-[10px] text-slate-500 mt-0.5">Personelden geçerlilik bitiş tarihi istenir.</p>
                  </div>
                </label>

                {editingDoc.hasExpiry && (
                  <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex items-center gap-3">
                    <span className="text-[10px] font-black text-slate-400 uppercase italic">Süre Dolmadan</span>
                    <input
                      type="number"
                      value={editingDoc.expiryWarningDays}
                      onChange={(e) => setEditingDoc({ ...editingDoc, expiryWarningDays: parseInt(e.target.value) || 0 })}
                      className="w-16 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 text-center text-sm font-bold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      min="1"
                    />
                    <span className="text-[10px] font-black text-slate-400 uppercase italic">gün önce kırmızıya (eksiğe) düşür.</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 mt-8">
              <button
                onClick={() => setIsModalOpen(false)}
                className="flex-1 py-3 rounded-2xl border border-slate-200 dark:border-white/10 text-slate-500 font-black text-[10px] uppercase italic hover:bg-slate-50 dark:hover:bg-white/5 transition-all"
              >
                Vazgeç
              </button>
              <button
                onClick={saveModal}
                className="flex-1 py-3 rounded-2xl bg-indigo-600 text-white font-black text-[10px] uppercase italic hover:bg-indigo-500 shadow-lg shadow-indigo-600/20 transition-all flex items-center justify-center gap-2"
              >
                Uygula
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
