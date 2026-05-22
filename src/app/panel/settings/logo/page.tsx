"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { Upload, Trash2, Check, Image, Building2 } from "lucide-react";
import TenantSelector from "@/components/TenantSelector";

export default function LogoSettingsPage() {
  const { data: session } = useSession();
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const isCompanyAdmin = session?.user?.role === "COMPANY_ADMIN";
  const isAdmin = isSuperAdmin || isCompanyAdmin;

  const [selectedTenantId, setSelectedTenantId] = useState<string>("");
  const [currentLogo, setCurrentLogo] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  // Şirket admin kendi tenant'ını kullanır
  const tenantId = isSuperAdmin ? selectedTenantId : (session?.user?.tenantId ?? "");

  useEffect(() => {
    if (!tenantId) return;
    fetch("/api/admin/tenants")
      .then((r) => r.json())
      .then((d) => {
        const t = (d.tenants ?? []).find((x: any) => x.id === tenantId);
        setCurrentLogo(t?.logoUrl ?? null);
        setPreview(null);
        setFile(null);
      })
      .catch(() => {});
  }, [tenantId]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) { setError("Dosya 2MB'dan büyük olamaz"); return; }
    setError("");
    setFile(f);
    const url = URL.createObjectURL(f);
    setPreview(url);
  };

  const handleUpload = async () => {
    if (!file || !tenantId) return;
    setUploading(true);
    setError("");
    const fd = new FormData();
    fd.append("file", file);
    fd.append("tenantId", tenantId);
    const res = await fetch("/api/admin/upload-logo", { method: "POST", body: fd });
    const d = await res.json();
    if (res.ok) {
      setCurrentLogo(d.logoUrl + `?t=${Date.now()}`);
      setPreview(null);
      setFile(null);
      setSaved(true);
      window.dispatchEvent(new Event("tenantUpdated"));
      setTimeout(() => setSaved(false), 2000);
    } else {
      setError(d.error ?? "Yükleme başarısız");
    }
    setUploading(false);
  };

  const handleDelete = async () => {
    if (!tenantId) return;
    const res = await fetch("/api/admin/upload-logo", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenantId }),
    });
    if (res.ok) {
      setCurrentLogo(null);
      setPreview(null);
      setFile(null);
      window.dispatchEvent(new Event("tenantUpdated"));
    }
  };

  if (!isAdmin) return <div className="text-slate-500 text-sm">Bu sayfa sadece admin kullanıcılar için görünür.</div>;

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
          <Image className="w-7 h-7 text-purple-600" />
          Şirket Logosu
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          Şirket logosunu yükleyin. Logo header ve raporlarda görünür.
        </p>
      </div>

      {isSuperAdmin && (
        <TenantSelector
          selectedTenantId={selectedTenantId}
          onSelect={(id) => setSelectedTenantId(id || "")}
          className="mb-4"
        />
      )}

      {tenantId ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
          {/* Mevcut Logo */}
          <div>
            <p className="text-sm font-semibold text-slate-600 mb-3">Mevcut Logo</p>
            {currentLogo ? (
              <div className="flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentLogo}
                  alt="Şirket Logosu"
                  className="h-16 max-w-[200px] object-contain bg-gray-50 border border-gray-200 rounded-xl p-2"
                />
                <button
                  onClick={handleDelete}
                  className="flex items-center gap-1.5 text-xs text-red-500 hover:text-red-700 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  Logoyu Kaldır
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-slate-400">
                <div className="w-16 h-16 bg-gray-50 border border-dashed border-gray-300 rounded-xl flex items-center justify-center">
                  <Building2 className="w-7 h-7 opacity-40" />
                </div>
                <p className="text-sm">Logo henüz yüklenmedi</p>
              </div>
            )}
          </div>

          {/* Yeni Logo Yükle */}
          <div>
            <p className="text-sm font-semibold text-slate-600 mb-3">Yeni Logo Yükle</p>
            <div
              className="border-2 border-dashed border-gray-200 rounded-2xl p-6 text-center cursor-pointer hover:border-purple-300 hover:bg-purple-50/30 transition-all"
              onClick={() => fileRef.current?.click()}
            >
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="Önizleme" className="h-20 max-w-[200px] object-contain mx-auto" />
              ) : (
                <>
                  <Upload className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm text-slate-500">PNG, JPG veya SVG yükle</p>
                  <p className="text-xs text-slate-400 mt-1">Maks. 2MB</p>
                </>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/svg+xml,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            {file && (
              <p className="text-xs text-slate-500 mt-2">Seçilen: <strong>{file.name}</strong> ({(file.size / 1024).toFixed(0)} KB)</p>
            )}
          </div>

          {error && <p className="text-red-600 text-sm">{error}</p>}

          {file && (
            <button
              onClick={handleUpload}
              disabled={uploading}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm transition-all shadow-md ${
                saved ? "bg-green-600 text-white" : "bg-purple-600 hover:bg-purple-700 text-white"
              } disabled:opacity-50`}
            >
              {saved ? <Check className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
              {saved ? "Yüklendi!" : uploading ? "Yükleniyor..." : "Logoyu Yükle"}
            </button>
          )}
        </div>
      ) : (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center text-amber-700 text-sm">
          {isSuperAdmin ? "Lütfen hangi şirkete logo yükleneceğini seçin." : "Şirket bilgisi bulunamadı."}
        </div>
      )}
    </div>
  );
}
