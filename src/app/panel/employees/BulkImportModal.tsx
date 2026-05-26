"use client";

import { useState, useRef } from "react";
import { 
  X, Upload, FileText, CheckCircle2, AlertCircle, 
  Loader2, ChevronRight, ChevronLeft, Download,
  Archive, AlertTriangle, UserCheck, RefreshCcw
} from "lucide-react";
import { clsx } from "clsx";
import * as XLSX from "xlsx";
import { toast } from "react-hot-toast";

interface Props {
  onClose: () => void;
  onSuccess: () => void;
  tenantId: string;
}

const MAPPABLE_FIELDS = [
  { key: "firstName", label: "Ad", required: true },
  { key: "lastName", label: "Soyad", required: true },
  { key: "email", label: "E-Posta", required: true },
  { key: "phone", label: "Cep Telefonu", required: false },
  { key: "department", label: "Departman", required: false },
  { key: "title", label: "Pozisyon / Unvan", required: false },
  { key: "nationalId", label: "TC Kimlik No", required: false },
  { key: "gender", label: "Cinsiyet", required: false },
  { key: "birthDate", label: "Doğum Tarihi", required: false },
  { key: "address", label: "Ev Adresi", required: false },
  { key: "bloodType", label: "Kan Grubu", required: false },
  { key: "emergencyName", label: "Acil Durum Kişisi", required: false },
  { key: "emergencyPhone", label: "Acil Durum Telefonu", required: false },
  { key: "educationLevel", label: "Eğitim Durumu", required: false },
  { key: "hireDate", label: "İşe Giriş Tarihi", required: false },
  { key: "seniorityDate", label: "Kıdeme Esas Giriş Tarihi", required: false },
  { key: "contractType", label: "Sözleşme Tipi", required: false },
  { key: "salary", label: "Ücret", required: false },
  { key: "iban", label: "IBAN / Banka Bilgisi", required: false },
  { key: "extensionPhone", label: "Dahili Telefon", required: false },
];

