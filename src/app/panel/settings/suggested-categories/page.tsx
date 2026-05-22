"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Tag, Building2, Loader2, AlertCircle, PlusCircle } from "lucide-react";

interface CategoryReport {
  tenantId: string;
  tenantName: string;
  categories: string[];
}

export default function SuggestedCategoriesPage() {
  const { data: session } = useSession();
  const [reports, setReports] = useState<CategoryReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (session?.user?.role === "SUPER_ADMIN") {
      fetch("/api/admin/custom-categories")
        .then(r => r.json())
        .then(d => {
          setReports(d.reports ?? []);
          setLoading(false);
        });
    }
  }, [session]);

  if (session?.user?.role !== "SUPER_ADMIN") {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-red-500 gap-4">
        <AlertCircle className="w-12 h-12" />
        <p className="font-black text-xl">Bu sayfayı görüntüleme yetkiniz yok.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
          <Tag className="w-7 h-7 text-indigo-600" />
          Önerilen Yeni Kategoriler
        </h1>
        <p className="text-slate-500 text-sm mt-1">Şirketlerin kendi sistemlerine eklediği özel zimmet kategorileri.</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 text-indigo-500 animate-spin" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {reports.map((report) => (
            <div key={report.tenantId} className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
              <div className="bg-slate-50 px-8 py-4 border-bottom border-slate-100 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-slate-400" />
                <span className="font-black text-slate-700 text-sm uppercase tracking-widest">{report.tenantName}</span>
              </div>
              <div className="p-8">
                <div className="flex flex-wrap gap-2">
                  {report.categories.map((cat, i) => (
                    <div key={i} className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-2xl font-bold text-sm border-2 border-indigo-100">
                      <PlusCircle className="w-3.5 h-3.5" />
                      {cat}
                    </div>
                  ))}
                </div>
                <button className="mt-6 text-[10px] font-black text-slate-400 hover:text-indigo-600 transition-colors uppercase tracking-widest">
                  Genel Sisteme Ekle →
                </button>
              </div>
            </div>
          ))}
          {reports.length === 0 && (
            <div className="col-span-full py-20 text-center bg-white rounded-[3rem] border-2 border-dashed border-slate-100">
              <p className="text-slate-400 font-bold">Henüz önerilen bir kategori bulunmuyor.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
