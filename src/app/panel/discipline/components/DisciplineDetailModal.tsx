import React, { useState, useEffect } from 'react';
import { X, Scale, Building2, History, FileText, Download, Printer, Loader2, Save, Plus } from 'lucide-react';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { clsx } from 'clsx';
import FileUpload, { UploadedFile } from './FileUpload';

export default function DisciplineDetailModal({ record, onClose, isSuperAdmin, onUpdate, userRole }: { record: any, onClose: () => void, isSuperAdmin: boolean, onUpdate: () => void, userRole?: string }) {
  const [activeTab, setActiveTab] = useState<'detail' | 'history'>('detail');
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isSensitive, setIsSensitive] = useState(record.isSensitive);
  const [customStatuses, setCustomStatuses] = useState<string[]>([]);
  
  // Update state
  const [newStatus, setNewStatus] = useState(record.status);
  const [note, setNote] = useState('');
  const [attachments, setAttachments] = useState<UploadedFile[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (activeTab === 'history') {
      fetchHistory();
      fetchSettings();
    }
  }, [activeTab]);

  const fetchSettings = async () => {
    try {
      const res = await fetch(`/api/discipline-settings?tenantId=${record.tenantId}`);
      const data = await res.json();
      if (data.customStatuses) {
        setCustomStatuses(JSON.parse(data.customStatuses));
      }
    } catch (e) {}
  };

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/discipline/${record.id}/history`);
      const data = await res.json();
      if (data.history) setHistory(data.history);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'DRAFT': return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
      case 'DEFENSE_REQUESTED': return 'bg-orange-500/10 text-orange-400 border-orange-500/20';
      case 'DEFENSE_RECEIVED': return 'bg-slate-100/10 text-slate-500 border-slate-100/20';
      case 'DECISION_GIVEN': return 'bg-green-500/10 text-green-400 border-green-500/20';
      case 'CLOSED': return 'bg-red-500/10 text-red-400 border-red-500/20';
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  const getStatusText = (status: string) => {
    switch(status) {
      case 'DRAFT': return 'Taslak';
      case 'DEFENSE_REQUESTED': return 'Savunma İstendi';
      case 'DEFENSE_RECEIVED': return 'Savunma Alındı';
      case 'DECISION_GIVEN': return 'Karar Verildi';
      case 'CLOSED': return 'Kapatıldı';
      default: return status;
    }
  };

  const handleStatusChange = async () => {
    if (!newStatus || newStatus === record.status && !note && attachments.length === 0) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/discipline/${record.id}/history`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newStatus,
          notes: note,
          attachments
        })
      });
      if (res.ok) {
        setNote('');
        setAttachments([]);
        fetchHistory();
        onUpdate();
      } else {
        alert("Güncelleme başarısız.");
      }
    } catch(e) {
      alert("Sistem hatası.");
    } finally {
      setSaving(false);
    }
  };

  const toggleSensitive = async () => {
    const newValue = !isSensitive;
    setIsSensitive(newValue);
    try {
      await fetch(`/api/discipline/${record.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isSensitive: newValue })
      });
      onUpdate();
    } catch(e) {
      console.error(e);
    }
  };

  const handlePrint = () => {
    const includeAttachments = window.confirm("Ek dosyaları (dosya isimleri olarak) rapora dahil etmek ister misiniz?");
    
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Disiplin Olay Tarihçesi</title>
          <style>
            body { font-family: system-ui, sans-serif; color: #333; padding: 40px; }
            .header { border-bottom: 2px solid #eee; padding-bottom: 20px; margin-bottom: 30px; }
            .title { font-size: 24px; font-weight: bold; margin: 0 0 10px 0; }
            .info { color: #666; font-size: 14px; margin-bottom: 5px; }
            .timeline-item { border-left: 2px solid #4f46e5; padding: 0 0 20px 20px; position: relative; margin-bottom: 20px; }
            .timeline-item::before { content: ''; position: absolute; left: -6px; top: 0; width: 10px; height: 10px; border-radius: 50%; background: #4f46e5; }
            .meta { font-size: 12px; color: #888; margin-bottom: 8px; }
            .status { font-weight: bold; color: #4f46e5; }
            .note { background: #f8fafc; padding: 15px; border-radius: 8px; font-size: 14px; margin-top: 10px; white-space: pre-wrap; }
            .attachments { margin-top: 10px; font-size: 12px; color: #666; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h1 class="title">Olay Tarihçesi: ${record.recordNumber}</h1>
            <div class="info"><strong>Personel:</strong> ${record.employee?.firstName} ${record.employee?.lastName}</div>
            <div class="info"><strong>Olay Tarihi:</strong> ${format(new Date(record.incidentDate), 'dd.MM.yyyy')}</div>
            <div class="info"><strong>Kategori:</strong> ${record.category?.name || '-'}</div>
            <div class="info"><strong>Mevcut Durum:</strong> ${getStatusText(record.status)}</div>
          </div>
          <div class="timeline">
            ${history.map(h => `
              <div class="timeline-item">
                <div class="meta">
                  <strong>${h.changedBy?.firstName} ${h.changedBy?.lastName}</strong> &bull;
                  ${format(new Date(h.createdAt), 'dd.MM.yyyy HH:mm')}
                </div>
                <div class="status">Durum Değişimi: ${getStatusText(h.oldStatus || '')} &rarr; ${getStatusText(h.newStatus)}</div>
                ${h.notes ? `<div class="note">${h.notes}</div>` : ''}
                ${(includeAttachments && h.attachments && h.attachments !== '[]') ? `<div class="attachments">Ek: ${JSON.parse(h.attachments).length} dosya</div>` : ''}
              </div>
            `).join('')}
          </div>
          <script>window.print(); window.close();</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 w-full max-w-4xl shadow-2xl relative flex flex-col max-h-[90vh]">
        <button onClick={onClose} className="absolute right-4 top-4 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 p-2 rounded-full z-10">
          <X className="w-5 h-5" />
        </button>
        
        {/* Header */}
        <div className="flex justify-between items-start mb-6 pr-8 shrink-0">
          <div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-3">
              <Scale className="w-6 h-6 text-slate-600 dark:text-slate-100" /> 
              {record.recordNumber} - Disiplin Kayıt Detayı
            </h2>
          </div>
          <div className="flex items-center gap-3">
            {(isSuperAdmin || userRole === 'COMPANY_ADMIN') && (
              <label className="flex items-center gap-2 cursor-pointer bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/5 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                <div className="relative">
                  <input type="checkbox" className="sr-only" checked={isSensitive} onChange={toggleSensitive} />
                  <div className={clsx("block w-10 h-6 rounded-full transition-colors", isSensitive ? 'bg-red-500' : 'bg-slate-600')}></div>
                  <div className={clsx("dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform", isSensitive && "transform translate-x-4")}></div>
                </div>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Gizli Kayıt</span>
              </label>
            )}
            {isSuperAdmin && record.tenant && (
              <div className="bg-slate-100 dark:bg-slate-100/10 border border-slate-200 dark:border-slate-100/20 px-3 py-1.5 rounded-xl text-slate-600 dark:text-slate-300 text-sm font-bold flex items-center gap-2 shadow-inner">
                <Building2 className="w-4 h-4" />
                {record.tenant.name}
              </div>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 dark:border-white/10 mb-6 shrink-0">
          <button 
            onClick={() => setActiveTab('detail')}
            className={clsx("px-6 py-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2", activeTab === 'detail' ? 'border-slate-600 dark:border-slate-100 text-slate-700 dark:text-slate-500' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300')}
          >
            <FileText className="w-4 h-4" /> Olay Detayıları
          </button>
          <button 
            onClick={() => setActiveTab('history')}
            className={clsx("px-6 py-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2", activeTab === 'history' ? 'border-slate-600 dark:border-slate-100 text-slate-700 dark:text-slate-500' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300')}
          >
            <History className="w-4 h-4" /> Tarihçe ve İşlemler
          </button>
        </div>

        {/* Content Scrollable Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
          
          {activeTab === 'detail' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200 dark:border-white/5">
                  <p className="text-slate-500 text-xs font-bold uppercase mb-1">Olay Tarihi</p>
                  <p className="text-slate-900 dark:text-white">{format(new Date(record.incidentDate), 'dd MMMM yyyy', { locale: tr })}</p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200 dark:border-white/5">
                  <p className="text-slate-500 text-xs font-bold uppercase mb-1">İlgili Personel</p>
                  <p className="text-slate-900 dark:text-white font-bold">{record.employee.firstName} {record.employee.lastName}</p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200 dark:border-white/5">
                  <p className="text-slate-500 text-xs font-bold uppercase mb-1">Mevcut Durum</p>
                  <span className={clsx("px-3 py-1 text-xs font-bold rounded-lg border", getStatusColor(record.status))}>
                    {getStatusText(record.status)}
                  </span>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-200 dark:border-white/5">
                <p className="text-slate-500 text-xs font-bold uppercase mb-2">Olay Açıklaması</p>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{record.description}</p>
              </div>

              {(() => {
                let parsedAttachments = [];
                try {
                  parsedAttachments = typeof record.attachments === 'string'
                    ? JSON.parse(record.attachments)
                    : (record.attachments || []);
                } catch (e) {}

                if (parsedAttachments.length > 0) {
                  return (
                    <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-200 dark:border-white/5">
                      <p className="text-slate-500 text-xs font-bold uppercase mb-3">İlk Kayıt Ekleri</p>
                      <div className="space-y-2">
                        {parsedAttachments.map((file: any, idx: number) => (
                          <div key={idx} className="flex items-center justify-between bg-white dark:bg-slate-900/50 p-3 rounded-xl border border-slate-200 dark:border-white/5">
                            <div className="flex items-center gap-3">
                              <span className="text-2xl">📄</span>
                              <div>
                                <a href={file.url} target="_blank" rel="noreferrer" className="text-sm font-bold text-slate-900 dark:text-white hover:text-slate-500 block transition-colors">
                                  {file.name}
                                </a>
                                <span className="text-xs text-slate-500">{file.stage || 'İlk Kayıt'}</span>
                              </div>
                            </div>
                            <a href={file.url} download target="_blank" rel="noreferrer" className="px-3 py-1.5 bg-slate-100/20 hover:bg-slate-100/30 text-slate-500 rounded-lg text-xs font-bold transition-colors">
                              İndir
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }
                return null;
              })()}

              {record.decision && (
                <div className="bg-green-50 dark:bg-green-900/20 p-5 rounded-2xl border border-green-200 dark:border-green-500/20">
                  <p className="text-green-600 dark:text-green-500 text-xs font-bold uppercase mb-2">Verilen Karar (Özet)</p>
                  <p className="text-green-800 dark:text-green-100 leading-relaxed">{record.decision}</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-6">
              
              {/* Form to update status and add notes */}
              <div className="bg-slate-50 dark:bg-slate-900/20 border border-slate-200 dark:border-slate-100/20 p-5 rounded-2xl mb-8">
                <h3 className="text-slate-600 dark:text-slate-500 font-bold mb-4 flex items-center gap-2">
                  <Plus className="w-4 h-4" /> Durum Değiştir / Not Ekle
                </h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">Yeni Durum</label>
                      <select 
                        value={newStatus}
                        onChange={e => setNewStatus(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-slate-900 dark:text-white focus:border-slate-400 dark:focus:border-slate-100 outline-none"
                      >
                        <option value="DRAFT">Taslak</option>
                        <option value="DEFENSE_REQUESTED">Savunma İstendi</option>
                        <option value="DEFENSE_RECEIVED">Savunma Alındı</option>
                        <option value="DECISION_GIVEN">Karar Verildi</option>
                        <option value="CLOSED">Kapatıldı</option>
                        {customStatuses.map(status => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">Açıklama / Karar Notu</label>
                    <textarea 
                      value={note}
                      onChange={e => setNote(e.target.value)}
                      placeholder="Durum değişikliği veya notunuzu yazın..."
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-slate-900 dark:text-white h-24 resize-none focus:border-slate-400 dark:focus:border-slate-100 outline-none"
                    />
                  </div>
                  <div>
                    <FileUpload 
                      onUpload={setAttachments}
                      existingFiles={attachments}
                      maxTotalSizeMB={10}
                      stage="Tarihçe Güncellemesi"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button 
                      onClick={handleStatusChange}
                      disabled={saving || (!note && newStatus === record.status && attachments.length === 0)}
                      className="bg-slate-800 hover:bg-slate-100 text-white px-6 py-2.5 rounded-xl font-bold flex items-center gap-2 disabled:opacity-50"
                    >
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      Kaydet
                    </button>
                  </div>
                </div>
              </div>

              {/* Timeline Header */}
              <div className="flex items-center justify-between">
                <h3 className="text-slate-900 dark:text-white font-bold flex items-center gap-2">
                  <History className="w-5 h-5 text-slate-500" /> İşlem Geçmişi
                </h3>
                <button 
                  onClick={handlePrint}
                  disabled={history.length === 0}
                  className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-2 text-sm bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/5 transition-colors disabled:opacity-50"
                >
                  <Printer className="w-4 h-4" /> Yazdır
                </button>
              </div>

              {/* Timeline Items */}
              {loading ? (
                <div className="py-12 flex justify-center"><Loader2 className="w-8 h-8 text-slate-400 dark:text-slate-100 animate-spin" /></div>
              ) : history.length === 0 ? (
                <div className="py-8 text-center text-slate-500">Henüz bir işlem kaydedilmemiş.</div>
              ) : (
                <div className="relative pl-6 border-l-2 border-slate-200 dark:border-white/10 space-y-8 pb-4">
                  {history.map((h, i) => (
                    <div key={h.id} className="relative">
                      <div className="absolute -left-[31px] w-4 h-4 rounded-full bg-slate-400 dark:bg-slate-100 border-4 border-white dark:border-slate-900" />
                      
                      <div className="mb-1 text-sm">
                        <span className="font-bold text-slate-900 dark:text-white">{h.changedBy?.firstName} {h.changedBy?.lastName}</span>
                        <span className="text-slate-500 mx-2">⬢</span>
                        <span className="text-slate-400">{format(new Date(h.createdAt), 'dd.MM.yyyy HH:mm')}</span>
                      </div>
                      
                      {h.oldStatus !== h.newStatus && (
                        <div className="text-sm mb-2 text-slate-600 dark:text-slate-300">
                          Durum <span className="font-bold text-slate-500">{getStatusText(h.oldStatus || 'İlk')}</span> durumundan <span className="font-bold text-green-400">{getStatusText(h.newStatus)}</span> durumuna alındı.
                        </div>
                      )}

                      {h.notes && (
                        <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-white/5 text-slate-600 dark:text-slate-300 text-sm whitespace-pre-wrap mt-2">
                          {h.notes}
                        </div>
                      )}

                      {(() => {
                        let parsedAttachments = [];
                        try {
                          parsedAttachments = typeof h.attachments === 'string'
                            ? JSON.parse(h.attachments)
                            : (h.attachments || []);
                        } catch (e) {}

                        if (parsedAttachments.length > 0) {
                          return (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {parsedAttachments.map((f: any, idx: number) => (
                                <a key={idx} href={f.url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-600 dark:text-slate-300 transition-colors">
                                  <span>📄</span> {f.name}
                                </a>
                              ))}
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          
        </div>
      </div>
    </div>
  );
}

