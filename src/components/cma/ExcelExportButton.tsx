"use client";

import { Download, Sparkles, FileSpreadsheet, Loader2 } from "lucide-react";
import { toast } from "react-hot-toast";
import { useState } from "react";
import { clsx } from "clsx";

interface ExcelExportButtonProps {
  data: any[];
  fileName: string;
  buttonText?: string;
}

export default function ExcelExportButton({ data, fileName, buttonText = "VERİLERİ DIŞA AKTAR" }: ExcelExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      if (!data || data.length === 0) {
        toast.error("Dışa aktarılacak veri bulunamadı.");
        setIsExporting(false);
        return;
      }

      // Simulate a small delay for premium feel and lazy load XLSX
      await new Promise(r => setTimeout(r, 800));
      const XLSX = await import("xlsx");
      
      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Stratejik_Analiz_Sonuclari");
      
      XLSX.writeFile(wb, `${fileName}_${new Date().toISOString().split('T')[0]}.xlsx`);
      toast.success("Analiz verileri başarıyla Excel formatına dönüştürüldü.");

    } catch (error) {
      console.error("Excel Export Error:", error);
      toast.error("Excel oluşturulurken bir hata oluştu.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <button 
      onClick={handleExport}
      disabled={isExporting}
      className={clsx(
        "group relative flex items-center gap-4 px-10 py-5 bg-slate-900 text-white rounded-[2rem] font-black text-[10px] uppercase italic tracking-widest transition-all shadow-2xl hover:bg-indigo-600 hover:-translate-y-1 active:scale-95 disabled:opacity-50",
        isExporting && "bg-indigo-600"
      )}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-violet-600 opacity-0 group-hover:opacity-100 transition-opacity rounded-[2rem]"></div>
      
      <span className="relative z-10 flex items-center gap-3">
        {isExporting ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : (
          <FileSpreadsheet className="w-5 h-5 text-indigo-400 group-hover:text-white transition-colors" />
        )}
        {isExporting ? "VERİLER İŞLENİYOR..." : buttonText}
        {!isExporting && <Sparkles className="w-4 h-4 text-amber-500 opacity-0 group-hover:opacity-100 transition-all group-hover:scale-110" />}
      </span>
    </button>
  );
}
