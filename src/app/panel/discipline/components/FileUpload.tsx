"use client";

import React, { useState, useRef } from "react";
import { UploadCloud, X, FileText, AlertCircle, Loader2 } from "lucide-react";

export interface UploadedFile {
  url: string;
  name: string;
  size: number;
  stage: string;
}

interface FileUploadProps {
  onUpload: (files: UploadedFile[]) => void;
  existingFiles?: UploadedFile[];
  maxTotalSizeMB?: number;
  stage?: string;
  readOnly?: boolean;
}

export default function FileUpload({ 
  onUpload, 
  existingFiles = [], 
  maxTotalSizeMB = 10,
  stage = "Genel",
  readOnly = false
}: FileUploadProps) {
  const [files, setFiles] = useState<UploadedFile[]>(existingFiles);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const calculateTotalSize = (currentFiles: UploadedFile[], newFilesList: File[]) => {
    const currentSize = currentFiles.reduce((acc, f) => acc + (f.size || 0), 0);
    const newSize = Array.from(newFilesList).reduce((acc, f) => acc + f.size, 0);
    return currentSize + newSize;
  };

  const handleFiles = async (selectedFiles: File[]) => {
    setError(null);
    const totalSize = calculateTotalSize(files, selectedFiles);
    
    if (totalSize > maxTotalSizeMB * 1024 * 1024) {
      setError(`Toplam dosya boyutu ${maxTotalSizeMB}MB'ı geçemez. Lütfen daha küçük dosyalar seçin.`);
      return;
    }

    setIsUploading(true);
    
    const newUploadedFiles: UploadedFile[] = [];
    let hasError = false;

    for (const file of selectedFiles) {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("stage", stage);

      try {
        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        
        const data = await res.json();
        
        if (data.success) {
          newUploadedFiles.push({
            url: data.url,
            name: data.name,
            size: data.size,
            stage: data.stage
          });
        } else {
          setError(data.error || "Bir dosya yüklenirken hata oluştu.");
          hasError = true;
          break;
        }
      } catch (err) {
        setError("Sunucuya bağlanılamadı.");
        hasError = true;
        break;
      }
    }

    setIsUploading(false);

    if (!hasError) {
      const updatedFiles = [...files, ...newUploadedFiles];
      setFiles(updatedFiles);
      onUpload(updatedFiles);
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(Array.from(e.target.files));
    }
    // Inputu temizle ki aynı dosyayı tekrar seçebilsin
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeFile = (indexToRemove: number) => {
    const updatedFiles = files.filter((_, idx) => idx !== indexToRemove);
    setFiles(updatedFiles);
    onUpload(updatedFiles);
  };

  return (
    <div className="w-full">
      {!readOnly && (
        <div 
          className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all ${
            isDragging 
              ? "border-indigo-400 dark:border-slate-100 bg-indigo-50 dark:bg-slate-100/10" 
              : "border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/50 hover:border-slate-400 dark:hover:border-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          } ${isUploading ? "opacity-50 pointer-events-none" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
              handleFiles(Array.from(e.dataTransfer.files));
            }
          }}
        >
          <input 
            type="file" 
            multiple 
            className="hidden" 
            ref={fileInputRef} 
            onChange={onFileChange}
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.txt"
          />
          
          <div className="flex flex-col items-center justify-center gap-3">
            {isUploading ? (
              <Loader2 className="w-10 h-10 text-indigo-500 dark:text-slate-100 animate-spin" />
            ) : (
              <UploadCloud className={`w-10 h-10 ${isDragging ? "text-indigo-500 dark:text-slate-100" : "text-slate-400"}`} />
            )}
            
            <div>
              <p className="text-slate-900 dark:text-white font-bold mb-1">
                {isUploading ? "Dosyalar Yükleniyor..." : "Dosyaları sürükleyip bırakın"}
              </p>
              <p className="text-slate-500 dark:text-slate-400 text-sm">
                veya <button type="button" onClick={() => fileInputRef.current?.click()} className="text-indigo-600 dark:text-slate-500 font-bold hover:underline">bilgisayarınızdan seçin</button>
              </p>
            </div>
            
            <div className="text-xs text-slate-500 mt-2">
              Maksimum toplam boyut: {maxTotalSizeMB}MB (PDF, DOC, JPG, PNG)
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-3 bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {files.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Eklenen Dosyalar ({files.length})</p>
          {files.map((file, idx) => (
            <div key={idx} className="flex items-center justify-between bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-white/5 p-3 rounded-xl group">
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="w-10 h-10 rounded-lg bg-slate-200 dark:bg-slate-100/20 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-slate-600 dark:text-slate-500" />
                </div>
                <div className="min-w-0">
                  <a href={file.url} target="_blank" rel="noreferrer" className="text-sm font-bold text-slate-900 dark:text-white hover:text-slate-500 truncate block transition-colors">
                    {file.name}
                  </a>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span>{formatSize(file.size)}</span>
                    <span>•</span>
                    <span className="text-slate-500/80">{file.stage}</span>
                  </div>
                </div>
              </div>
              
              {!readOnly && (
                <button 
                  type="button"
                  onClick={() => removeFile(idx)}
                  className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                  title="Dosyayı Çıkar"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
