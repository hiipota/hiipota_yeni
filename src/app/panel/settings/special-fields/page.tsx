"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { 
  ClipboardList, RefreshCw, Building2, Calendar, 
  CheckCircle2, PlusCircle, AlertCircle
} from "lucide-react";
import { clsx } from "clsx";
import { toast } from "sonner";

interface CustomField {
  id: string;
  name: string;
  type: string;
  tenantId: string;
  tenantName: string;
  createdAt: string;
}

export default function SpecialFieldsReportPage() {
  const { data: session } = useSession();
  const [fields, setFields] = useState<CustomField[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFields = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/employees/special-fields");
      const data = await res.json();
      setFields(data.fields ?? []);
    } catch (error) {
      toast.error("Rapor yüklenirken hata oluştu.");
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchFields();
  }, []);

  const promoteToGlobal = async (field: CustomField) => {
    if (!confirm(`"${field.name}" alanını tüm sisteme eklemek istediğinizden emin misiniz?`)) return;
    
    try {
      const res = await fetch("/api/admin/employees/promote-field", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ field }),
      });
      if (res.ok) {
        toast.success("Alan tüm sisteme eklendi.");
        fetchFields();
      } else {
        toast.error("İşlem başarısız oldu.");
      }
    } catch (error) {
      toast.error("Bir hata oluştu.");
    }
  };

  if (session?.user?.role !== "SUPER_ADMIN") {
    return <div className="p-10 text-center text-red-500">Bu sayfayı görüntüleme yetkiniz yok.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <ClipboardList className="w-7 h-7 text-indigo-600" />
            Şirketlerin Özel Alanları Raporu
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Şirketlerin kendileri için tanımladığı özel alanları inceleyin ve sisteme dahil edin.
          </p>
        </div>
        <button onClick={fetchFields} className="p-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors text-slate-500">
          <RefreshCw className={clsx("w-4 h-4", loading && "animate-spin")} />
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-gray-100">
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Şirket Adı</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Alan Adı</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Alan Tipi</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Eklenme Tarihi</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Durumu</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading ? (
               Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td colSpan={6} className="px-6 py-4"><div className="h-4 bg-gray-100 rounded w-full"></div></td>
                </tr>
              ))
            ) : fields.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  Henüz özel alan tanımlayan şirket bulunmuyor.
                </td>
              </tr>
            ) : fields.map((field) => (
              <tr key={field.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-slate-400" />
                    <span className="text-sm font-bold text-slate-800">{field.tenantName}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm font-medium text-slate-700">{field.name}</td>
                <td className="px-6 py-4">
                  <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-bold uppercase">
                    {field.type}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(field.createdAt).toLocaleDateString("tr-TR")}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-[10px] font-bold">
                    Şirkete Özel
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <button
                    onClick={() => promoteToGlobal(field)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white rounded-lg text-xs font-bold transition-all"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    Tüm Sisteme Ekle
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
