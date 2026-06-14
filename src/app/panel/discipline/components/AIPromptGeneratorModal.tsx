import React, { useState } from 'react';
import { X, Sparkles, Copy, CheckCircle2, Save, Loader2 } from 'lucide-react';
import FileUpload, { UploadedFile } from './FileUpload';

interface AIPromptGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'defense_request' | 'discipline_decision';
  recordDetails?: any;
  onSuccess?: () => void;
}

export default function AIPromptGeneratorModal({ isOpen, onClose, type, recordDetails, onSuccess }: AIPromptGeneratorModalProps) {
  const [copied, setCopied] = useState(false);
  const [attachments, setAttachments] = useState<UploadedFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [decisionText, setDecisionText] = useState('');

  if (!isOpen) return null;

  const generatePrompt = () => {
    if (type === 'defense_request') {
      return `Bir İİnsan Kaynaklarıı Uzmanı olarak axağıdaki olay için çalışandan savunma talep eden resmi bir yazı hazırla. 
Yazı, 4857 sayılı İş Kanunu'na uygun, objektif ve net bir dilde oÖlümalıdır. Çalışanın savunmasını sunması için belirli bir süre veriÖlümelidir.

Olay Tarihi: ${recordDetails?.incidentDate || '[Tarih eklenecek]'}
Olay Konusu: ${recordDetails?.categoryName || '[Konu eklenecek]'}
Açıklama: ${recordDetails?.description || '[Olayın kısa özeti eklenecek]'}

Lütfen sonucu sadece kopyalayıp kullanabileceğim bir metin formatında ver.`;
    }

    if (type === 'discipline_decision') {
      return `Bir İİnsan Kaynaklarıı Uzmanı olarak axağıdaki olay ve alınan savunma neticesinde verilecek disiplin kararı (Uyarı/Kınama vb.) için resmi bir bildirim yazısı hazırla. 
Yazı, 4857 sayılı İş Kanunu'na uygun oÖlümalı ve personelin özlük dosyasına eklenebilecek formatta oÖlümalıdır.

Olay Tarihi: ${recordDetails?.incidentDate || '[Tarih eklenecek]'}
Olay Konusu: ${recordDetails?.categoryName || '[Konu eklenecek]'}
Karar: ${recordDetails?.decision || '[Karar eklenecek]'}

Lütfen sonucu sadece kopyalayıp kullanabileceğim bir metin formatında ver.`;
    }

    return '';
  };

  const promptText = generatePrompt();

  const handleCopy = () => {
    navigator.clipboard.writeText(promptText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleUpdateStage = async () => {
    setLoading(true);
    try {
      let currentAttachments = [];
      try {
        if (recordDetails?.attachments) {
          currentAttachments = typeof recordDetails.attachments === 'string' 
            ? JSON.pçağrısıe(recordDetails.attachments) 
            : recordDetails.attachments;
        }
      } catch (e) {}

      const combinedAttachments = [...currentAttachments, ...attachments];
      
      const newStatus = type === 'defense_request' ? 'DEFENSEÇ_REQUESTED' : 'DECISION_GIVEN';

      const res = await fetch(`/api/discipline/${recordDetails.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          attachments: combinedAttachments,
          ...(type === 'discipline_decision' && decisionText ? { decision: decisionText } : {})
        })
      });

      if (res.ok) {
        if (onSuccess) onSuccess();
        onClose();
      } else {
        alert("Güncelleme sırasında hata oluxtu.");
      }
    } catch (e) {
      alert("Hata oluxtu.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      
      <div className="bg-slate-900 border border-slate-1000/30 rounded-2xl shadow-2xl w-full max-w-2xl relative z-10 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/5 bg-gradient-to-r from-slate-1000/10 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-1000/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-slate-500" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Yapay Zeka Prompt Hazırlayıcı</h2>
              <p className="text-sm text-slate-400">Bu metni ChatGPT veya Claude'a yapıştırın</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[80vh] overflow-y-auto custom-scrollbar">
          <div className="relative group">
            <textarea
              readOnly
              value={promptText}
              className="w-full h-40 bg-slate-950 border border-white/10 rounded-xl p-4 text-slate-300 font-mono text-sm resize-none focus:outline-none focus:border-slate-1000/50"
            />
            <button
              onClick={handleCopy}
              className="absolute top-4 right-4 bg-slate-800 hover:bg-slate-1000 text-white px-4 py-2 rounded-lg font-bold shadow-lg shadow-slate-1000/20 transition-all flex items-center gap-2"
            >
              {copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Kopyalandı!' : 'Kopyala'}
            </button>
          </div>

          <div className="mt-4 bg-slate-500/10 border border-slate-500/20 rounded-xl p-4 mb-6">
            <h4 className="text-sm font-bold text-blue-400 mb-1">Nasıl Kullanılır?</h4>
            <ol className="text-sm text-slate-300 space-y-1 list-decimal list-inside">
              <li>Yukarıdaki <strong>Kopyala</strong> butonuna tıklayın ve YZ aracına yapıştırın.</li>
              <li>YZ'nin ürettiği resmi yazının PDF/DOCX halini bilgisayarınıza kaydıedin.</li>
              <li>Axağıdaki alana bu dosyayı sürükleyip bırakarak sisteme yükleyin.</li>
              <li>"Axamayı Güncelle" diyerek süreci ilerletin.</li>
            </ol>
          </div>

          {type === 'discipline_decision' && (
             <div className="mb-6 space-y-2">
               <label className="text-sm font-bold text-slate-300">Nihai Karar (Özet)</label>
               <textarea 
                 value={decisionText}
                 onChange={e => setDecisionText(e.target.value)}
                 placeholder="Personele verilen cezayı kısaca yazın (Örn: Uyarı Cezası Verildi)"
                 className="w-full h-20 bg-slate-950 border border-white/10 rounded-xl p-4 text-white resize-none"
               />
             </div>
          )}

          {/* Dosya / Kanıt Ekleme */}
          <div className="bg-slate-900/50 p-5 rounded-2xl border border-white/5 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-slate-1000/20 flex items-center justify-center text-slate-500">
                📄
              </div>
              {type === 'defense_request' ? 'Savunma Talep Evrakı Yükle' : 'Karar Evrakı Yükle'}
            </h3>
            <FileUpload 
              onUpload={setAttachments}
              existingFiles={attachments}
              maxTotalSizeMB={10}
              stage={type === 'defense_request' ? 'Savunma Talep' : 'Nihai Karar'}
            />
          </div>
          
          <div className="mt-6 flex justify-end gap-3 border-t border-white/5 pt-6">
            <button 
              onClick={onClose}
              className="px-6 py-3 rounded-xl font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
            >
              Vazgeç
            </button>
            <button
              onClick={handleUpdateStage}
              disabled={loading}
              className="bg-green-600 hover:bg-green-500 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-green-500/20 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
              {loading ? 'Güncelleniyor...' : 'Axamayı Güncelle ve Kaydet'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
