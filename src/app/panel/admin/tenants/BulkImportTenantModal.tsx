"use client";

import { useState, useRef } from "react";
import { 
  X, Upload, FileText, CheckCircle2, AlertCircle, 
  Loader2, ChevronRight, ChevronLeft, Download
} from "lucide-react";
import { clsx } from "clsx";
import * as XLSX from "xlsx";
import { toast } from "react-hot-toast";

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

export default function BulkImportTenantModal({ onClose, onSuccess }: Props) {
  const [step, setStep] = useState(1);
  const [file, setFile] = useState<File | null>(null);
  const [excelData, setExcelData] = useState<any[]>([]);
  const [importing, setImporting] = useState(false);
  const [sendWelcomeEmail, setSendWelcomeEmail] = useState(true);
  const [results, setResults] = useState<any>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = new Uint8Array(ev.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet);
        
        if (json.length === 0) {
          toast.error("Excel dosyası boş veya okunamadı.");
          return;
        }

        // Sütun kontrolü yapalım
        const firstRow = json[0] as Record<string, any>;
        const requiredFields = [
          "Şirket Adı (Zorunlu)", 
          "Admin Adı (Zorunlu)", 
          "Admin Soyadı (Zorunlu)", 
          "Admin E-posta (Zorunlu)", 
          "Geçici Şifre (Zorunlu)"
        ];
        
        const missing = requiredFields.filter(f => !(f in firstRow));
        if (missing.length > 0) {
          toast.error(`Eksik sütunlar var: ${missing.join(", ")}`);
          return;
        }

        setExcelData(json);
        setStep(2);
      } catch (err) {
        toast.error("Dosya okunurken bir hata oluştu.");
      }
    };
    reader.readAsArrayBuffer(selected);
  };

  const startImport = async () => {
    setImporting(true);
    try {
      const res = await fetch("/api/admin/tenants/bulk-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenants: excelData, sendWelcomeEmail }),
      });
      const data = await res.json();
      if (res.ok) {
        setResults(data.results);
        setStep(3);
      } else {
        toast.error(data.error || "Aktarım sırasında bir hata oluştu.");
      }
    } catch (err) {
      toast.error("Sunucuyla iletişim kurulurken bir hata oluştu.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight italic uppercase">Toplu Şirket Tanıtımı</h2>
              <p className="text-[10px] text-slate-400 font-bold uppercase">Excel (.xlsx) dosyası üzerinden şirket ve yönetici kaydı</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          {step === 1 && (
            <div className="space-y-6 text-center py-8">
              <div 
                onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-slate-200 rounded-[2rem] p-12 hover:border-indigo-400 hover:bg-indigo-50/30 transition-all cursor-pointer group"
              >
                <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                  <FileText className="w-8 h-8 text-indigo-600" />
                </div>
                <h3 className="text-sm font-black text-slate-900 uppercase italic">Excel Dosyasını Seçin</h3>
                <p className="text-[10px] text-slate-400 font-bold mt-2 uppercase">Dosyayı buraya sürükleyin veya tıklayın (.xlsx)</p>
                <input ref={fileRef} type="file" accept=".xlsx" className="hidden" onChange={handleFileChange} />
              </div>
              
              <a 
                href="/api/admin/tenants/export-template"
                className="inline-flex items-center gap-2 px-6 py-3 border border-slate-200 rounded-2xl text-xs font-black text-slate-600 hover:bg-slate-50 transition-all uppercase italic"
              >
                <Download className="w-4 h-4" /> Örnek Şablon İndir (XLSX)
              </a>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-4 flex gap-3">
                <AlertCircle className="w-5 h-5 text-indigo-600 shrink-0" />
                <div>
                  <h4 className="text-xs font-black text-indigo-900 uppercase italic">Veri Doğrulama Başarılı</h4>
                  <p className="text-[10px] text-indigo-700 font-bold mt-0.5 uppercase">Yüklenen dosyada {excelData.length} şirket kaydı bulundu.</p>
                </div>
              </div>

              {/* Bilgilendirme Ayarı */}
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-black text-slate-900 uppercase italic">Hoş Geldiniz E-postası Gönderilsin</h4>
                  <p className="text-[9px] text-slate-400 font-bold uppercase mt-0.5">Şirket yöneticilerine geçici şifreleri mail ile iletilecektir.</p>
                </div>
                <button 
                  onClick={() => setSendWelcomeEmail(!sendWelcomeEmail)}
                  className={clsx("w-10 h-6 rounded-full relative transition-all", sendWelcomeEmail ? "bg-indigo-600" : "bg-slate-200")}
                >
                  <div className={clsx("absolute top-1 w-4 h-4 bg-white rounded-full transition-all", sendWelcomeEmail ? "right-1" : "left-1")} />
                </button>
              </div>

              {/* Önizleme Listesi */}
              <div className="space-y-3">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Yüklenecek Şirketler</h4>
                <div className="max-h-60 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                  {excelData.map((row: any, i) => (
                    <div key={i} className="p-3 bg-white border border-slate-100 rounded-xl flex justify-between items-center">
                      <div>
                        <p className="text-xs font-black text-slate-900 uppercase italic">{row["Şirket Adı (Zorunlu)"]}</p>
                        <p className="text-[9px] text-slate-400 font-bold mt-0.5">Admin: {row["Admin Adı (Zorunlu)"]} {row["Admin Soyadı (Zorunlu)"]} ({row["Admin E-posta (Zorunlu)"]})</p>
                      </div>
                      <span className="text-[9px] font-black text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-lg uppercase italic">HAZIR</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 3 && results && (
            <div className="space-y-6 text-center py-4">
              <div className={clsx(
                "w-20 h-20 rounded-[2rem] flex items-center justify-center mx-auto mb-6",
                results.failed === 0 ? "bg-emerald-100 text-emerald-600" : "bg-amber-100 text-amber-600"
              )}>
                {results.failed === 0 ? <CheckCircle2 className="w-10 h-10" /> : <AlertCircle className="w-10 h-10" />}
              </div>
              
              <div>
                <h3 className="text-xl font-black text-slate-900 uppercase italic">İşlem Tamamlandı</h3>
                <div className="flex justify-center gap-4 mt-4">
                  <div className="bg-emerald-50 px-6 py-3 rounded-2xl border border-emerald-100">
                    <p className="text-2xl font-black text-emerald-600 leading-none">{results.success}</p>
                    <p className="text-[9px] font-black text-emerald-700 uppercase mt-1">Başarılı Şirket</p>
                  </div>
                  <div className="bg-rose-50 px-6 py-3 rounded-2xl border border-rose-100">
                    <p className="text-2xl font-black text-rose-600 leading-none">{results.failed}</p>
                    <p className="text-[9px] font-black text-rose-700 uppercase mt-1">Hatalı Şirket</p>
                  </div>
                </div>
              </div>

              {results.errors.length > 0 && (
                <div className="mt-8 text-left">
                   <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 italic">Hata Detayları</h4>
                   <div className="max-h-40 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                      {results.errors.map((err: any, i: number) => (
                        <div key={i} className="p-3 bg-rose-50 rounded-xl border border-rose-100 flex items-start gap-3">
                           <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                           <div>
                              <p className="text-[10px] font-black text-rose-900">{err.company}</p>
                              <p className="text-[9px] font-bold text-rose-700 uppercase">{err.error}</p>
                           </div>
                        </div>
                      ))}
                   </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-8 py-6 border-t border-gray-100 bg-slate-50/50 flex gap-4 shrink-0">
          {step === 1 && (
            <button onClick={onClose} className="w-full py-3 bg-white border border-slate-200 rounded-2xl text-xs font-black text-slate-600 uppercase italic hover:bg-white transition-all">Vazgeç</button>
          )}
          
          {step === 2 && (
            <>
              <button onClick={() => setStep(1)} className="flex-1 py-3 bg-white border border-slate-200 rounded-2xl text-xs font-black text-slate-600 uppercase italic flex items-center justify-center gap-2">
                <ChevronLeft className="w-4 h-4" /> Geri
              </button>
              <button 
                onClick={startImport} 
                disabled={importing}
                className="flex-[2] py-3 bg-indigo-600 text-white rounded-2xl text-xs font-black uppercase italic flex items-center justify-center gap-2 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 disabled:opacity-50"
              >
                {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ChevronRight className="w-4 h-4" />}
                Aktarımı Başlat
              </button>
            </>
          )}

          {step === 3 && (
            <button 
              onClick={() => { onSuccess(); onClose(); }} 
              className="w-full py-4 bg-slate-900 text-white rounded-2xl text-sm font-black uppercase italic hover:bg-black transition-all"
            >
              Kapat ve Yenile
            </button>
          )}
        </div>
      </div>
    </div>
  );
}