const fs = require('fs');
const path = require('path');

const baseDir = path.join(__dirname, '..', 'src', 'app', 'panel', 'training-needs', 'components');

// ----------------------------------------------------
// 5. ReportsTab.tsx
// ----------------------------------------------------
const reportsTabContent = `import { useState, useEffect } from "react";
import { Loader2, Download, TrendingUp, TrendingDown, ArrowRightLeft, Users, UserX, Percent, FileSpreadsheet, FileText, CheckCircle2, AlertTriangle, Eye, X } from "lucide-react";

interface ReportsTabProps {
  activePeriod: any;
  periods: any[];
  onSelectPeriod: (p: any) => void;
  tenantId: string | null;
}

export default function ReportsTab({ activePeriod, periods, onSelectPeriod, tenantId }: ReportsTabProps) {
  const [reportTab, setReportTab] = useState<"most-demanded" | "divergence" | "participation">("most-demanded");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any>(null);
  
  // Detay Modal State'i
  const [selectedTrainingDetail, setSelectedTrainingDetail] = useState<any | null>(null);

  const fetchReportData = async () => {
    if (!activePeriod) return;
    setLoading(true);
    try {
      const res = await fetch(\`/api/training-needs/reports?type=\${reportTab}&periodId=\${activePeriod.id}&tenantId=\${tenantId}\`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportData();
  }, [reportTab, activePeriod, tenantId]);

  const handleExport = (format: "excel" | "pdf") => {
    alert(\`\${reportTab === 'most-demanded' ? 'En Çok Talep Edilen Eğitimler' : reportTab === 'divergence' ? 'Ayrışma Raporu' : 'Katılım Raporu'} \${format.toUpperCase()} formatında başarıyla dışa aktarıldı (Simüle Edildi).\`);
  };

  return (
    <div className="space-y-6 text-xs text-slate-600">
      
      {/* Filtre ve Export Barı */}
      <div className="bg-white/80 backdrop-blur-md p-4 rounded-[2rem] border border-slate-100 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="font-bold text-slate-400 uppercase italic">Seçili Dönem:</span>
          <select 
            value={activePeriod?.id || ""} 
            onChange={(e) => onSelectPeriod(periods.find(p => p.id === e.target.value))}
            className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 font-bold text-slate-700 outline-none focus:border-indigo-500"
          >
            {periods.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        {/* Export Düğmeleri */}
        <div className="flex items-center gap-2">
          <button 
            onClick={() => handleExport("excel")}
            className="px-4 py-2.5 bg-emerald-50 text-emerald-700 border border-emerald-100 hover:border-emerald-300 font-bold rounded-xl flex items-center gap-2 transition-all"
          >
            <FileSpreadsheet className="w-4 h-4" /> Excel'e Aktar
          </button>
          <button 
            onClick={() => handleExport("pdf")}
            className="px-4 py-2.5 bg-rose-50 text-rose-700 border border-rose-100 hover:border-rose-300 font-bold rounded-xl flex items-center gap-2 transition-all"
          >
            <FileText className="w-4 h-4" /> PDF Rapor Al
          </button>
        </div>
      </div>

      {/* Rapor Tipi Sekmesi */}
      <div className="flex items-center gap-2 border-b border-slate-100">
        <button 
          onClick={() => { setReportTab("most-demanded"); setData(null); }} 
          className={\`px-6 py-3 font-bold uppercase italic tracking-wider border-b-2 transition-all \${reportTab === 'most-demanded' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}\`}
        >
          En Çok Talep Edilenler
        </button>
        <button 
          onClick={() => { setReportTab("divergence"); setData(null); }} 
          className={\`px-6 py-3 font-bold uppercase italic tracking-wider border-b-2 transition-all \${reportTab === 'divergence' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}\`}
        >
          Personel/Amir Ayrışması
        </button>
        <button 
          onClick={() => { setReportTab("participation"); setData(null); }} 
          className={\`px-6 py-3 font-bold uppercase italic tracking-wider border-b-2 transition-all \${reportTab === 'participation' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}\`}
        >
          Katılım Raporu
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-indigo-600 animate-spin" /></div>
      ) : !data ? (
        <div className="text-center py-10 text-slate-400">Veriler yükleniyor veya bu döneme ait kayıt bulunmuyor.</div>
      ) : (
        <div className="animate-in fade-in duration-500">
          
          {/* RAPOR 1: En Çok Talep Edilen Eğitimler */}
          {reportTab === "most-demanded" && (
            <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm space-y-4">
              <h3 className="text-sm font-black text-slate-800 uppercase italic flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-500" />
                Talep Sıralamalı Matris Tablosu
              </h3>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 text-[10px] font-black uppercase tracking-wider">
                      <th className="pb-3 font-medium">Eğitim</th>
                      <th className="pb-3 font-medium text-center">Toplam Talep</th>
                      <th className="pb-3 font-medium text-center">Amir Onaylı</th>
                      <th className="pb-3 font-medium">En Çok İsteyen Departmanlar</th>
                      <th className="pb-3 font-medium text-center">Trend</th>
                      <th className="pb-3 font-medium text-right">Detay</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-slate-600">
                    {data.map((row: any, idx: number) => (
                      <tr key={row.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-4 font-bold text-slate-800 max-w-xs truncate">{row.trainingName}</td>
                        <td className="py-4 text-center font-black text-slate-900 text-sm">{row.demandCount}</td>
                        <td className="py-4 text-center text-emerald-600 font-bold">{row.approvedCount}</td>
                        <td className="py-4">
                          <div className="flex flex-wrap gap-1">
                            {Object.keys(row.departments).map(dept => (
                              <span key={dept} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[9px] font-bold">
                                {dept} ({row.departments[dept]})
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-4 text-center">
                          {idx < 2 ? (
                            <span className="text-emerald-500 flex items-center justify-center gap-1 font-bold"><TrendingUp className="w-3.5 h-3.5" /> Yüksek</span>
                          ) : (
                            <span className="text-slate-400 flex items-center justify-center gap-1 font-bold">Stabil</span>
                          )}
                        </td>
                        <td className="py-4 text-right">
                          <button 
                            onClick={() => setSelectedTrainingDetail(row)}
                            className="p-2 border border-slate-100 hover:border-indigo-600 text-slate-400 hover:text-indigo-600 rounded-xl transition-all"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* RAPOR 2: Personel / Amir Ayrışma Raporu */}
          {reportTab === "divergence" && (
            <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm space-y-4">
              <h3 className="text-sm font-black text-slate-800 uppercase italic flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-indigo-500" />
                Gelişim Öncelik Farkları ve Ayrışma Sebepleri
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 text-[10px] font-black uppercase tracking-wider">
                      <th className="pb-3 font-medium">Personel</th>
                      <th className="pb-3 font-medium">Amir</th>
                      <th className="pb-3 font-medium">Personel Tercihi</th>
                      <th className="pb-3 font-medium">Amir Tercihi (Alternatif)</th>
                      <th className="pb-3 font-medium">Ayrışma Nedeni</th>
                      <th className="pb-3 font-medium">Açıklama</th>
                      <th className="pb-3 font-medium">Departman</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-slate-600">
                    {data.map((row: any) => (
                      <tr key={row.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-4 font-bold text-slate-800">{row.employeeName}</td>
                        <td className="py-4 text-slate-600">{row.managerName}</td>
                        <td className="py-4 font-bold text-indigo-600">{row.employeePreference}</td>
                        <td className="py-4 font-bold text-rose-600">{row.managerPreference}</td>
                        <td className="py-4">
                          <span className="px-2.5 py-1 bg-rose-50 text-rose-600 rounded-lg text-[9px] font-black uppercase">
                            {row.divergenceReason}
                          </span>
                        </td>
                        <td className="py-4 text-slate-500 italic max-w-xs truncate">"{row.freeTextReason}"</td>
                        <td className="py-4 text-slate-400">{row.department}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* RAPOR 3: Katılım Raporu */}
          {reportTab === "participation" && (
            <div className="space-y-6">
              
              {/* İstatistikler */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="p-5 bg-white border border-slate-100 rounded-[2rem] shadow-sm flex items-center gap-4">
                  <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600"><Percent className="w-5 h-5" /></div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Katılım Oranı</span>
                    <strong className="text-xl font-black text-slate-850">% {data.participationRate}</strong>
                  </div>
                </div>
                <div className="p-5 bg-white border border-slate-100 rounded-[2rem] shadow-sm flex items-center gap-4">
                  <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600"><Users className="w-5 h-5" /></div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Tamamlayan</span>
                    <strong className="text-xl font-black text-slate-850">{data.filledCount} Personel</strong>
                  </div>
                </div>
                <div className="p-5 bg-white border border-slate-100 rounded-[2rem] shadow-sm flex items-center gap-4">
                  <div className="w-10 h-10 bg-rose-50 rounded-xl flex items-center justify-center text-rose-600"><UserX className="w-5 h-5" /></div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Eksik Bırakan</span>
                    <strong className="text-xl font-black text-slate-850">{data.totalEmployees - data.filledCount} Personel</strong>
                  </div>
                </div>
                <div className="p-5 bg-white border border-slate-100 rounded-[2rem] shadow-sm flex items-center gap-4">
                  <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600"><Clock className="w-5 h-5" /></div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Ortalama Süre</span>
                    <strong className="text-xl font-black text-slate-850">{data.averageCompletionDays}</strong>
                  </div>
                </div>
              </div>

              {/* Katılım Tablosu */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Sol Kolon: Bireysel Katılım Listesi */}
                <div className="lg:col-span-2 bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm space-y-4">
                  <h3 className="text-xs font-black text-slate-800 uppercase italic tracking-wider">Katılım Listesi</h3>
                  
                  <div className="overflow-x-auto max-h-96">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 text-slate-400 text-[10px] font-black uppercase tracking-wider">
                          <th className="pb-3 font-medium">Personel</th>
                          <th className="pb-3 font-medium">Departman</th>
                          <th className="pb-3 font-medium">Tarih</th>
                          <th className="pb-3 font-medium text-right">Durum</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50 text-slate-600">
                        {data.participantsList.map((row: any) => (
                          <tr key={row.id}>
                            <td className="py-3 font-bold text-slate-800">{row.employeeName}</td>
                            <td className="py-3 text-slate-500">{row.department}</td>
                            <td className="py-3 text-slate-400">{row.fillDate}</td>
                            <td className="py-3 text-right">
                              {row.status === "Tamamlandı" && <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded text-[9px] font-bold">Tamamladı</span>}
                              {row.status === "Amir Bekliyor" && <span className="px-2 py-0.5 bg-amber-50 text-amber-600 rounded text-[9px] font-bold">Amir Bekliyor</span>}
                              {row.status === "Doldurmadı" && <span className="px-2 py-0.5 bg-rose-50 text-rose-600 rounded text-[9px] font-bold">Eksik</span>}
                              {row.status === "Taslak" && <span className="px-2 py-0.5 bg-slate-50 text-slate-500 rounded text-[9px] font-bold">Taslak</span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Sağ Kolon: Departman Bazlı Katılım */}
                <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm space-y-4">
                  <h3 className="text-xs font-black text-slate-800 uppercase italic tracking-wider">Departman Bazlı Katılım</h3>
                  
                  <div className="space-y-4 max-h-96 overflow-y-auto pr-1">
                    {data.departmentParticipation.map((dept: any) => (
                      <div key={dept.department} className="space-y-1.5">
                        <div className="flex justify-between text-xs font-bold text-slate-700">
                          <span>{dept.department}</span>
                          <span>%{dept.rate} ({dept.filled}/{dept.total})</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div 
                            className={\`h-full rounded-full transition-all duration-500 \${dept.rate > 70 ? 'bg-emerald-500' : dept.rate > 40 ? 'bg-amber-500' : 'bg-rose-500'}\`}
                            style={{ width: \`\${dept.rate}%\` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

            </div>
          )}

        </div>
      )}

      {/* Rapor 1 Detay Modalı */}
      {selectedTrainingDetail && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-[2.5rem] shadow-2xl border border-slate-100 max-w-xl w-full p-6 md:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md uppercase">Eğitim Detay Analizi</span>
                <h3 className="text-base font-black text-slate-800 uppercase italic mt-2 pr-12">{selectedTrainingDetail.trainingName}</h3>
              </div>
              <button onClick={() => setSelectedTrainingDetail(null)} className="p-2 bg-slate-50 rounded-xl text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto max-h-96 pr-1">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
                <strong className="text-xs text-slate-700 font-bold block">Talepler ve Amir Durumları:</strong>
                <ul className="space-y-1.5 list-disc pl-4 text-xs text-slate-600">
                  {selectedTrainingDetail.demandedBy.map((p: string, i: number) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>

              <div className="p-4 bg-indigo-50/20 rounded-2xl border border-indigo-50 space-y-2">
                <strong className="text-xs text-indigo-900 font-bold block">Çalışanların Gerekçeleri:</strong>
                <div className="space-y-2.5 text-xs text-slate-600 italic">
                  {selectedTrainingDetail.reasons.map((r: string, i: number) => (
                    <p key={i} className="border-l-2 border-indigo-200 pl-3">"{r}"</p>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button onClick={() => setSelectedTrainingDetail(null)} className="px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl">Kapat</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
`;