export default function BulkImportModal({ onClose, onSuccess, tenantId }: Props) {
  const [activeTab, setActiveTab] = useState<"data" | "photos">("data");
  
  // Excel states
  const [step, setStep] = useState(1); // 1: Upload, 2: Preview/Validate, 3: Conflict, 4: Result
  const [file, setFile] = useState<File | null>(null);
  const [excelData, setExcelData] = useState<any[]>([]);
  const [validationErrors, setValidationErrors] = useState<any[]>([]);
  const [conflicts, setConflicts] = useState<any[]>([]);
  const [importing, setImporting] = useState(false);
  const [results, setResults] = useState<any>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // ZIP states
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [uploadingZip, setUploadingZip] = useState(false);
  const [zipResults, setZipResults] = useState<any>(null);
  const zipFileRef = useRef<HTMLInputElement>(null);

  // Excel parsing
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
        const json = XLSX.utils.sheet_to_json(worksheet) as any[];
        
        if (json.length === 0) {
          toast.error("Excel dosyası boş veya okunamadı.");
          return;
        }

        // Auto-mapping and validation
        const parsedRows: any[] = [];
        const errors: any[] = [];

        json.forEach((row, index) => {
          const emp: any = {};
          
          Object.keys(row).forEach(header => {
            const cleanHeader = header.replace(/\s*\((Zorunlu|Opsiyonel|Özel Alan)\)\s*$/, "").trim().toLowerCase();
            const field = MAPPABLE_FIELDS.find(f => 
              f.label.toLowerCase() === cleanHeader || 
              f.key.toLowerCase() === cleanHeader
            );
            if (field) {
              emp[field.key] = row[header];
            }
          });

          // Validation
          if (!emp.firstName || !emp.lastName || !emp.email) {
            errors.push({
              row: index + 2,
              name: `${emp.firstName || ""} ${emp.lastName || ""}`.trim() || "Bilinmeyen",
              email: emp.email || "Eksik",
              missing: [
                !emp.firstName && "Ad",
                !emp.lastName && "Soyad",
                !emp.email && "E-posta"
              ].filter(Boolean).join(", ")
            });
          } else {
            parsedRows.push(emp);
          }
        });

        setExcelData(parsedRows);
        setValidationErrors(errors);
        setStep(2);
      } catch (err) {
        toast.error("Dosya okunurken bir hata oluştu.");
      }
    };
    reader.readAsArrayBuffer(selected);
  };

  const startImport = async (confirmOverwrites = false) => {
    setImporting(true);
    try {
      const res = await fetch("/api/employees/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          employees: excelData, 
          tenantId,
          confirmConflicts: confirmOverwrites
        }),
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.details || data.error || "Aktarım hatası");
      }

      if (data.results.conflicts && data.results.conflicts.length > 0 && !confirmOverwrites) {
        setConflicts(data.results.conflicts);
        setResults(data.results);
        setStep(3); // Go to conflict resolution screen
      } else {
        setResults(data.results);
        setStep(4); // Success screen
      }
    } catch (err: any) {
      toast.error(err.message || "İçe aktarım sırasında bir hata oluştu.");
    }
    setImporting(false);
  };

  // ZIP photo upload
  const handleZipChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setZipFile(selected);
  };

  const startZipUpload = async () => {
    if (!zipFile) return;
    setUploadingZip(true);
    
    const formData = new FormData();
    formData.append("file", zipFile);
    formData.append("tenantId", tenantId);

    try {
      const res = await fetch("/api/employees/upload-zip", {
        method: "POST",
        body: formData
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "ZIP yükleme hatası");
      }
      setZipResults(data);
      toast.success("Fotoğraflar başarıyla yüklendi!");
    } catch (err: any) {
      toast.error(err.message || "ZIP yüklenirken hata oluştu.");
    }
    setUploadingZip(false);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-3xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight italic uppercase">TOPLU AKTARIM PANELİ</h2>
              <p className="text-[10px] text-slate-400 font-bold uppercase">Personel bilgilerini ve fotoğraflarını toplu yükleyin</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection */}
        {step === 1 && !zipResults && (
          <div className="px-8 py-2 bg-slate-50 border-b border-slate-100 flex gap-4 shrink-0">
            <button 
              onClick={() => setActiveTab("data")}
              className={clsx(
                "px-4 py-2 text-xs font-black uppercase italic rounded-xl transition-all",
                activeTab === "data" ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-950"
              )}
            >
              <FileText className="w-3.5 h-3.5 inline mr-1.5" /> Personel Excel Yükle
            </button>
            <button 
              onClick={() => setActiveTab("photos")}
              className={clsx(
                "px-4 py-2 text-xs font-black uppercase italic rounded-xl transition-all",
                activeTab === "photos" ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-950"
              )}
            >
              <Archive className="w-3.5 h-3.5 inline mr-1.5" /> Fotoğraf ZIP Yükle
            </button>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          
          {/* TAB 1: DATA EXCEL FLOW */}
          {activeTab === "data" && (
            <>
              {step === 1 && (
                <div className="space-y-6 text-center py-6">
                  <div 
                    onClick={() => fileRef.current?.click()}
                    className="border-2 border-dashed border-slate-200 rounded-[2rem] p-12 hover:border-slate-400 hover:bg-slate-50/30 transition-all cursor-pointer group"
                  >
                    <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                      <FileText className="w-8 h-8 text-slate-700" />
                    </div>
                    <h3 className="text-sm font-black text-slate-900 uppercase italic">Excel Dosyasını Seçin</h3>
                    <p className="text-[10px] text-slate-400 font-bold mt-2 uppercase">Dosyayı buraya sürükleyin veya tıklayın (.xlsx)</p>
                    <input ref={fileRef} type="file" accept=".xlsx" className="hidden" onChange={handleFileChange} />
                  </div>
                  
                  <a 
                    href="/api/employees/export-template"
                    className="inline-flex items-center gap-2 px-6 py-3 border border-slate-200 rounded-2xl text-xs font-black text-slate-600 hover:bg-slate-50 transition-all uppercase italic"
                  >
                    <Download className="w-4 h-4" /> Örnek Şablon İndir (Excel)
                  </a>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  {validationErrors.length > 0 && (
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-3">
                      <div className="flex gap-2">
                        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                        <div>
                          <h4 className="text-xs font-black text-amber-900 uppercase italic">Hatalı Satırlar Mevcut</h4>
                          <p className="text-[10px] text-amber-700 font-bold mt-0.5 uppercase">
                            Aşağıdaki {validationErrors.length} satırda zorunlu alanlar (Ad, Soyad, E-posta) eksiktir. Bu satırlar içe aktarılmayacaktır.
                          </p>
                        </div>
                      </div>
                      
                      <div className="max-h-36 overflow-y-auto bg-white rounded-xl border border-amber-100 p-3 space-y-1.5 custom-scrollbar">
                        {validationErrors.map((err, i) => (
                          <div key={i} className="text-[10px] font-bold text-amber-800 flex justify-between">
                            <span>Satır {err.row}: {err.name} ({err.email})</span>
                            <span className="font-black text-red-500 uppercase">Eksik: {err.missing}</span>
                          </div>
                        ))}
                      </div>
                      
                      <p className="text-[9px] font-bold text-amber-600 uppercase italic">
                        * Devam ederseniz hatalı satırlar atlanacak, geçerli olan {excelData.length} personel yüklenecektir.
                      </p>
                    </div>
                  )}

                  <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 flex gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div>
                      <h4 className="text-xs font-black text-emerald-900 uppercase italic">Veri Doğrulama Başarılı</h4>
                      <p className="text-[10px] text-emerald-700 font-bold mt-0.5 uppercase">Yüklenecek {excelData.length} geçerli personel kaydı bulundu.</p>
                    </div>
                  </div>

                  {/* Önizleme Listesi */}
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Yüklenecek Personel Önizleme</h4>
                    <div className="max-h-60 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                      {excelData.map((row: any, i) => (
                        <div key={i} className="p-3 bg-white border border-slate-100 rounded-xl flex justify-between items-center text-xs">
                          <div>
                            <p className="font-black text-slate-900 uppercase italic">{row.firstName} {row.lastName}</p>
                            <p className="text-[9px] text-slate-400 font-bold mt-0.5">{row.email} | Departman: {row.department || "Girilmedi"}</p>
                          </div>
                          <span className="text-[9px] font-black text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-lg uppercase italic">HAZIR</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && conflicts.length > 0 && (
                <div className="space-y-6">
                  <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 flex gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                    <div>
                      <h4 className="text-xs font-black text-amber-900 uppercase italic">Mükerrer Personel Kayıtları Bulundu</h4>
                      <p className="text-[10px] text-amber-700 font-bold mt-0.5 uppercase">
                        Aşağıdaki {conflicts.length} personel sistemde zaten mevcut görünüyor.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="max-h-60 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                      {conflicts.map((conf: any, i) => (
                        <div key={i} className="p-3 bg-white border border-slate-100 rounded-xl flex justify-between items-center text-xs">
                          <div>
                            <p className="font-black text-slate-900 uppercase italic">{conf.rowData.firstName} {conf.rowData.lastName}</p>
                            <p className="text-[9px] text-slate-400 font-bold mt-0.5">{conf.rowData.email} | TC: {conf.rowData.nationalId || "Belirtilmemiş"}</p>
                            <p className="text-[9px] font-black text-amber-600 uppercase mt-1">Neden: {conf.conflictReason}</p>
                          </div>
                          <span className="text-[9px] font-black text-amber-600 bg-amber-50 border border-amber-100 px-2 py-0.5 rounded-lg uppercase italic">ÇAKIŞMA</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                    <p className="text-xs font-black text-slate-700 uppercase italic">Mükerrer Kayıtlara Ne Yapılsın?</p>
                    <p className="text-[9px] text-slate-400 font-bold uppercase">
                      "Üzerine Yaz" seçeneğiyle mevcut kayıtları Excel'den gelen yeni bilgilerle güncelleyebilirsiniz. "Atla" seçeneğiyle mevcut kayıtları koruyup sadece yeni personelleri ekleyebilirsiniz.
                    </p>
                  </div>
                </div>
              )}

              {step === 4 && results && (
                <div className="space-y-6 text-center py-4">
                  <div className={clsx(
                    "w-20 h-20 rounded-[2rem] flex items-center justify-center mx-auto mb-6",
                    results.failed === 0 ? "bg-emerald-100 text-emerald-600" : "bg-amber-100 text-amber-600"
                  )}>
                    {results.failed === 0 ? <CheckCircle2 className="w-10 h-10" /> : <AlertTriangle className="w-10 h-10" />}
                  </div>
                  
                  <div>
                    <h3 className="text-xl font-black text-slate-900 uppercase italic">İşlem Tamamlandı</h3>
                    <div className="flex justify-center gap-4 mt-4">
                      <div className="bg-emerald-50 px-6 py-3 rounded-2xl border border-emerald-100">
                        <p className="text-2xl font-black text-emerald-600 leading-none">{results.success}</p>
                        <p className="text-[9px] font-black text-emerald-700 uppercase mt-1">Yeni Eklenen</p>
                      </div>
                      <div className="bg-indigo-50 px-6 py-3 rounded-2xl border border-indigo-100">
                        <p className="text-2xl font-black text-indigo-600 leading-none">{results.updated || 0}</p>
                        <p className="text-[9px] font-black text-indigo-700 uppercase mt-1">Güncellenen</p>
                      </div>
                      <div className="bg-rose-50 px-6 py-3 rounded-2xl border border-rose-100">
                        <p className="text-2xl font-black text-rose-600 leading-none">{results.failed}</p>
                        <p className="text-[9px] font-black text-rose-700 uppercase mt-1">Başarısız / Atlanan</p>
                      </div>
                    </div>
                  </div>

                  {results.errors && results.errors.length > 0 && (
                    <div className="mt-8 text-left">
                       <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 italic">Hata Detayları</h4>
                       <div className="max-h-40 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                          {results.errors.map((err: any, i: number) => (
                            <div key={i} className="p-3 bg-rose-50 rounded-xl border border-rose-100 flex items-start gap-3">
                               <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                               <div>
                                  <p className="text-[10px] font-black text-rose-900">{err.email}</p>
                                  <p className="text-[9px] font-bold text-rose-700 uppercase">{err.error}</p>
                               </div>
                            </div>
                          ))}
                       </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* TAB 2: PHOTO ZIP FLOW */}
          {activeTab === "photos" && (
            <>
              {!zipResults ? (
                <div className="space-y-6">
                  <div 
                    onClick={() => zipFileRef.current?.click()}
                    className="border-2 border-dashed border-slate-200 rounded-[2rem] p-12 hover:border-slate-400 hover:bg-slate-50/30 transition-all cursor-pointer group text-center"
                  >
                    <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                      <Archive className="w-8 h-8 text-slate-700" />
                    </div>
                    <h3 className="text-sm font-black text-slate-900 uppercase italic">Fotoğraf ZIP Arşivini Seçin</h3>
                    <p className="text-[10px] text-slate-400 font-bold mt-2 uppercase">Dosyayı buraya sürükleyin veya tıklayın (.zip)</p>
                    <input ref={zipFileRef} type="file" accept=".zip" className="hidden" onChange={handleZipChange} />
                  </div>

                  {zipFile && (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <FileText className="w-6 h-6 text-slate-500" />
                        <div>
                          <p className="text-xs font-black text-slate-900">{zipFile.name}</p>
                          <p className="text-[9px] text-slate-400 font-bold">Size: {(zipFile.size / 1024 / 1024).toFixed(2)} MB</p>
                        </div>
                      </div>
                      <button onClick={() => setZipFile(null)} className="text-rose-500 hover:text-rose-700 font-black text-xs uppercase italic">Temizle</button>
                    </div>
                  )}

                  <div className="p-5 bg-blue-50 border border-blue-100 rounded-2xl space-y-2">
                    <p className="text-xs font-black text-blue-900 uppercase italic">Fotoğraf İsimlendirme Kuralları</p>
                    <ul className="list-disc pl-5 text-[10px] text-blue-800 font-bold space-y-1">
                      <li>ZIP içindeki resimlerin ismi personelin 11 haneli TC Kimlik Numarası olmalıdır. Örn: <code className="bg-white/80 px-1 py-0.5 rounded">12345678901.jpg</code></li>
                      <li>TC Kimlik numarası yoksa resimlerin ismi personelin sisteme kayıtlı E-posta adresi olmalıdır. Örn: <code className="bg-white/80 px-1 py-0.5 rounded">ahmet@sirket.com.png</code></li>
                      <li>Desteklenen formatlar: .jpg, .jpeg, .png, .webp</li>
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-5 text-center">
                    <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
                    <h3 className="text-lg font-black text-emerald-900 uppercase italic">Fotoğraf Yükleme Tamamlandı</h3>
                    <p className="text-[10px] text-emerald-700 font-bold uppercase mt-1">
                      Toplam {zipResults.summary.totalFiles} dosyadan {zipResults.summary.matchedCount} tanesi başarıyla personellerle eşleştirildi.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Eşleşenler */}
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-black text-emerald-600 uppercase tracking-widest italic">Eşleşen Fotoğraflar ({zipResults.results.matched.length})</h4>
                      <div className="max-h-48 overflow-y-auto bg-slate-50 border border-slate-100 rounded-xl p-3 space-y-1.5 custom-scrollbar text-[10px] font-bold text-slate-600">
                        {zipResults.results.matched.length > 0 ? (
                          zipResults.results.matched.map((m: string, i: number) => <div key={i}>✅ {m}</div>)
                        ) : (
                          <div className="text-slate-400 text-center italic">Eşleşme yok</div>
                        )}
                      </div>
                    </div>

                    {/* Eşleşmeyenler */}
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-black text-rose-500 uppercase tracking-widest italic">Eşleşmeyen Fotoğraflar ({zipResults.results.unmatched.length})</h4>
                      <div className="max-h-48 overflow-y-auto bg-slate-50 border border-slate-100 rounded-xl p-3 space-y-1.5 custom-scrollbar text-[10px] font-bold text-rose-700">
                        {zipResults.results.unmatched.length > 0 ? (
                          zipResults.results.unmatched.map((m: string, i: number) => <div key={i}>❌ {m}</div>)
                        ) : (
                          <div className="text-emerald-600 text-center italic">Tüm dosyalar eşleşti</div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

        </div>

        {/* Footer */}
        <div className="px-8 py-6 border-t border-gray-100 bg-slate-50/50 flex gap-4 shrink-0">
          
          {/* TAB 1: DATA FOOTER */}
          {activeTab === "data" && (
            <>
              {step === 1 && (
                <button onClick={onClose} className="w-full py-3 bg-white border border-slate-200 rounded-2xl text-xs font-black text-slate-600 uppercase italic hover:bg-white transition-all">Vazgeç</button>
              )}
              
              {step === 2 && (
                <>
                  <button onClick={() => setStep(1)} className="flex-1 py-3 bg-white border border-slate-200 rounded-2xl text-xs font-black text-slate-600 uppercase italic flex items-center justify-center gap-2">
                    <ChevronLeft className="w-4 h-4" /> Geri
                  </button>
                  <button 
                    onClick={() => startImport(false)} 
                    disabled={importing}
                    className="flex-[2] py-3 bg-slate-900 text-white rounded-2xl text-xs font-black uppercase italic flex items-center justify-center gap-2 hover:bg-black transition-all disabled:opacity-50"
                  >
                    {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ChevronRight className="w-4 h-4" />}
                    Aktarımı Başlat
                  </button>
                </>
              )}

              {step === 3 && (
                <>
                  <button 
                    onClick={() => setStep(4)} // Skip updates and just go to final view
                    className="flex-1 py-3 bg-white border border-slate-200 rounded-2xl text-xs font-black text-slate-600 uppercase italic hover:bg-slate-50 transition-all"
                  >
                    Çakışanları Atla
                  </button>
                  <button 
                    onClick={() => startImport(true)} 
                    disabled={importing}
                    className="flex-[2] py-3 bg-indigo-600 text-white rounded-2xl text-xs font-black uppercase italic flex items-center justify-center gap-2 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                  >
                    {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCcw className="w-4 h-4" />}
                    Mevcut Bilgileri Ez ve Üzerine Yaz
                  </button>
                </>
              )}

              {step === 4 && (
                <button 
                  onClick={() => { onSuccess(); onClose(); }} 
                  className="w-full py-4 bg-slate-900 text-white rounded-2xl text-sm font-black uppercase italic hover:bg-black transition-all"
                >
                  Kapat ve Yenile
                </button>
              )}
            </>
          )}

          {/* TAB 2: PHOTOS FOOTER */}
          {activeTab === "photos" && (
            <>
              {!zipResults ? (
                <>
                  <button onClick={onClose} className="flex-1 py-3 bg-white border border-slate-200 rounded-2xl text-xs font-black text-slate-600 uppercase italic hover:bg-slate-50 transition-all">Vazgeç</button>
                  <button 
                    onClick={startZipUpload} 
                    disabled={!zipFile || uploadingZip}
                    className="flex-[2] py-3 bg-slate-900 text-white rounded-2xl text-xs font-black uppercase italic flex items-center justify-center gap-2 hover:bg-black transition-all disabled:opacity-50"
                  >
                    {uploadingZip ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                    Fotoğrafları Yükle
                  </button>
                </>
              ) : (
                <button 
                  onClick={() => { onSuccess(); onClose(); }} 
                  className="w-full py-4 bg-slate-900 text-white rounded-2xl text-sm font-black uppercase italic hover:bg-black transition-all"
                >
                  Kapat ve Yenile
                </button>
              )}
            </>
          )}

        </div>
      </div>
    </div>
  );
}