"use client";

import { useState, useRef } from "react";
import { 
  X, Upload, FileText, CheckCircle2, AlertCircle, 
  Loader2, ChevronRight, ChevronLeft, Table2, 
  Settings2, Download
} from "lucide-react";
import { clsx } from "clsx";

interface Props {
  onClose: () => void;
  onSuccess: () => void;
  tenantId: string;
}

const MAPPABLE_FIELDS = [
  { key: "firstName", label: "Ad", required: true },
  { key: "lastName", label: "Soyad", required: true },
  { key: "email", label: "E-Posta", required: true },
  { key: "phone", label: "Telefon", required: false },
  { key: "department", label: "Departman", required: false },
  { key: "title", label: "Unvan", required: false },
  { key: "nationalId", label: "TC Kimlik No", required: false },
  { key: "hireDate", label: "İşe Giriş Tarihi", required: false },
  { key: "salary", label: "Maaş", required: false },
  { key: "iban", label: "IBAN", required: false },
];

export default function BulkImportModal({ onClose, onSuccess, tenantId }: Props) {
  const [step, setStep] = useState(1);
  const [file, setFile] = useState<File | null>(null);
  const [csvData, setCsvData] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [importing, setImporting] = useState(false);
  const [results, setResults] = useState<any>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const rows = text.split("\n").map(row => row.split(",").map(cell => cell.trim()));
      setCsvData(rows.filter(row => row.length > 1));
      
      // Auto-mapping logic
      const headers = rows[0];
      const newMapping: Record<string, string> = {};
      MAPPABLE_FIELDS.forEach(field => {
        const match = headers.find(h => h.toLowerCase().includes(field.label.toLowerCase()) || h.toLowerCase().includes(field.key.toLowerCase()));
        if (match) newMapping[field.key] = match;
      });
      setMapping(newMapping);
      setStep(2);
    };
    reader.readAsText(selected);
  };

  const startImport = async () => {
    setImporting(true);
    const headers = csvData[0];
    const rows = csvData.slice(1);

    const employees = rows.map(row => {
      const emp: any = {};
      MAPPABLE_FIELDS.forEach(field => {
        const csvHeader = mapping[field.key];
        const idx = headers.indexOf(csvHeader);
        if (idx !== -1) emp[field.key] = row[idx];
      });
      return emp;
    });

    try {
      const res = await fetch("/api/employees/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employees, tenantId }),
      });
      const data = await res.json();
      setResults(data.results);
      setStep(3);
    } catch (err) {
      alert("İçe aktarım sırasında bir hata oluştu.");
    }
    setImporting(false);
  };

  const downloadSample = () => {
    const headers = MAPPABLE_FIELDS.map(f => f.label).join(",");
    const blob = new Blob([headers], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "personel_sablonu.csv";
    a.click();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight italic uppercase">Toplu Personel Aktarımı</h2>
              <p className="text-[10px] text-slate-400 font-bold uppercase">CSV dosyası üzerinden hızlı veri girişi</p>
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
                className="border-2 border-dashed border-slate-200 rounded-[2rem] p-12 hover:border-blue-400 hover:bg-blue-50/30 transition-all cursor-pointer group"
              >
                <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                  <FileText className="w-8 h-8 text-blue-600" />
                </div>
                <h3 className="text-sm font-black text-slate-900 uppercase italic">CSV Dosyasını Seçin</h3>
                <p className="text-[10px] text-slate-400 font-bold mt-2 uppercase">Dosyayı buraya sürükleyin veya tıklayın</p>
                <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleFileChange} />
              </div>
              
              <button 
                onClick={downloadSample}
                className="inline-flex items-center gap-2 px-6 py-3 border border-slate-200 rounded-2xl text-xs font-black text-slate-600 hover:bg-slate-50 transition-all uppercase italic"
              >
                <Download className="w-4 h-4" /> Örnek Şablon İndir
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 flex gap-3">
                <Settings2 className="w-5 h-5 text-amber-600 shrink-0" />
                <div>
                  <h4 className="text-xs font-black text-amber-900 uppercase italic">Sütunları Eşleştirin</h4>
                  <p className="text-[10px] text-amber-700 font-bold mt-0.5 uppercase">CSV dosyanızdaki başlıkları sistemdeki alanlarla eşleştirin.</p>
                </div>
              </div>

              <div className="space-y-3">
                {MAPPABLE_FIELDS.map(field => (
                  <div key={field.key} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl">
                    <div className="flex items-center gap-2">
                      <span className={clsx("text-xs font-black italic uppercase", field.required ? "text-slate-900" : "text-slate-500")}>
                        {field.label} {field.required && <span className="text-red-500">*</span>}
                      </span>
                    </div>
                    <select 
                      value={mapping[field.key] || ""} 
                      onChange={(e) => setMapping(prev => ({ ...prev, [field.key]: e.target.value }))}
                      className="text-xs font-bold text-blue-600 border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50"
                    >
                      <option value="">Seçilmedi</option>
                      {csvData[0].map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </div>
                ))}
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
                    <p className="text-[9px] font-black text-emerald-700 uppercase mt-1">Başarılı</p>
                  </div>
                  <div className="bg-rose-50 px-6 py-3 rounded-2xl border border-rose-100">
                    <p className="text-2xl font-black text-rose-600 leading-none">{results.failed}</p>
                    <p className="text-[9px] font-black text-rose-700 uppercase mt-1">Hatalı</p>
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
                disabled={importing || !MAPPABLE_FIELDS.filter(f => f.required).every(f => !!mapping[f.key])}
                className="flex-[2] py-3 bg-blue-600 text-white rounded-2xl text-xs font-black uppercase italic flex items-center justify-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 disabled:opacity-50"
              >
                {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ChevronRight className="w-4 h-4" />}
                İçe Aktarımı Başlat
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
