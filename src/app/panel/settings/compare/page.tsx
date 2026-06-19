"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, GitCompare, Loader2 } from "lucide-react";
import ModuleBanner from "@/components/ModuleBanner";

type TenantOption = { id: string; name: string };

type CompareResult = {
  tenantA: { id: string; name: string };
  tenantB: { id: string; name: string };
  loader: { label: string; a: string; b: string; differs: boolean }[];
  summary: Record<
    string,
    { label: string; a: string; b: string; differs: boolean }
  >;
  differenceCount: number;
};

export default function SettingsComparePage() {
  const [tenants, setTenants] = useState<TenantOption[]>([]);
  const [tenantA, setTenantA] = useState("");
  const [tenantB, setTenantB] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CompareResult | null>(null);

  useEffect(() => {
    fetch("/api/admin/tenants")
      .then((r) => (r.ok ? r.json() : { tenants: [] }))
      .then((data) => {
        const list = data.tenants || [];
        setTenants(list.map((t: TenantOption) => ({ id: t.id, name: t.name })));
      })
      .catch(() => setTenants([]));
  }, []);

  const runCompare = () => {
    if (!tenantA || !tenantB || tenantA === tenantB) return;
    setLoading(true);
    fetch(
      `/api/admin/settings-compare?tenantA=${encodeURIComponent(tenantA)}&tenantB=${encodeURIComponent(tenantB)}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setResult(d))
      .catch(() => setResult(null))
      .finally(() => setLoading(false));
  };

  return (
    <div className="space-y-6">
      <ModuleBanner
        title="AYAR KARŞILAŞTIRMA"
        subtitle="İki şirketin yükleyici ve temel ayarlarını yan yana görün"
        icon={<GitCompare className="w-6 h-6 text-indigo-500" />}
      />

      <Link
        href="/panel/settings"
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-indigo-600"
      >
        <ArrowLeft className="w-4 h-4" /> Ayarlara dön
      </Link>

      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block space-y-1">
            <span className="text-[10px] font-black uppercase text-slate-400">Şirket A</span>
            <select
              value={tenantA}
              onChange={(e) => setTenantA(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">Seçin…</option>
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-[10px] font-black uppercase text-slate-400">Şirket B</span>
            <select
              value={tenantB}
              onChange={(e) => setTenantB(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">Seçin…</option>
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button
          type="button"
          onClick={runCompare}
          disabled={!tenantA || !tenantB || tenantA === tenantB || loading}
          className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-wider disabled:opacity-50 flex items-center gap-2"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          Karşılaştır
        </button>
      </div>

      {result && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <p className="text-sm font-bold text-slate-800">
              {result.differenceCount} farklı alan
            </p>
            <div className="flex gap-4 text-xs font-bold">
              <span className="text-indigo-600">{result.tenantA.name}</span>
              <span className="text-slate-300">vs</span>
              <span className="text-violet-600">{result.tenantB.name}</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-black uppercase text-slate-400">
                  <th className="text-left px-4 py-2">Ayar</th>
                  <th className="text-left px-4 py-2">{result.tenantA.name}</th>
                  <th className="text-left px-4 py-2">{result.tenantB.name}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {result.loader.map((row) => (
                  <tr
                    key={row.label}
                    className={row.differs ? "bg-amber-50/50" : undefined}
                  >
                    <td className="px-4 py-2 font-medium text-slate-700">{row.label}</td>
                    <td className="px-4 py-2 text-slate-600">{row.a}</td>
                    <td className="px-4 py-2 text-slate-600">{row.b}</td>
                  </tr>
                ))}
                {Object.values(result.summary).map((row) => (
                  <tr
                    key={row.label}
                    className={row.differs ? "bg-amber-50/50" : undefined}
                  >
                    <td className="px-4 py-2 font-medium text-slate-700">{row.label}</td>
                    <td className="px-4 py-2 text-slate-600">{row.a}</td>
                    <td className="px-4 py-2 text-slate-600">{row.b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
