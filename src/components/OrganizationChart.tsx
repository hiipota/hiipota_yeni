"use client";

import { useState, useEffect } from "react";
import { Upload, Download, Trash2, Image, FileSpreadsheet, Loader2, Users, FileText, AlertCircle } from "lucide-react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";

interface Props {
  tenantId: string;
}

export default function OrganizationChart({ tenantId }: Props) {
  const { data: session } = useSession();
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const isCompanyAdmin = session?.user?.role === "COMPANY_ADMIN";
  const canUpload = isSuperAdmin || isCompanyAdmin;

  const [file, setFile] = useState<{ fileName: string; fileType: string; fileData: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetch(`/api/employees/org-chart?tenantId=${tenantId}`)
      .then(r => r.json())
      .then(data => { if (data.file) setFile(data.file); setLoading(false); })
      .catch(() => setLoading(false));
  }, [tenantId]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;

    const allowedTypes = [
      "image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml",
      "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.visio", "application/vnd.ms-visio.drawing",
      "application/pdf"
    ];

    if (!allowedTypes.includes(f.type) && !f.name.match(/\.(png|jpg|jpeg|gif|webp|svg|pptx?|xlsx?|vsdx?|pdf)$/i)) {
      toast.error("Desteklenmeyen dosya formatı. Resim, PowerPoint, Excel, Visio veya PDF yükleyiniz.");
      return;
    }

    if (f.size > 10 * 1024 * 1024) {
      toast.error("Dosya boyutu 10MB'ı geçemez");
      return;
    }

    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch("/api/employees/org-chart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tenantId,
            fileName: f.name,
            fileType: f.type,
            fileData: reader.result as string,
          }),
        });
        const data = await res.json();
        if (data.success) {
          setFile({ fileName: f.name, fileType: f.type, fileData: reader.result as string });
          toast.success("Organizasyon şeması yüklendi");
        } else {
          toast.error(data.error || "Yükleme başarısız");
        }
      } catch { toast.error("Yükleme hatası"); }
      finally { setUploading(false); }
    };
    reader.readAsDataURL(f);
    e.target.value = "";
  };

  const handleDelete = async () => {
    if (!confirm("Organizasyon şemasını silmek istediğinize emin misiniz?")) return;
    await fetch(`/api/employees/org-chart?tenantId=${tenantId}`, { method: "DELETE" });
    setFile(null);
    toast.success("Şema silindi");
  };

  const isImage = file?.fileType?.startsWith("image/");

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-slate-300 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Upload Section */}
      {canUpload && (
        <div className="flex items-center justify-between bg-slate-50 rounded-2xl p-4 border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
              <Upload className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <p className="text-xs font-black text-slate-700 uppercase">Şema Yükle</p>
              <p className="text-[10px] text-slate-400">PNG, JPG, PDF, PowerPoint, Excel, Visio</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {file && (
              <button onClick={handleDelete}
                className="flex items-center gap-1.5 px-3 py-2 bg-red-50 text-red-600 rounded-xl text-xs font-bold hover:bg-red-100 transition-colors border border-red-100">
                <Trash2 className="w-3.5 h-3.5" /> Sil
              </button>
            )}
            <label className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-black cursor-pointer hover:bg-indigo-700 transition-colors shadow-sm">
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              {uploading ? "Yükleniyor..." : file ? "Değiştir" : "Dosya Seç"}
              <input type="file" onChange={handleUpload} className="hidden"
                accept=".png,.jpg,.jpeg,.gif,.webp,.svg,.pptx,.ppt,.xlsx,.xls,.vsdx,.vsd,.pdf" />
            </label>
          </div>
        </div>
      )}

      {/* Display */}
      {file ? (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isImage ? <Image className="w-4 h-4 text-indigo-500" /> : <FileText className="w-4 h-4 text-indigo-500" />}
              <p className="text-xs font-bold text-slate-600">{file.fileName}</p>
            </div>
            {!isImage && (
              <a href={file.fileData} download={file.fileName}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg text-[10px] font-black uppercase hover:bg-indigo-100 transition-colors">
                <Download className="w-3 h-3" /> İndir
              </a>
            )}
          </div>
          {isImage ? (
            <div className="p-6 flex justify-center bg-slate-50/20 min-h-[400px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={file.fileData} alt="Organizasyon Şeması" className="max-w-full max-h-[600px] object-contain rounded-xl shadow-lg" />
            </div>
          ) : (
            <div className="p-12 flex flex-col items-center justify-center text-slate-400 gap-4">
              <FileSpreadsheet className="w-16 h-16 text-slate-200" />
              <p className="text-sm font-bold">Bu dosya tarayıcıda önizlenemez</p>
              <p className="text-xs">Dosyayı indirip bilgisayarınızda açabilirsiniz</p>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-dashed border-gray-200 p-12 text-center">
          <Users className="w-12 h-12 text-slate-200 mx-auto mb-4" />
          <p className="text-slate-500 font-medium italic">Organizasyon şeması yüklenmemiş.</p>
          {canUpload && (
            <p className="text-[10px] text-slate-400 mt-2 uppercase font-black">
              Yukarıdaki "Dosya Seç" butonuyla şemanızı yükleyebilirsiniz.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
