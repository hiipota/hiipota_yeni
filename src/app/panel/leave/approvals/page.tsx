"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  Clock, CheckCircle2, XCircle, Users, AlertTriangle,
  CalendarDays, Search, RefreshCw, Loader2, ChevronLeft, 
  ArrowUpDown, Briefcase, Building2, MessageSquare, Info
} from "lucide-react";
import { clsx } from "clsx";
import Link from "next/link";
import { toast } from "sonner";

interface LeaveRequest {
  id: string;
  status: string;
  startDate: string;
  endDate: string;
  workingDays: number;
  reason: string | null;
  conflictInfo: string | null;
  leaveType: { name: string; color: string; code: string };
  employee: { 
    id: string; 
    firstName: string; 
    lastName: string; 
    department: string | null; 
    title: string | null;
    photoUrl: string | null 
  };
  remainingBalance?: number | null;
}

export default function ApprovalsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" }>({ key: "startDate", direction: "asc" });
  
  const [noteModal, setNoteModal] = useState<{ id: string; action: "APPROVED" | "REJECTED" } | null>(null);
  const [note, setNote] = useState("");

  const isManager = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session?.user?.role ?? "");

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    // Sadece BEKLEYENLERİ (PENDING) getiriyoruz ki onaylanan ekrandan gitsin
    const params = new URLSearchParams({ status: "PENDING", limit: "100" });
    try {
      const res = await fetch(`/api/leave/requests?${params}`);
      const data = await res.json();
      setRequests(data.data ?? []);
    } catch (err) {
      toast.error("Veriler yüklenirken bir hata oluştu.");
    }
    setLoading(false);
  }, []);

  useEffect(() => { if (isManager) fetchRequests(); }, [fetchRequests, isManager]);

  const handleSort = (key: string) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc"
    }));
  };

  const confirmAction = async () => {
    if (!noteModal) return;
    const { id, action } = noteModal;
    setApprovingId(id);
    setNoteModal(null);
    
    try {
      const res = await fetch("/api/leave/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leaveRequestId: id, action, note }),
      });
      
      if (res.ok) {
        toast.success(action === "APPROVED" ? "İzin başarıyla onaylandı." : "İzin reddedildi.");
        // Listeden anında kaldırmak için yerel state'i güncelle (Optimistic)
        setRequests(prev => prev.filter(r => r.id !== id));
      } else {
        const data = await res.json();
        toast.error(data.error || "İşlem sırasında bir hata oluştu.");
      }
    } catch (err) {
      toast.error("Bağlantı hatası.");
    } finally {
      setApprovingId(null);
      setNote("");
    }
  };

  const sortedAndFiltered = useMemo(() => {
    let result = [...requests];

    // Filter
    if (search) {
      const s = search.toLowerCase();
      result = result.filter(r => 
        `${r.employee.firstName} ${r.employee.lastName}`.toLowerCase().includes(s) ||
        r.employee.department?.toLowerCase().includes(s) ||
        r.leaveType.name.toLowerCase().includes(s)
      );
    }

    // Sort
    result.sort((a: any, b: any) => {
      let valA, valB;
      if (sortConfig.key === "name") {
        valA = `${a.employee.firstName} ${a.employee.lastName}`;
        valB = `${b.employee.firstName} ${b.employee.lastName}`;
      } else if (sortConfig.key === "dept") {
        valA = a.employee.department || "";
        valB = b.employee.department || "";
      } else if (sortConfig.key === "days") {
        valA = a.workingDays;
        valB = b.workingDays;
      } else {
        valA = a[sortConfig.key] || "";
        valB = b[sortConfig.key] || "";
      }

      if (valA < valB) return sortConfig.direction === "asc" ? -1 : 1;
      if (valA > valB) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });

    return result;
  }, [requests, search, sortConfig]);

  if (!isManager) return (
    <div className="flex flex-col items-center justify-center min-h-[400px] bg-white rounded-[3rem] border border-slate-100 shadow-xl">
      <AlertTriangle className="w-16 h-16 text-amber-400 mb-4" />
      <h2 className="text-xl font-black text-slate-900">Yetkisiz Erişim</h2>
      <p className="text-slate-500 mt-2">Bu sayfayı görüntüleme yetkiniz bulunmamaktadır.</p>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-50 rounded-full -mr-16 -mt-16 opacity-50" />
        <div className="flex items-center gap-5 relative z-10">
          <div className="w-16 h-16 bg-amber-500 rounded-2xl flex items-center justify-center shadow-lg shadow-amber-200 shrink-0">
            <Clock className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Onay Kuyruğu</h1>
            <p className="text-slate-500 text-sm font-medium flex items-center gap-2">
              <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
              Bekleyen {requests.length} talep incelenmeyi bekliyor
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-3 relative z-10">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              value={search} 
              onChange={(e) => setSearch(e.target.value)} 
              placeholder="Personel veya departman ara..." 
              className="pl-10 pr-4 py-2.5 bg-slate-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-amber-500 w-64 transition-all" 
            />
          </div>
          <button onClick={fetchRequests} className="p-3 bg-slate-50 hover:bg-slate-100 rounded-2xl text-slate-500 transition-all">
            <RefreshCw className={clsx("w-5 h-5", loading && "animate-spin")} />
          </button>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                <th onClick={() => handleSort("name")} className="px-6 py-5 cursor-pointer hover:bg-slate-100 transition-colors group">
                  <div className="flex items-center gap-2 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                    Personel <ArrowUpDown className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </th>
                <th onClick={() => handleSort("dept")} className="px-6 py-5 cursor-pointer hover:bg-slate-100 transition-colors group hidden lg:table-cell">
                  <div className="flex items-center gap-2 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                    Birim / Ünvan <ArrowUpDown className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </th>
                <th className="px-6 py-5">
                  <div className="text-[11px] font-black text-slate-400 uppercase tracking-widest">İzin Türü</div>
                </th>
                <th className="px-6 py-5">
                  <div className="text-[11px] font-black text-slate-400 uppercase tracking-widest">İzin Bakiyesi</div>
                </th>
                <th onClick={() => handleSort("startDate")} className="px-6 py-5 cursor-pointer hover:bg-slate-100 transition-colors group">
                  <div className="flex items-center gap-2 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                    Tarih Aralığı <ArrowUpDown className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </th>
                <th onClick={() => handleSort("days")} className="px-6 py-5 cursor-pointer hover:bg-slate-100 transition-colors group text-center">
                  <div className="flex items-center justify-center gap-2 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                    Süre <ArrowUpDown className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </th>
                <th className="px-6 py-5 hidden xl:table-cell">
                  <div className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Durum & Çakışma</div>
                </th>
                <th className="px-6 py-5 text-right">
                  <div className="text-[11px] font-black text-slate-400 uppercase tracking-widest">İşlemler</div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading && requests.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-20 text-center">
                    <Loader2 className="w-10 h-10 text-amber-500 animate-spin mx-auto mb-4" />
                    <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Yükleniyor...</p>
                  </td>
                </tr>
              ) : sortedAndFiltered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-20 text-center">
                    <CalendarDays className="w-16 h-16 text-slate-100 mx-auto mb-4" />
                    <p className="text-slate-500 font-bold">Onay bekleyen izin talebi bulunmuyor.</p>
                  </td>
                </tr>
              ) : (
                sortedAndFiltered.map((req, index) => {
                  const conflict = req.conflictInfo ? JSON.parse(req.conflictInfo) : null;
                  const isProcessing = approvingId === req.id;

                  return (
                    <tr key={`${req.id}-${index}`} className="hover:bg-slate-50/50 transition-colors group">
                      {/* Personel */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-4">
                          <div className="relative">
                            {req.employee.photoUrl ? (
                              <img src={req.employee.photoUrl} className="w-10 h-10 rounded-xl object-cover border border-slate-200" alt="" />
                            ) : (
                              <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 font-black">
                                {req.employee.firstName[0]}{req.employee.lastName[0]}
                              </div>
                            )}
                            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-white rounded-full flex items-center justify-center shadow-sm">
                              <div className="w-2 h-2 bg-emerald-500 rounded-full" />
                            </div>
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-sm">{req.employee.firstName} {req.employee.lastName}</p>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">ID: {req.employee.id.slice(-6)}</p>
                          </div>
                        </div>
                      </td>

                      {/* Birim / Ünvan */}
                      <td className="px-6 py-4 hidden lg:table-cell">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                            <Building2 className="w-3 h-3 text-slate-400" />
                            {req.employee.department || "—"}
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-medium">
                            <Briefcase className="w-3 h-3" />
                            {req.employee.title || "—"}
                          </div>
                        </div>
                      </td>

                      {/* İzin Türü */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: req.leaveType.color }} />
                          <span className="text-xs font-bold text-slate-700">{req.leaveType.name}</span>
                        </div>
                      </td>
                      {/* İzin Bakiyesi */}
                      <td className="px-6 py-4">
                        <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 dark:bg-indigo-500/10 px-2.5 py-1 rounded-lg italic">
                          {req.remainingBalance !== null && req.remainingBalance !== undefined ? `${req.remainingBalance} Gün` : "-"}
                        </span>
                      </td>

                      {/* Tarih Aralığı */}
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="text-xs font-black text-slate-800">
                            {new Date(req.startDate).toLocaleDateString("tr-TR", { day: '2-digit', month: 'short' })} - {new Date(req.endDate).toLocaleDateString("tr-TR", { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {new Date(req.startDate).toLocaleDateString("tr-TR", { weekday: 'long' })} başlar
                          </span>
                        </div>
                      </td>

                      {/* Süre */}
                      <td className="px-6 py-4 text-center">
                        <div className="inline-flex flex-col items-center justify-center w-10 h-10 bg-indigo-50 rounded-xl">
                          <span className="text-sm font-black text-indigo-700 leading-none">{req.workingDays}</span>
                          <span className="text-[8px] font-black text-indigo-400 uppercase mt-0.5">GÜN</span>
                        </div>
                      </td>

                      {/* Durum & Çakışma */}
                      <td className="px-6 py-4 hidden xl:table-cell">
                        <div className="flex flex-col gap-2">
                          {conflict && conflict.count > 0 ? (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 border border-amber-100 text-amber-700 rounded-lg text-[10px] font-black w-fit">
                              <AlertTriangle className="w-3 h-3" />
                              {conflict.count} KİŞİ İLE ÇAKIŞIYOR
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-lg text-[10px] font-black w-fit">
                              <CheckCircle2 className="w-3 h-3" />
                              ÇAKIŞMA YOK
                            </div>
                          )}
                          {req.reason && (
                            <div className="flex items-center gap-1 text-[10px] text-slate-400 italic max-w-[150px] truncate" title={req.reason}>
                              <MessageSquare className="w-3 h-3 shrink-0" />
                              {req.reason}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* İşlemler */}
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link 
                            href={`/panel/leave/request/${req.id}`}
                            className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 transition-all"
                            title="Detayları Görüntüle"
                          >
                            <Info className="w-5 h-5" />
                          </Link>
                          
                          {isProcessing ? (
                            <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
                          ) : (
                            <>
                              <button 
                                onClick={() => setNoteModal({ id: req.id, action: "APPROVED" })}
                                className="w-9 h-9 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl flex items-center justify-center shadow-lg shadow-emerald-100 transition-all active:scale-90"
                                title="Onayla"
                              >
                                <CheckCircle2 className="w-5 h-5" />
                              </button>
                              <button 
                                onClick={() => setNoteModal({ id: req.id, action: "REJECTED" })}
                                className="w-9 h-9 bg-rose-500 hover:bg-rose-600 text-white rounded-xl flex items-center justify-center shadow-lg shadow-rose-100 transition-all active:scale-90"
                                title="Reddet"
                              >
                                <XCircle className="w-5 h-5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Note Modal */}
      {noteModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className={clsx(
              "px-8 py-6 flex items-center gap-4 text-white",
              noteModal.action === "APPROVED" ? "bg-emerald-500" : "bg-rose-500"
            )}>
              {noteModal.action === "APPROVED" ? <CheckCircle2 className="w-8 h-8" /> : <XCircle className="w-8 h-8" />}
              <div>
                <h3 className="text-xl font-black">Emin misiniz?</h3>
                <p className="text-white/80 text-xs font-bold uppercase tracking-widest">
                  {noteModal.action === "APPROVED" ? "İzin talebi onaylanacak" : "İzin talebi reddedilecek"}
                </p>
              </div>
            </div>
            
            <div className="p-8 space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Açıklama / Not (Opsiyonel)</label>
                <textarea 
                  value={note} 
                  onChange={(e) => setNote(e.target.value)} 
                  placeholder="İşlem ile ilgili notunuzu buraya yazabilirsiniz..." 
                  rows={4}
                  className="w-full bg-slate-50 border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-slate-200 transition-all resize-none"
                />
              </div>

              <div className="flex gap-3">
                <button 
                  onClick={() => { setNoteModal(null); setNote(""); }}
                  className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-black text-xs hover:bg-slate-200 transition-all"
                >
                  VAZGEÇ
                </button>
                <button 
                  onClick={confirmAction}
                  className={clsx(
                    "flex-1 py-4 text-white rounded-2xl font-black text-xs shadow-lg transition-all active:scale-95",
                    noteModal.action === "APPROVED" ? "bg-emerald-500 shadow-emerald-200 hover:bg-emerald-600" : "bg-rose-500 shadow-rose-200 hover:bg-rose-600"
                  )}
                >
                  {noteModal.action === "APPROVED" ? "ONAYLA" : "REDDET"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