// ----------------------------------------------------
// 6. AuditLogsTab.tsx
// ----------------------------------------------------
const auditLogsTabContent = `import { useState, useEffect } from "react";
import { Loader2, History, User } from "lucide-react";

export default function AuditLogsTab() {
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    setLoading(true);
    fetch("/api/training-needs/audit-logs")
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        setLogs(data);
      })
      .finally(() => setLoading(false));
  }, []);

  const getActionLabel = (action: string) => {
    switch(action) {
      case "CREATE_PERIOD": return { label: "Süreç Oluşturma", color: "bg-indigo-50 text-indigo-700" };
      case "UPDATE_PERIOD_STATUS": return { label: "Statü Değişikliği", color: "bg-amber-50 text-amber-700" };
      case "SUBMIT_RESPONSE": return { label: "Form Gönderimi", color: "bg-purple-50 text-purple-700" };
      case "APPROVE_RESPONSE": return { label: "Amir Onay/Değerlendirme", color: "bg-emerald-50 text-emerald-700" };
      default: return { label: action, color: "bg-slate-50 text-slate-700" };
    }
  };

  return (
    <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-4 text-xs text-slate-600">
      <h3 className="text-sm font-black text-slate-800 uppercase italic flex items-center gap-2">
        <History className="w-4 h-4 text-indigo-500" />
        Sistem Audit Log Kayıtları
      </h3>

      {loading ? (
        <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-indigo-600" /></div>
      ) : logs.length === 0 ? (
        <div className="text-center py-10 text-slate-400">Herhangi bir işlem log kaydı bulunmuyor.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 text-[10px] font-black uppercase tracking-wider">
                <th className="pb-3 font-medium">İşlem Yapan Kullanıcı</th>
                <th className="pb-3 font-medium">İşlem Türü</th>
                <th className="pb-3 font-medium">Değişiklik Detayları</th>
                <th className="pb-3 font-medium">Tarih / Saat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {logs.map((log) => {
                const badge = getActionLabel(log.action);
                const details = JSON.parse(log.details || '{}');
                return (
                  <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 font-bold text-slate-800 flex items-center gap-2">
                      <User className="w-4 h-4 text-slate-400" />
                      {log.user ? \`\${log.user.firstName} \${log.user.lastName} (\${log.user.username})\` : 'Sistem'}
                    </td>
                    <td className="py-4">
                      <span className={\`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase \${badge.color}\`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="py-4 text-slate-500 font-medium max-w-sm truncate">
                      {log.action === "CREATE_PERIOD" && \`"\${details.name}" süreci oluşturuldu.\`}
                      {log.action === "UPDATE_PERIOD_STATUS" && \`Süreç statüsü \${details.oldStatus} -> \${details.newStatus} olarak güncellendi.\`}
                      {log.action === "SUBMIT_RESPONSE" && \`Personel \${details.selectionCount} eğitim seçimi ile formunu gönderdi.\`}
                      {log.action === "APPROVE_RESPONSE" && \`Yönetici personel eğitim seçimlerini onayladı/güncelledi.\`}
                    </td>
                    <td className="py-4 text-slate-400">
                      {new Date(log.createdAt).toLocaleString("tr-TR")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
`;

fs.writeFileSync(path.join(baseDir, 'ReportsTab.tsx'), reportsTabContent);
fs.writeFileSync(path.join(baseDir, 'AuditLogsTab.tsx'), auditLogsTabContent);

console.log('ReportsTab.tsx and AuditLogsTab.tsx created successfully!');
