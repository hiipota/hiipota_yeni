"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  CalendarDays, CheckCircle2, XCircle, Clock, ChevronLeft,
  AlertTriangle, Users, Loader2, MessageSquare, Shield
} from "lucide-react";
import { clsx } from "clsx";

interface LeaveRequest {
  id: string;
  status: string;
  startDate: string;
  endDate: string;
  workingDays: number;
  reason: string | null;
  rejectionReason: string | null;
  overrideReason: string | null;
  isOverride: boolean;
  smartSuggestion: string | null;
  conflictInfo: string | null;
  leaveType: { name: string; color: string; code: string };
  employee: { firstName: string; lastName: string; department: string | null };
  approvals: { id: string; approverOrder: number; status: string; note: string | null; isWinner: boolean; decidedAt: string | null; approver: { firstName: string; lastName: string } }[];
  backupAssignment: { backup: { firstName: string; lastName: string; email: string }; confirmedByHR: boolean } | null;
}

const STATUS_MAP: Record<string, { label: string; color: string; icon: any }> = {
  PENDING: { label: "Onay Bekleniyor", color: "bg-amber-100 text-amber-700", icon: Clock },
  APPROVED: { label: "Onaylandı", color: "bg-emerald-100 text-emerald-700", icon: CheckCircle2 },
  OVERRIDE_APPROVED: { label: "Onaylandı (Override)", color: "bg-emerald-100 text-emerald-700", icon: CheckCircle2 },
  REJECTED: { label: "Reddedildi", color: "bg-red-100 text-red-700", icon: XCircle },
  CANCELLED: { label: "İptal Edildi", color: "bg-slate-100 text-slate-500", icon: XCircle },
};

const APPROVAL_STATUS_MAP: Record<string, { label: string; color: string }> = {
  PENDING: { label: "Bekliyor", color: "bg-amber-100 text-amber-700" },
  APPROVED: { label: "Onayladı", color: "bg-emerald-100 text-emerald-700" },
  REJECTED: { label: "Reddetti", color: "bg-red-100 text-red-700" },
  LOCKED: { label: "Kilitlendi", color: "bg-slate-100 text-slate-400" },
};

