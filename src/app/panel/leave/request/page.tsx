"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  CalendarDays, ChevronLeft, ChevronRight, AlertTriangle,
  CheckCircle2, Info, Lightbulb, Users, Send, Loader2, X
} from "lucide-react";
import { clsx } from "clsx";
import { resolveDefaultLeaveTypeId, filterLeaveTypesByGender } from "@/lib/leave-defaults";
import TenantSelector from "@/components/TenantSelector";

interface LeaveType {
  id: string;
  name: string;
  code: string;
  color: string;
  isActive: boolean;
  maxDaysPerYear: number | null;
  minNoticeDays: number;
  enforceMinNotice?: boolean;
  reasonFieldLabel?: string | null;
  reasonFieldPlaceholder?: string | null;
  reasonFieldRequired?: boolean;
  requiresApproval: boolean;
}

interface BalanceInfo {
  balance: { entitledDays: number; usedDays: number; pendingDays: number; carriedOverDays: number } | null;
  remaining: number;
  entitlementInfo: any;
}

interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  department: string | null;
  gender?: string | null;
  email?: string;
}

// Takvim bileşeni
function Calendar({
  month, year, startDate, endDate, holidays, onDayClick, workOnSaturday
}: {
  month: number; year: number; startDate: Date | null; endDate: Date | null;
  holidays: Set<string>; onDayClick: (d: Date) => void; workOnSaturday: boolean;
}) {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0=Pazar
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const dayNames = ["Pz", "Pt", "Sa", "Ça", "Pe", "Cu", "Ct"];

  const cells = [];
  // Boş hücreler
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));

  return (
    <div>
      <div className="grid grid-cols-7 mb-1">
        {dayNames.map((n) => (
          <div key={n} className="text-center text-[10px] font-bold text-slate-400 uppercase py-1">{n}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {cells.map((day, i) => {
          if (!day) return <div key={i} />;
          const dateStr = day.toISOString().split("T")[0];
          const isWeekend = day.getDay() === 0 || (day.getDay() === 6 && !workOnSaturday);
          const isHoliday = holidays.has(dateStr);
          const isPast = day < today;
          const isDisabled = isWeekend || isHoliday || isPast;
          const isStart = startDate && day.toDateString() === startDate.toDateString();
          const isEnd = endDate && day.toDateString() === endDate.toDateString();
          const isInRange = startDate && endDate && day > startDate && day < endDate;
          const isToday = day.toDateString() === today.toDateString();

          return (
            <button
              key={i}
              type="button"
              disabled={isDisabled}
              onClick={() => !isDisabled && onDayClick(day)}
              className={clsx(
                "relative h-9 w-full rounded-lg text-sm font-medium transition-all",
                isDisabled ? "text-slate-200 cursor-not-allowed" : "hover:bg-indigo-50 cursor-pointer",
                (isStart || isEnd) ? "bg-indigo-600 text-white hover:bg-indigo-700 shadow-md shadow-indigo-200" : "",
                isInRange ? "bg-indigo-100 text-indigo-800 rounded-none" : "",
                isToday && !isStart && !isEnd ? "ring-2 ring-indigo-400 ring-offset-1" : "",
                isHoliday && !isDisabled ? "bg-red-50 text-red-400" : "",
              )}
              title={isHoliday ? "Resmi Tatil" : isWeekend ? "Hafta Sonu" : ""}
            >
              {day.getDate()}
              {isHoliday && <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-red-400 rounded-full" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function LeaveRequestPage() {
  const { data: session } = useSession();
  const router = useRouter();

  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [selectedTypeId, setSelectedTypeId] = useState("");
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [calMonth, setCalMonth] = useState(new Date().getMonth());
  const [calYear, setCalYear] = useState(new Date().getFullYear());
  const [reason, setReason] = useState("");
  const [holidays, setHolidays] = useState<Set<string>>(new Set());
  const [workOnSaturday, setWorkOnSaturday] = useState(false);
  const [balanceInfo, setBalanceInfo] = useState<BalanceInfo | null>(null);
  const [workingDays, setWorkingDays] = useState(0);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedBackup, setSelectedBackup] = useState("");
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [teamConflict, setTeamConflict] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [selfEmployeeId, setSelfEmployeeId] = useState("");
  const [employeeGender, setEmployeeGender] = useState<string | null>(null);
  const [canProxy, setCanProxy] = useState(false);
  const [proxyMode, setProxyMode] = useState(false);
  const [targetEmployeeId, setTargetEmployeeId] = useState("");
  const [tenants, setTenants] = useState<{ id: string; name: string }[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState<string>("");

  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const activeEmployeeId = proxyMode && targetEmployeeId ? targetEmployeeId : employeeId;

  const visibleLeaveTypes = useMemo(
    () => filterLeaveTypesByGender(leaveTypes, employeeGender),
    [leaveTypes, employeeGender]
  );

  const buildTenantQuery = (tId?: string) => {
    const id = tId ?? (isSuperAdmin ? selectedTenantId : "");
    return id ? `?tenantId=${id}` : "";
  };

  const loadFormData = useCallback(async (tId?: string) => {
    const tq = buildTenantQuery(tId);
    const typesUrl = `/api/leave/types?active=true${tq ? `&tenantId=${tId ?? selectedTenantId}` : ""}`;
    const [typesData, holidaysData, configData, empsData] = await Promise.all([
      fetch(typesUrl).then((r) => r.json()),
      fetch(`/api/leave/holidays${tq}`).then((r) => r.json()),
      fetch(`/api/leave/config${tq}`).then((r) => r.json()),
      fetch(`/api/employees?limit=500${tq ? `&tenantId=${tId ?? selectedTenantId}` : ""}`).then((r) => r.json()),
    ]);
    const types = Array.isArray(typesData) ? typesData : (typesData.leaveTypes ?? []);
    setLeaveTypes(types);
    if (holidaysData.holidays) {
      setHolidays(new Set<string>(holidaysData.holidays.map((h: any) => h.date.split("T")[0])));
    }
    if (configData.config) setWorkOnSaturday(configData.config.workOnSaturday ?? false);
    setEmployees(empsData.employees ?? []);
  }, [isSuperAdmin, selectedTenantId]);

  useEffect(() => {
    if (isSuperAdmin) {
      fetch("/api/admin/tenants")
        .then((r) => r.json())
        .then((data) => {
          const list = data.tenants || (Array.isArray(data) ? data : []);
          setTenants(list);
          const tid = session?.user?.tenantId || list[0]?.id || "";
          if (tid) setSelectedTenantId(tid);
        });
    }
  }, [isSuperAdmin, session?.user?.tenantId]);

  useEffect(() => {
    if (isSuperAdmin && !selectedTenantId) return;
    loadFormData(selectedTenantId || undefined);
    const tq = buildTenantQuery(selectedTenantId || undefined);
    fetch(`/api/leave/proxy-permission${tq}`)
      .then((r) => r.json())
      .then((d) => setCanProxy(!!d.canProxy))
      .catch(() => setCanProxy(false));
  }, [isSuperAdmin, selectedTenantId, loadFormData]);

  // Çalışanın kendi ID'sini bul
  useEffect(() => {
    if (!session?.user?.email) return;
    const tq = buildTenantQuery();
    fetch(`/api/employees?limit=500${tq ? `&tenantId=${selectedTenantId}` : ""}`).then((r) => r.json()).then((d) => {
      const me = (d.employees ?? []).find((e: any) => e.email === session.user?.email);
      if (me) {
        setSelfEmployeeId(me.id);
        if (!proxyMode) {
          setEmployeeId(me.id);
          if (me.gender) setEmployeeGender(me.gender);
        }
      }
    });
  }, [session?.user?.email, selectedTenantId, proxyMode]);

  useEffect(() => {
    if (!proxyMode || !targetEmployeeId) return;
    const target = employees.find((e) => e.id === targetEmployeeId);
    if (target) {
      setEmployeeId(target.id);
      setEmployeeGender(target.gender ?? null);
    }
  }, [proxyMode, targetEmployeeId, employees]);

  useEffect(() => {
    if (!visibleLeaveTypes.length) return;
    const defaultId = resolveDefaultLeaveTypeId(visibleLeaveTypes);
    if (defaultId && !visibleLeaveTypes.some((t) => t.id === selectedTypeId)) {
      setSelectedTypeId(defaultId);
    }
  }, [visibleLeaveTypes, selectedTypeId]);

  // Bakiye çek
  useEffect(() => {
    if (!activeEmployeeId) return;
    const tq = buildTenantQuery();
    fetch(`/api/leave/balance?employeeId=${activeEmployeeId}&year=${new Date().getFullYear()}${tq ? `&tenantId=${selectedTenantId}` : ""}`)
      .then((r) => r.json())
      .then((d) => setBalanceInfo(d));
  }, [activeEmployeeId, selectedTenantId]);

  useEffect(() => {
    if (!selectedTypeId) return;
    if (!visibleLeaveTypes.some((t) => t.id === selectedTypeId)) {
      const fallback = resolveDefaultLeaveTypeId(visibleLeaveTypes);
      if (fallback) setSelectedTypeId(fallback);
    }
  }, [visibleLeaveTypes, selectedTypeId]);

  // İş günü hesapla (frontend)
  const calcWorkingDays = useCallback((start: Date, end: Date) => {
    let count = 0;
    const cur = new Date(start);
    while (cur <= end) {
      const dow = cur.getDay();
      const ds = cur.toISOString().split("T")[0];
      if (dow !== 0 && !(dow === 6 && !workOnSaturday) && !holidays.has(ds)) count++;
      cur.setDate(cur.getDate() + 1);
    }
    return count;
  }, [holidays, workOnSaturday]);

  // Akıllı öneri
  const getSmartSuggestion = (start: Date, end: Date) => {
    const endDay = end.getDay();
    if (endDay === 5) {
      const total = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 3;
      setSuggestion(`💡 Cuma ile bitirdiniz! Hafta sonu dahil toplam ${total} günlük tatil yapabilirsiniz.`);
    } else if (start.getDay() === 4 && endDay === 5) {
      setSuggestion("💡 Perşembe-Cuma seçtiniz. Hafta sonu dahil 4 günlük tatil yapabilirsiniz!");
    } else if (start.getDay() === 1) {
      setSuggestion("💡 Pazartesi başlayarak önceki hafta sonu ile birleştirebilirsiniz!");
    } else {
      setSuggestion(null);
    }
  };

  const handleDayClick = (day: Date) => {
    if (!startDate || (startDate && endDate)) {
      setStartDate(day);
      setEndDate(null);
      setWorkingDays(0);
      setSuggestion(null);
    } else {
      if (day < startDate) {
        setStartDate(day);
        setEndDate(null);
        setWorkingDays(0);
      } else {
        setEndDate(day);
        const wd = calcWorkingDays(startDate, day);
        setWorkingDays(wd);
        getSmartSuggestion(startDate, day);
      }
    }
  };

  const remaining = balanceInfo?.remaining ?? 0;
  const afterRequest = remaining - workingDays;
  const selectedType = leaveTypes.find((t) => t.id === selectedTypeId);
  const reasonLabel = selectedType?.reasonFieldLabel || "Açıklama";
  const reasonPlaceholder = selectedType?.reasonFieldPlaceholder || "İzin talebinizle ilgili ek bilgi…";
  const reasonRequired = selectedType?.reasonFieldRequired ?? false;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate || !selectedTypeId) {
      setError("Lütfen izin türü ve tarih aralığı seçin.");
      return;
    }
    if (proxyMode && !targetEmployeeId) {
      setError("Lütfen izin talebinin oluşturulacağı personeli seçin.");
      return;
    }
    if (reasonRequired && !reason.trim()) {
      setError(`${reasonLabel} alanı zorunludur.`);
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        leaveTypeId: selectedTypeId,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        reason,
        suggestedBackupId: selectedBackup || undefined,
      };
      if (proxyMode && targetEmployeeId) {
        payload.targetEmployeeId = targetEmployeeId;
      }
      if (isSuperAdmin && selectedTenantId) {
        payload.tenantId = selectedTenantId;
      }
      const res = await fetch("/api/leave/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Bir hata oluştu.");
        setTeamConflict(data.conflictInfo ?? null);
      } else {
        router.push(`/panel/leave/request/${data.request.id}?success=1`);
      }
    } catch {
      setError("Bağlantı hatası. Lütfen tekrar deneyin.");
    } finally {
      setSubmitting(false);
    }
  };

  const monthName = new Date(calYear, calMonth).toLocaleString("tr-TR", { month: "long", year: "numeric" });

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Başlık */}
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="p-2 rounded-xl hover:bg-slate-100 transition-colors text-slate-500">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-indigo-600" />
            Yeni İzin Talebi
          </h1>
          <p className="text-slate-500 text-sm">Tarih seçimi yaparak izin talebinizi oluşturun</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        {(isSuperAdmin || canProxy) && (
          <div className="mb-6 bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
            {isSuperAdmin && tenants.length > 0 && (
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 block">Şirket</label>
                <TenantSelector
                  variant="light"
                  tenants={tenants}
                  selectedTenantId={selectedTenantId || null}
                  onSelect={(id) => {
                    setSelectedTenantId(id || "");
                    setTargetEmployeeId("");
                    setProxyMode(false);
                  }}
                  showAllOption={false}
                  placeholder="Şirket seçin…"
                />
              </div>
            )}
            {canProxy && (
              <>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={proxyMode}
                    onChange={(e) => {
                      setProxyMode(e.target.checked);
                      if (!e.target.checked) {
                        setTargetEmployeeId("");
                        if (selfEmployeeId) setEmployeeId(selfEmployeeId);
                      }
                    }}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                  />
                  <span className="text-sm font-semibold text-slate-700">Başkası adına izin talebi oluştur</span>
                </label>
                {proxyMode && (
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 block">Personel</label>
                    <select
                      value={targetEmployeeId}
                      onChange={(e) => setTargetEmployeeId(e.target.value)}
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                    >
                      <option value="">Personel seçin…</option>
                      {employees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.firstName} {emp.lastName}{emp.department ? ` (${emp.department})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </>
            )}
          </div>
        )}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sol: Form */}
          <div className="lg:col-span-1 space-y-4">
            {/* İzin Türü */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 block">İzin Türü</label>
              <div className="space-y-2">
                {visibleLeaveTypes.map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setSelectedTypeId(type.id)}
                    className={clsx(
                      "w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl border transition-all text-left",
                      selectedTypeId === type.id
                        ? "border-indigo-500 bg-indigo-50 shadow-sm"
                        : "border-slate-200 hover:border-slate-300"
                    )}
                  >
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: type.color }} />
                    <span className="flex-1 font-semibold text-sm text-slate-800">{type.name}</span>
                    {selectedTypeId === type.id && <CheckCircle2 className="w-4 h-4 text-indigo-600" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Dinamik Bakiye Paneli */}
            {balanceInfo && selectedTypeId && leaveTypes.find(t => t.id === selectedTypeId)?.code === "ANNUAL_PAID" && (
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 block">İzin Bakiyesi</label>
                <div className="space-y-2.5">
                  {[
                    { label: "Mevcut İzin", value: remaining, color: "text-indigo-700" },
                    { label: "Hafta Sonu Hariç", value: `-${workingDays}`, color: "text-red-500" },
                    { label: "Kalan İzin", value: afterRequest, color: afterRequest < 0 ? "text-red-600 font-black" : "text-emerald-600 font-black" },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between text-sm py-1.5 border-b border-slate-50 last:border-0">
                      <span className="text-slate-500">{row.label}</span>
                      <span className={clsx("font-bold", row.color)}>{row.value} gün</span>
                    </div>
                  ))}
                </div>
                {afterRequest < 0 && (
                  <div className="mt-3 p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    Yeterli bakiyeniz bulunmamaktadır!
                  </div>
                )}
              </div>
            )}

            {/* Açıklama */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 block">
                {reasonLabel}{reasonRequired ? " *" : " (İsteğe Bağlı)"}
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                placeholder={reasonPlaceholder}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-800 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Yedek Personel */}
            {employees.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 block flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" /> Yedek Personel Önerisi
                </label>
                <select
                  value={selectedBackup}
                  onChange={(e) => setSelectedBackup(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                >
                  <option value="">— Öneri yok —</option>
                  {employees.filter((e) => e.id !== activeEmployeeId).map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}{emp.department ? ` (${emp.department})` : ""}</option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400 mt-2">HR tarafından onaylanacaktır.</p>
              </div>
            )}
          </div>

          {/* Sağ: Takvim */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
              {/* Takvim Başlık */}
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-base font-bold text-slate-800 capitalize">{monthName}</h2>
                <div className="flex gap-1">
                  <button type="button" onClick={() => { if (calMonth === 0) { setCalMonth(11); setCalYear(y => y - 1); } else setCalMonth(m => m - 1); }} className="p-2 rounded-lg hover:bg-slate-100 transition-colors text-slate-500"><ChevronLeft className="w-4 h-4" /></button>
                  <button type="button" onClick={() => { if (calMonth === 11) { setCalMonth(0); setCalYear(y => y + 1); } else setCalMonth(m => m + 1); }} className="p-2 rounded-lg hover:bg-slate-100 transition-colors text-slate-500"><ChevronRight className="w-4 h-4" /></button>
                </div>
              </div>

              <Calendar month={calMonth} year={calYear} startDate={startDate} endDate={endDate} holidays={holidays} onDayClick={handleDayClick} workOnSaturday={workOnSaturday} />

              {/* Legend */}
              <div className="flex items-center gap-4 mt-4 pt-4 border-t border-slate-50 flex-wrap text-[11px] text-slate-400">
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-indigo-600" />Seçili</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-indigo-100" />Aralık</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-red-50 border border-red-200" />Resmi Tatil</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm ring-2 ring-indigo-400" />Bugün</span>
              </div>
            </div>

            {/* Seçim Özeti */}
            {startDate && (
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <h3 className="text-sm font-bold text-slate-700 mb-3">Seçim Özeti</h3>
                <div className="grid grid-cols-3 gap-3">
                  <div className="text-center p-3 bg-indigo-50 rounded-xl">
                    <p className="text-xs text-indigo-500 font-semibold mb-1">Başlangıç</p>
                    <p className="text-sm font-black text-indigo-800">{startDate.toLocaleDateString("tr-TR")}</p>
                  </div>
                  <div className="text-center p-3 bg-indigo-50 rounded-xl">
                    <p className="text-xs text-indigo-500 font-semibold mb-1">Bitiş</p>
                    <p className="text-sm font-black text-indigo-800">{endDate ? endDate.toLocaleDateString("tr-TR") : "—"}</p>
                  </div>
                  <div className="text-center p-3 bg-emerald-50 rounded-xl">
                    <p className="text-xs text-emerald-500 font-semibold mb-1">İş Günü</p>
                    <p className="text-2xl font-black text-emerald-700">{workingDays}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Akıllı Öneri */}
            {suggestion && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
                <Lightbulb className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-sm text-amber-800 font-medium">{suggestion}</p>
              </div>
            )}

            {/* Ekip Çakışma Uyarısı */}
            {teamConflict && (
              <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-orange-800">Ekip Çakışması</p>
                  <p className="text-xs text-orange-600 mt-0.5">Aynı tarihlerde ekibinizden <strong>{teamConflict.count} kişi</strong> ({teamConflict.employees?.join(", ")}) izinli.</p>
                </div>
              </div>
            )}

            {/* Hata */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
                <X className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <p className="text-sm text-red-800 font-medium">{error}</p>
              </div>
            )}

            {/* Gönder Butonu */}
            <button
              type="submit"
              disabled={submitting || !startDate || !endDate || !selectedTypeId || workingDays === 0}
              className={clsx(
                "w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-base transition-all shadow-md",
                submitting || !startDate || !endDate || !selectedTypeId || workingDays === 0
                  ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                  : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200"
              )}
            >
              {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              {submitting ? "Gönderiliyor..." : "İzin Talebini Gönder"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
