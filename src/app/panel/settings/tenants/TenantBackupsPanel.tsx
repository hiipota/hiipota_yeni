"use client";

import { useCallback, useEffect, useState } from "react";
import { History, Loader2, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import { clsx } from "clsx";
import { toast } from "sonner";

type Backup = {
  id: string;
  tenantName: string;
  tenantSlug: string;
  size: number;
  deletedAt: string;
  expiresAt: string;
  remainingDays: number;
  isExpired: boolean;
  isPurged: boolean;
};

function formatSize(bytes: number) {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export default function TenantBackupsPanel() {
  const [backups, setBackups] = useState<Backup[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);

  const fetchBackups = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/tenants/backup");
      if (res.ok) {
        const data = await res.json();
        setBackups(data.backups || []);
      }
    } catch {
      toast.error("Yedekler yüklenemedi");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBackups();
  }, [fetchBackups]);

  const restore = async (backupId: string) => {
    if (!confirm("Bu yedeği geri yüklemek istediğinize emin misiniz?")) return;
    setActionId(backupId);
    try {
      const res = await fetch("/api/admin/tenants/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ backupId }),
      });
      if (res.ok) {
        toast.success("Geri yükleme başlatıldı");
        fetchBackups();
      } else {
        const d = await res.json();
        toast.error(d.error || "Geri yükleme başarısız");
      }
    } finally {
      setActionId(null);
    }
  };

  const purge = async (backupId: string) => {
    if (!confirm("Yedek kalıcı olarak silinecek. Devam?")) return;
    setActionId(backupId);
    try {
      const res = await fetch(`/api/admin/tenants/backup?backupId=${backupId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success("Yedek silindi");
        fetchBackups();
      } else {
        toast.error("Silme başarısız");
      }
    } finally {
      setActionId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          Silinen şirket yedekleri ve yasal imha süreçleri
        </p>
        <button
          type="button"
          onClick={fetchBackups}
          className="flex items-center gap-2 px-3 py-2 text-xs font-bold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200"
        >
          <RefreshCw className={clsx("w-3.5 h-3.5", loading && "animate-spin")} />
          Yenile
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
        </div>
      ) : backups.length === 0 ? (
        <div className="text-center py-16 bg-slate-50 rounded-3xl border border-dashed border-slate-200">
          <History className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-bold text-slate-500">Aktif yedek kaydı yok</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-100">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[10px] font-black uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3">Şirket</th>
                <th className="px-4 py-3">Boyut</th>
                <th className="px-4 py-3">Kalan Gün</th>
                <th className="px-4 py-3 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {backups.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/50">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-800">{b.tenantName}</p>
                    <p className="text-xs text-slate-400">@{b.tenantSlug}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatSize(b.size)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={clsx(
                        "text-xs font-black px-2 py-1 rounded-lg",
                        b.isExpired
                          ? "bg-rose-100 text-rose-600"
                          : b.remainingDays < 7
                            ? "bg-amber-100 text-amber-700"
                            : "bg-emerald-100 text-emerald-700"
                      )}
                    >
                      {b.isExpired ? "Süresi doldu" : `${b.remainingDays} gün`}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={actionId === b.id || b.isPurged}
                        onClick={() => restore(b.id)}
                        className="p-2 rounded-lg text-indigo-600 hover:bg-indigo-50 disabled:opacity-40"
                        title="Geri yükle"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={actionId === b.id}
                        onClick={() => purge(b.id)}
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                        title="Kalıcı sil"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
