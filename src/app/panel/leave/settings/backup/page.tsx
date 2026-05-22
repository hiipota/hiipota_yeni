"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Users, ChevronLeft, Search, CheckCircle2, AlertTriangle, Loader2 } from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";

interface LeaveRequest {
  id: string;
  status: string;
  startDate: string;
  endDate: string;
  workingDays: number;
  backupAssignment: {
    id: string;
    confirmedByHR: boolean;
    suggestedBy: string;
    backup: { id: string; firstName: string; lastName: string; email: string; department: string | null };
  } | null;
  employee: { firstName: string; lastName: string; department: string | null };
  leaveType: { name: string; color: string };
}

interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  department: string | null;
  email: string;
}

export default function BackupManagementPage() {
  const { data: session } = useSession();
  const isHR = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session?.user?.role ?? "");

  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [overrides, setOverrides] = useState<Record<string, string>>({}); // requestId -> selectedBackupId

  const fetchData = async () => {
    setLoading(true);
    const [reqRes, empRes] = await Promise.all([
      fetch("/api/leave/requests?status=PENDING&limit=50"),
      fetch("/api/employees?limit=200"),
    ]);
    const reqData = await reqRes.json();
    const empData = await empRes.json();
    setRequests(reqData.data ?? []);
    setEmployees(empData.employees ?? []);
    setLoading(false);
  };

  useEffect(() => { if (isHR) fetchData(); }, [isHR]);

  const assignBackup = async (leaveRequestId: string, backupId: string) => {
    if (!backupId) return;
    setSaving(leaveRequestId);
    try {
      const res = await fetch("/api/leave/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ _action: "assign_backup", leaveRequestId, backupId }),
      });
      if (res.ok) fetchData();
    } catch {}
    setSaving(null);
  };

  // Yedek ataması bekleyen talepler
  const withSuggestion = requests.filter((r) => r.backupAssignment && !r.backupAssignment.confirmedByHR && r.backupAssignment.suggestedBy === "EMPLOYEE");
  const withoutBackup = requests.filter((r) => !r.backupAssignment);

  if (!isHR) return (
    <div className="text-center py-16">
      <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto mb-3" />
      <p className="text-slate-600 font-semibold">Bu sayfaya erişim yetkiniz bulunmamaktadır.</p>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/panel/leave/settings" className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-teal-600" />
            Yedek Personel Yönetimi
          </h1>
          <p className="text-slate-500 text-sm">Çalışan önerileri ve HR atamaları</p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 text-teal-500 animate-spin" /></div>
      ) : (
        <>
          {/* Onay Bekleyen Çalışan Önerileri */}
          {withSuggestion.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="px-5 py-4 bg-amber-50 border-b border-amber-100">
                <h2 className="text-sm font-bold text-amber-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  Çalışan Önerileri — HR Onayı Bekliyor ({withSuggestion.length})
                </h2>
              </div>
              <div className="divide-y divide-slate-50">
                {withSuggestion.map((req, index) => (
                  <div key={`${req.id}-${index}`} className="p-5">
                    <div className="flex items-start gap-4 mb-3">
                      <div className="w-3 h-3 rounded-full mt-1 shrink-0" style={{ backgroundColor: req.leaveType.color }} />
                      <div className="flex-1">
                        <p className="font-bold text-slate-900">{req.employee.firstName} {req.employee.lastName}</p>
                        <p className="text-xs text-slate-400">{req.leaveType.name} · {new Date(req.startDate).toLocaleDateString("tr-TR")} — {new Date(req.endDate).toLocaleDateString("tr-TR")}</p>
                      </div>
                    </div>

                    <div className="p-3 bg-amber-50 rounded-xl mb-3">
                      <p className="text-xs font-bold text-amber-700 mb-0.5">Çalışanın Önerisi:</p>
                      <p className="text-sm font-semibold text-amber-900">{req.backupAssignment?.backup.firstName} {req.backupAssignment?.backup.lastName} ({req.backupAssignment?.backup.department ?? "Departman yok"})</p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={async () => {
                          // Öneriyi onayla
                          setSaving(req.id);
                          await fetch(`/api/leave/requests/${req.id}`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ action: "CONFIRM_BACKUP" }),
                          });
                          fetchData();
                          setSaving(null);
                        }}
                        disabled={saving === req.id}
                        className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors"
                      >
                        {saving === req.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                        Öneriyi Onayla
                      </button>
                      <select
                        className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                        onChange={(e) => setOverrides((p) => ({ ...p, [req.id]: e.target.value }))}
                        defaultValue=""
                      >
                        <option value="">— Farklı yedek seç —</option>
                        {employees.filter((e) => e.id !== req.backupAssignment?.backup.id).map((emp) => (
                          <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.department ?? "—"})</option>
                        ))}
                      </select>
                      {overrides[req.id] && (
                        <button onClick={() => assignBackup(req.id, overrides[req.id])} className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold">
                          Ata
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Yedek Atanmamış Talepler */}
          {withoutBackup.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="px-5 py-4 bg-slate-50 border-b border-slate-100">
                <h2 className="text-sm font-bold text-slate-700 flex items-center gap-2">
                  <Users className="w-4 h-4 text-slate-400" />
                  Yedek Atanmamış Talepler ({withoutBackup.length})
                </h2>
              </div>
              <div className="divide-y divide-slate-50">
                {withoutBackup.map((req, index) => (
                  <div key={`${req.id}-${index}`} className="p-5">
                    <div className="flex items-start gap-4 mb-3">
                      <div className="w-3 h-3 rounded-full mt-1 shrink-0" style={{ backgroundColor: req.leaveType.color }} />
                      <div className="flex-1">
                        <p className="font-bold text-slate-900">{req.employee.firstName} {req.employee.lastName}</p>
                        <p className="text-xs text-slate-400">{req.leaveType.name} · {new Date(req.startDate).toLocaleDateString("tr-TR")} — {new Date(req.endDate).toLocaleDateString("tr-TR")} · {req.workingDays} iş günü</p>
                      </div>
                      <Link href={`/panel/leave/request/${req.id}`} className="text-xs text-indigo-600 hover:underline font-medium">Detay</Link>
                    </div>

                    <div className="flex gap-2">
                      <select
                        className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                        onChange={(e) => setOverrides((p) => ({ ...p, [req.id]: e.target.value }))}
                        defaultValue=""
                      >
                        <option value="">— Yedek seç —</option>
                        {employees.map((emp) => (
                          <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.department ?? "—"})</option>
                        ))}
                      </select>
                      {overrides[req.id] && (
                        <button onClick={() => assignBackup(req.id, overrides[req.id])} disabled={saving === req.id}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors">
                          {saving === req.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Users className="w-3.5 h-3.5" />}
                          Yedek Ata (HR)
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {withSuggestion.length === 0 && withoutBackup.length === 0 && (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
              <p className="text-slate-600 font-semibold">Tüm bekleyen taleplerin yedekleri atandı!</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