export default function LeaveRequestDetailPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const id = params?.id as string;

  const [request, setRequest] = useState<LeaveRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [showOverride, setShowOverride] = useState(false);
  const [overrideReason, setOverrideReason] = useState("");
  const [overrideAction, setOverrideAction] = useState<"OVERRIDE_APPROVE" | "OVERRIDE_REJECT" | null>(null);
  const [processing, setProcessing] = useState(false);
  const [successMsg, setSuccessMsg] = useState(searchParams?.get("success") === "1" ? "İzin talebiniz başarıyla oluşturuldu ve onaylayıcılara bildirim gönderildi." : "");

  const isManager = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session?.user?.role ?? "");

  useEffect(() => {
    if (!id) return;
    fetch(`/api/leave/requests/${id}`)
      .then((r) => r.json())
      .then((d) => { setRequest(d.request); setLoading(false); })
      .catch(() => setLoading(false));
  }, [id]);

  const handleCancel = async () => {
    if (!confirm("İzin talebini iptal etmek istediğinize emin misiniz?")) return;
    setCancelling(true);
    const res = await fetch(`/api/leave/requests/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "CANCEL" }) });
    if (res.ok) {
      const data = await res.json();
      router.push("/panel/leave");
    }
    setCancelling(false);
  };

  const handleOverride = async () => {
    if (!overrideAction || !overrideReason.trim()) return;
    setProcessing(true);
    const res = await fetch(`/api/leave/requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: overrideAction, reason: overrideReason }),
    });
    if (res.ok) {
      setShowOverride(false);
      // Sayfayı yenile
      const d = await fetch(`/api/leave/requests/${id}`).then((r) => r.json());
      setRequest(d.request);
    }
    setProcessing(false);
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
    </div>
  );

  if (!request) return (
    <div className="text-center py-16">
      <p className="text-slate-500">Talep bulunamadı.</p>
      <button onClick={() => router.push("/panel/leave")} className="mt-4 text-indigo-600 font-semibold hover:underline">← İzin Listesine Dön</button>
    </div>
  );

  const status = STATUS_MAP[request.status] ?? STATUS_MAP.PENDING;
  const StatusIcon = status.icon;
  const conflictInfo = request.conflictInfo ? JSON.parse(request.conflictInfo) : null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Başlık */}
      <div className="flex items-center gap-3">
        <button onClick={() => router.push("/panel/leave")} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2.5">
            <CalendarDays className="w-5 h-5 text-indigo-600" />
            İzin Talebi Detayı
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">{id}</p>
        </div>
        <span className={clsx("inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold", status.color)}>
          <StatusIcon className="w-4 h-4" />
          {status.label}
        </span>
      </div>

      {/* Başarı Mesajı */}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <p className="text-sm text-emerald-800 font-medium">{successMsg}</p>
        </div>
      )}

      {/* Ana Kart */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="h-2" style={{ backgroundColor: request.leaveType.color }} />
        <div className="p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: request.leaveType.color + "20" }}>
              <CalendarDays className="w-5 h-5" style={{ color: request.leaveType.color }} />
            </div>
            <div>
              <h2 className="font-black text-slate-900">{request.leaveType.name}</h2>
              <p className="text-xs text-slate-400">{request.employee.firstName} {request.employee.lastName} · {request.employee.department ?? "Departman belirtilmedi"}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-5">
            <div className="text-center p-3 bg-slate-50 rounded-xl">
              <p className="text-xs text-slate-400 font-semibold mb-1">Başlangıç</p>
              <p className="text-sm font-black text-slate-800">{new Date(request.startDate).toLocaleDateString("tr-TR", { day: "2-digit", month: "long" })}</p>
            </div>
            <div className="text-center p-3 bg-slate-50 rounded-xl">
              <p className="text-xs text-slate-400 font-semibold mb-1">Bitiş</p>
              <p className="text-sm font-black text-slate-800">{new Date(request.endDate).toLocaleDateString("tr-TR", { day: "2-digit", month: "long" })}</p>
            </div>
            <div className="text-center p-3 bg-indigo-50 rounded-xl">
              <p className="text-xs text-indigo-500 font-semibold mb-1">İş Günü</p>
              <p className="text-2xl font-black text-indigo-700">{request.workingDays}</p>
            </div>
          </div>

          {request.reason && (
            <div className="p-3.5 bg-slate-50 rounded-xl flex items-start gap-2.5 mb-4">
              <MessageSquare className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <p className="text-sm text-slate-600">{request.reason}</p>
            </div>
          )}

          {request.rejectionReason && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 mb-4">
              <XCircle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-bold text-red-700 mb-0.5">Red Gerekçesi</p>
                <p className="text-sm text-red-600">{request.rejectionReason}</p>
              </div>
            </div>
          )}

          {request.isOverride && request.overrideReason && (
            <div className="p-3.5 bg-purple-50 border border-purple-200 rounded-xl flex items-start gap-2.5 mb-4">
              <Shield className="w-4 h-4 text-purple-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-bold text-purple-700 mb-0.5">HR Override Gerekçesi</p>
                <p className="text-sm text-purple-600">{request.overrideReason}</p>
              </div>
            </div>
          )}

          {conflictInfo && conflictInfo.count > 0 && (
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 mb-4">
              <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
              <p className="text-sm text-amber-800">Aynı tarihte ekibinizden <strong>{conflictInfo.count} kişi</strong> izinliydi.</p>
            </div>
          )}
        </div>
      </div>

      {/* Onay Akışı */}
      {request.approvals.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <h3 className="text-sm font-bold text-slate-700 mb-4 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-slate-400" />
            Onay Akışı
          </h3>
          <div className="space-y-3">
            {request.approvals.map((approval) => {
              const apvStatus = APPROVAL_STATUS_MAP[approval.status];
              return (
                <div key={approval.id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
                  <div className="w-7 h-7 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600 shrink-0">
                    {approval.approverOrder}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-slate-800">{approval.approver.firstName} {approval.approver.lastName}</p>
                    {approval.note && <p className="text-xs text-slate-500 mt-0.5">"{approval.note}"</p>}
                    {approval.decidedAt && <p className="text-[11px] text-slate-400 mt-0.5">{new Date(approval.decidedAt).toLocaleString("tr-TR")}</p>}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {approval.isWinner && <span className="text-[10px] bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded-full font-bold">İlk Karar</span>}
                    <span className={clsx("text-[11px] font-bold px-2 py-1 rounded-full", apvStatus.color)}>{apvStatus.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Yedek Personel */}
      {request.backupAssignment && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <h3 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-400" />
            Yedek Personel
          </h3>
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
            <p className="font-semibold text-slate-800">{request.backupAssignment.backup.firstName} {request.backupAssignment.backup.lastName}</p>
            <span className={clsx("text-[11px] font-bold px-2 py-1 rounded-full", request.backupAssignment.confirmedByHR ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700")}>
              {request.backupAssignment.confirmedByHR ? "HR Onayladı" : "HR Onayı Bekleniyor"}
            </span>
          </div>
        </div>
      )}

      {/* Aksiyonlar */}
      <div className="flex gap-3 flex-wrap">
        {request.status === "PENDING" && !isManager && (
          <button onClick={handleCancel} disabled={cancelling} className="flex items-center gap-2 px-4 py-2.5 border border-red-200 text-red-600 rounded-xl font-medium text-sm hover:bg-red-50 transition-colors">
            {cancelling ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
            Talebi İptal Et
          </button>
        )}

        {isManager && request.status === "PENDING" && (
          <>
            <button onClick={() => { setOverrideAction("OVERRIDE_APPROVE"); setShowOverride(true); }} className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-medium text-sm transition-colors">
              <Shield className="w-4 h-4" /> Override Onayla
            </button>
            <button onClick={() => { setOverrideAction("OVERRIDE_REJECT"); setShowOverride(true); }} className="flex items-center gap-2 px-4 py-2.5 border border-red-200 text-red-600 rounded-xl font-medium text-sm hover:bg-red-50 transition-colors">
              <XCircle className="w-4 h-4" /> Override Reddet
            </button>
          </>
        )}
      </div>

      {/* Override Modal */}
      {showOverride && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="text-lg font-black text-slate-900 mb-2">HR Override — {overrideAction === "OVERRIDE_APPROVE" ? "Onayla" : "Reddet"}</h3>
            <p className="text-sm text-slate-500 mb-4">Bu işlem denetim kayıtlarına geçecektir. Gerekçe zorunludur.</p>
            <textarea
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              rows={4}
              placeholder="Override gerekçesini açıklayın..."
              className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-4"
            />
            <div className="flex gap-2">
              <button onClick={() => setShowOverride(false)} className="flex-1 py-2.5 border border-slate-200 rounded-xl font-semibold text-sm hover:bg-slate-50">İptal</button>
              <button onClick={handleOverride} disabled={processing || !overrideReason.trim()} className={clsx("flex-1 py-2.5 rounded-xl font-semibold text-sm text-white transition-colors", overrideAction === "OVERRIDE_APPROVE" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-red-600 hover:bg-red-700", "disabled:opacity-50")}>
                {processing ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : (overrideAction === "OVERRIDE_APPROVE" ? "Onayla" : "Reddet")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
