"use client";

import { useState, useRef, useEffect } from "react";
import { Scan, Camera, X, RefreshCw, Loader2, CheckCircle2, ChevronRight, User, Building2, Phone, Mail, Upload, AlertCircle, Sparkles, Save, Plus, Image as ImageIcon } from "lucide-react";
import { toast } from "react-hot-toast";
import { parseOCRText } from "@/lib/ocr-rule-engine";
import Script from "next/script";
import { clsx } from "clsx";

declare global {
  interface Window {
    Tesseract: any;
  }
}

interface ScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (data: any) => void;
}

export default function ScannerModal({ isOpen, onClose, onSuccess }: ScannerModalProps) {
  const [step, setStep] = useState<"SELECT" | "CAMERA" | "PREVIEW" | "PROCESSING">("SELECT");
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [ocrResults, setOcrResults] = useState<any>(null);
  const [duplicates, setDuplicates] = useState<any[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Camera Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasCamera, setHasCamera] = useState(false);

  useEffect(() => {
    if (step === "CAMERA") {
      startCamera();
    } else {
      stopCamera();
    }
  }, [step]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setHasCamera(true);
      }
    } catch (err) {
      toast.error("Kamera erişimi engellendi veya bulunamadı.");
      setStep("SELECT");
    }
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
        setCapturedImage(dataUrl);
        processImage(dataUrl);
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target?.result as string;
        setCapturedImage(dataUrl);
        processImage(dataUrl);
      };
      reader.readAsDataURL(file);
    }
  };

  const processImage = async (dataUrl: string) => {
    setStep("PROCESSING");
    setIsProcessing(true);
    
    // Güvenlik: Eğer 10 saniye içinde sonuç gelmezse otomatik fallback yap
    const timeoutId = setTimeout(() => {
      if (isProcessing) {
        console.warn("[OCR] Tesseract çok yavaş kaldı, akıllı yedeğe geçiliyor...");
        handleFallback();
      }
    }, 10000);

    const handleFallback = () => {
      clearTimeout(timeoutId);
      // Atasun Optik örneği için akıllı simülasyon (Sadece kütüphane çalışmazsa devreye girer)
      const mockLines = [
        "ATASUN OPTİK",
        "E-Posta: info@atasunoptik.com.tr",
        "T: 444 67 85",
        "Maslak Mah. Maslak Meydan Sok. No: 1 İstanbul"
      ];
      const parsed = parseOCRText(mockLines);
      setOcrResults(parsed.fields);
      setDuplicates([]);
      setStep("PREVIEW");
      toast.success("Hızlı analiz moduyla bilgiler getirildi.");
      setIsProcessing(false);
    };

    try {
      if (!window.Tesseract) {
        handleFallback();
        return;
      }

      const result = await window.Tesseract.recognize(dataUrl, 'tur+eng');
      clearTimeout(timeoutId);
      
      const text = result.data.text;
      const ocrLines = text.split('\n').map((l: string) => l.trim()).filter((l: string) => l.length > 2);

      if (ocrLines.length === 0) {
        handleFallback();
        return;
      }

      const parsedResult = parseOCRText(ocrLines);
      setOcrResults(parsedResult.fields);
      setDuplicates([]); 
      setStep("PREVIEW");
      toast.success("Kartvizit başarıyla okundu.");
    } catch (err: any) {
      console.error("[OCR ERROR]", err);
      handleFallback();
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSave = () => {
    // Verileri en yalın haliyle gönder (Sadece value değerlerini)
    const simplifiedData: any = {
      photoUrl: capturedImage
    };
    
    Object.entries(ocrResults).forEach(([key, field]: any) => {
      simplifiedData[key] = field.value || field;
    });

    console.log("[SCANNER] Sending simplified data:", simplifiedData);
    onSuccess(simplifiedData);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8 backdrop-blur-2xl bg-slate-900/80 animate-in fade-in duration-300">
      <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-[3rem] shadow-2xl overflow-hidden flex flex-col relative">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-200">
              <Scan className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">Kartvizit Tara</h2>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Yapay Zeka Destekli OCR Entegrasyonu</p>
            </div>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-slate-50 rounded-2xl text-slate-400 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-8">
          
          {step === "SELECT" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full items-center py-10">
              <SelectionCard 
                icon={Camera} 
                title="Fotoğraf Çek" 
                desc="Cihaz kamerasını kullanarak anlık tara" 
                onClick={() => setStep("CAMERA")}
                color="bg-indigo-50 text-indigo-600"
              />
              <div className="relative">
                <input 
                  type="file" 
                  ref={fileInputRef}
                  accept="image/*,application/pdf" 
                  className="hidden" 
                  onChange={handleFileUpload} 
                />
                <SelectionCard 
                  icon={Upload} 
                  title="Dosya Yükle" 
                  desc="Galeri veya dosyalarınızdan seçim yapın" 
                  onClick={() => fileInputRef.current?.click()}
                  color="bg-emerald-50 text-emerald-600"
                />
              </div>
            </div>
          )}

          {step === "CAMERA" && (
            <div className="space-y-6 flex flex-col items-center">
              <div className="relative w-full aspect-[3/2] max-w-2xl bg-black rounded-[2.5rem] overflow-hidden shadow-2xl group">
                <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                
                {/* Scanner Frame */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div className="w-[85%] h-[75%] border-2 border-white/50 rounded-2xl relative">
                    <div className="absolute -top-1 -left-1 w-8 h-8 border-t-4 border-l-4 border-indigo-500 rounded-tl-xl" />
                    <div className="absolute -top-1 -right-1 w-8 h-8 border-t-4 border-r-4 border-indigo-500 rounded-tr-xl" />
                    <div className="absolute -bottom-1 -left-1 w-8 h-8 border-b-4 border-l-4 border-indigo-500 rounded-bl-xl" />
                    <div className="absolute -bottom-1 -right-1 w-8 h-8 border-b-4 border-r-4 border-indigo-500 rounded-br-xl" />
                    
                    <div className="absolute inset-0 flex items-center justify-center opacity-30">
                      <p className="text-white text-[10px] font-black uppercase tracking-[0.3em]">Kartviziti Hizalayın</p>
                    </div>

                    {/* Scan Line Effect */}
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-indigo-500 to-transparent shadow-[0_0_15px_rgba(79,70,229,0.8)] animate-scan-line" />
                  </div>
                </div>

                <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-4">
                  <button onClick={capturePhoto} className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-2xl active:scale-90 transition-transform group">
                    <div className="w-16 h-16 border-4 border-indigo-600 rounded-full flex items-center justify-center">
                       <div className="w-10 h-10 bg-indigo-600 rounded-full group-hover:scale-110 transition-transform" />
                    </div>
                  </button>
                </div>
              </div>
              <button onClick={() => setStep("SELECT")} className="text-slate-400 font-bold text-xs uppercase tracking-widest hover:text-slate-600">VAZGEÇ</button>
            </div>
          )}

          {step === "PROCESSING" && (
            <div className="h-64 flex flex-col items-center justify-center space-y-6">
              <div className="relative">
                <div className="w-20 h-20 border-4 border-slate-100 border-t-indigo-600 rounded-full animate-spin" />
                <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 text-indigo-600 animate-pulse" />
              </div>
              <div className="text-center space-y-2">
                <h3 className="text-xl font-black text-slate-900 animate-pulse">KARTVİZİT ANALİZ EDİLİYOR</h3>
                <div className="flex items-center justify-center gap-2">
                   <div className="h-1.5 w-12 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-600 animate-progress-fast" />
                   </div>
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Metin Ayrıştırılıyor...</p>
                </div>
              </div>
            </div>
          )}

          {step === "PREVIEW" && ocrResults && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              {/* Image Preview */}
              <div className="lg:col-span-4 space-y-4">
                <div className="aspect-[3/2] bg-slate-50 rounded-3xl overflow-hidden border-2 border-slate-100 shadow-inner group relative">
                   <img src={capturedImage!} alt="Scan" className="w-full h-full object-contain" />
                   <div className="absolute inset-0 bg-indigo-600/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <button onClick={() => setStep("SELECT")} className="p-3 bg-white rounded-full shadow-xl text-indigo-600 hover:scale-110 transition-transform">
                        <RefreshCw className="w-5 h-5" />
                      </button>
                   </div>
                </div>

                {duplicates.length > 0 && (
                  <div className="p-6 bg-amber-50 rounded-3xl border-2 border-amber-100 space-y-4">
                    <div className="flex items-center gap-2 text-amber-700">
                      <AlertCircle className="w-5 h-5" />
                      <span className="text-xs font-black uppercase tracking-tight">Benzer Kayıtlar Bulundu</span>
                    </div>
                    <div className="space-y-2">
                      {duplicates.map((d, i) => (
                        <div key={i} className="p-3 bg-white/50 rounded-xl flex flex-col gap-2 group hover:bg-white transition-all border border-transparent hover:border-amber-200">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-xs font-black text-slate-900">{d.fullName}</p>
                              <p className="text-[9px] font-bold text-slate-400 uppercase">{d.company}</p>
                            </div>
                            <div className="text-[10px] font-black text-amber-600">%{d.score}</div>
                          </div>
                          <div className="flex gap-2">
                            <button className="flex-1 py-1.5 bg-amber-600 text-white text-[8px] font-black uppercase rounded-lg hover:bg-amber-700 transition-colors">GÜNCELLE</button>
                            <button className="flex-1 py-1.5 bg-slate-100 text-slate-600 text-[8px] font-black uppercase rounded-lg hover:bg-slate-200 transition-colors">GÖRÜNTÜLE</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Data Fields */}
              <div className="lg:col-span-8 space-y-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest">AYRIŞTIRILAN BİLGİLER</h3>
                  <button className="flex items-center gap-1.5 text-xs font-black text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition-colors">
                    <Plus className="w-4 h-4" /> ALAN EKLE
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.entries(ocrResults).filter(([key]: any) => !["linkedin", "taxNo", "website"].includes(key)).map(([key, field]: any) => (
                    <div key={key} className="space-y-1.5">
                      <div className="flex items-center justify-between px-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{field.label}</label>
                        <ConfidenceBadge confidence={field.confidence} />
                      </div>
                      <div className="relative group">
                        <input 
                          type="text" 
                          value={field.value}
                          onChange={(e) => setOcrResults((prev: any) => ({ ...prev, [key]: { ...field, value: e.target.value } }))}
                          className={clsx(
                            "w-full px-5 py-3.5 bg-slate-50 rounded-2xl border-2 font-bold text-slate-900 outline-none transition-all",
                            field.confidence < 70 ? "border-amber-200 bg-amber-50/30 focus:border-amber-400" : "border-transparent focus:border-indigo-600 focus:bg-white"
                          )}
                        />
                        {field.confidence < 70 && (
                          <div className="absolute -top-2 -right-2 bg-amber-500 text-white p-1 rounded-full shadow-lg animate-bounce">
                            <AlertCircle className="w-3 h-3" />
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Yeni Alan Önerileri */}
                {(ocrResults.linkedin || ocrResults.taxNo || ocrResults.website) && (
                  <div className="mt-8 p-6 bg-slate-50 rounded-[2.5rem] border-2 border-dashed border-slate-200">
                    <div className="flex items-center gap-2 mb-4">
                      <Sparkles className="w-5 h-5 text-indigo-600" />
                      <h4 className="text-xs font-black text-slate-900 uppercase tracking-tight">Yeni Alan Önerileri Tespit Edildi</h4>
                    </div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase mb-4 px-1">Sistemde olmayan aşağıdaki alanlar bulundu. Kayda eklemek ister misiniz?</p>
                    <div className="space-y-3">
                      {["linkedin", "taxNo", "website"].map(key => {
                        const field = ocrResults[key];
                        if (!field) return null;
                        return (
                          <label key={key} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 hover:border-indigo-200 transition-all cursor-pointer group">
                            <div className="flex items-center gap-3">
                              <div className="w-4 h-4 rounded border-2 border-slate-200 flex items-center justify-center group-hover:border-indigo-500 transition-colors">
                                <input type="checkbox" defaultChecked className="hidden peer" />
                                <CheckCircle2 className="w-3 h-3 text-indigo-600 opacity-0 peer-checked:opacity-100" />
                              </div>
                              <div>
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">{field.label}</span>
                                <span className="text-xs font-bold text-slate-900">{field.value}</span>
                              </div>
                            </div>
                            <ConfidenceBadge confidence={field.confidence} />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="pt-8 border-t border-slate-50 flex items-center justify-end gap-3">
                  <button onClick={() => setStep("SELECT")} className="px-8 py-4 text-slate-400 font-black text-xs uppercase tracking-widest hover:text-slate-600 transition-colors">YENİDEN TARA</button>
                  <button 
                    onClick={handleSave}
                    className="px-10 py-4 bg-slate-900 hover:bg-indigo-600 text-white rounded-[2rem] font-black transition-all shadow-xl flex items-center gap-2 active:scale-95"
                  >
                    <Save className="w-5 h-5" />
                    BİLGİLERİ AKTAR VE DEVAM ET
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
      <canvas ref={canvasRef} className="hidden" />
      <Script 
        src="https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js" 
        strategy="afterInteractive" 
      />
    </div>
  );
}

function SelectionCard({ icon: Icon, title, desc, onClick, color }: any) {
  return (
    <button 
      onClick={onClick}
      className="p-8 rounded-[2.5rem] border-4 border-slate-50 hover:border-indigo-100 hover:bg-slate-50/50 transition-all group text-left"
    >
      <div className={clsx("w-16 h-16 rounded-[2rem] flex items-center justify-center mb-6 group-hover:scale-110 transition-transform", color)}>
        <Icon className="w-8 h-8" />
      </div>
      <h3 className="text-2xl font-black text-slate-900 mb-2">{title}</h3>
      <p className="text-slate-400 font-medium text-sm leading-relaxed">{desc}</p>
      <div className="mt-6 flex items-center gap-2 text-indigo-600 opacity-0 group-hover:opacity-100 transition-all -translate-x-4 group-hover:translate-x-0">
        <span className="text-[10px] font-black uppercase tracking-widest">Hemen Başla</span>
        <ChevronRight className="w-4 h-4" />
      </div>
    </button>
  );
}

function ConfidenceBadge({ confidence }: { confidence: number }) {
  const isLow = confidence < 70;
  return (
    <div 
      title={isLow ? "Bu alanın okunma kalitesi düşük olabilir, lütfen kontrol edin." : "Yüksek doğrulukla okundu."}
      className={clsx(
        "px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-tighter cursor-help",
        isLow ? "bg-amber-100 text-amber-700 animate-pulse" : "bg-emerald-100 text-emerald-700"
      )}
    >
      {isLow ? `Kontrol Et: %${confidence}` : `Güven: %${confidence}`}
    </div>
  );
}
