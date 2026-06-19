"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Clock, 
  Hourglass, 
  CheckCircle, 
  AlertTriangle, 
  Settings, 
  ChevronRight, 
  FileText,
  Loader2
} from "lucide-react";
import { clsx } from "clsx";

export default function OvertimeDashboard() {
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<any[]>([]);
  const YEARLY_LIMIT = 270;
  const [stats, setStats] = useState({
    totalHours: 0,
    yearlyLimit: 270,
    usedPercentage: 0,
    pendingApprovals: 0
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/overtime/pre-approval").then(r => r.json()),
      fetch("/api/overtime/reports?type=summary").then(r => r.json())
    ]).then(([reqData, reportData]) => {
      if (reqData.requests) setRequests(reqData.requests);
      
      let total = 0;
      if (reportData.reports) {
        total = reportData.reports.reduce((acc: number, curr: any) => acc + (curr.totalHours || 0), 0);
      }
      
      const usedPct = Math.min(100, Math.round((total / 270) * 100));
      
      setStats({
        totalHours: total,
        yearlyLimit: 270,
        usedPercentage: usedPct,
        pendingApprovals: reqData.requests ? reqData.requests.filter((r: any) => r.status === "PENDING").length : 0
      });
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-slate-300" />
      </div>
    );
  }

  const remainingLimit = Math.max(0, 270 - stats.totalHours);

  return (
    <div className="space-y-8 pb-12">
      {/* Başlık ve Açıklama */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Fazla mesai</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Mesai talepleri, gerçekleşmeler ve yasal limit takibi</p>
        </div>
        <div className="flex items-center gap-3">
          <Link 
            href="/panel/overtime/reports" 
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:border-white/10 dark:hover:bg-slate-800 transition-colors"
          >
            Raporlar
          </Link>
          <Link 
            href="/panel/overtime/settings" 
            className="p-2 text-slate-500 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:text-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:border-white/10 dark:hover:bg-slate-800 transition-colors"
          >
            <Settings className="w-5 h-5" />
          </Link>
          <Link 
            href="/panel/overtime/request" 
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition-colors"
          >
            Yeni talep
          </Link>
        </div>
      </div>

      {/* Özet Kutuları */}
      <div className="grid gap-4 sm:grid-cols-3">
        {/* Yasal Limit Kartı (Öne Çıkan) */}
        <div className="sm:col-span-3 rounded-2xl border border-slate-150 dark:border-white/10 p-6 bg-white dark:bg-slate-900">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-sm font-medium text-slate-500 dark:text-slate-400">Yıllık yasal limit</h2>
              <div className="text-3xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
                {stats.totalHours} <span className="text-lg text-slate-400 font-medium">/ 270 saat</span>
              </div>
            </div>
            <div className={clsx(
              "rounded-md px-2 py-0.5 text-[11px] font-medium",
              stats.usedPercentage >= 90 ? "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300" : 
              stats.usedPercentage >= 75 ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" : 
              "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300"
            )}>
              %{stats.usedPercentage}
            </div>
          </div>
          <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div 
              className={clsx(
                "h-full rounded-full transition-all duration-500", 
                stats.usedPercentage >= 90 ? "bg-red-500" : 
                stats.usedPercentage >= 75 ? "bg-amber-500" : 
                "bg-green-500"
              )} 
              style={{ width: `${stats.usedPercentage}%` }} 
            />
          </div>
          {stats.usedPercentage >= 75 && (
            <p className="mt-3 text-sm text-amber-600 dark:text-amber-500 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" /> Yıllık yasal limit doluyor — yeni mesai onaylarına dikkat
            </p>
          )}
        </div>

        {/* 3 StatCard */}
        <div className="rounded-2xl border border-slate-150 dark:border-white/10 p-5 bg-white dark:bg-slate-900">
          <div className="flex flex-col gap-4">
            <div className="h-9 w-9 rounded-xl flex items-center justify-center bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm text-slate-500 dark:text-slate-400">Toplam mesai</div>
              <div className="text-3xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">{stats.totalHours} sa</div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-150 dark:border-white/10 p-5 bg-white dark:bg-slate-900">
          <div className="flex flex-col gap-4">
            <div className="h-9 w-9 rounded-xl flex items-center justify-center bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
              <Hourglass className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm text-slate-500 dark:text-slate-400">Bekleyen onay</div>
              <div className="text-3xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">{stats.pendingApprovals}</div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-150 dark:border-white/10 p-5 bg-white dark:bg-slate-900">
          <div className="flex flex-col gap-4">
            <div className="h-9 w-9 rounded-xl flex items-center justify-center bg-green-50 text-green-600 dark:bg-green-500/15 dark:text-green-300">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm text-slate-500 dark:text-slate-400">Kalan limit</div>
              <div className="text-3xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">{remainingLimit} sa</div>
            </div>
          </div>
        </div>
      </div>

      {/* Son Talepler */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">Son talepler</h2>
          <Link href="/panel/overtime/approvals" className="text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors">Tümünü gör</Link>
        </div>
        
        {requests.length === 0 ? (
          <div className="rounded-2xl border border-slate-150 dark:border-white/10 py-12 flex flex-col items-center justify-center bg-white dark:bg-slate-900">
            <FileText className="w-8 h-8 text-slate-200 dark:text-slate-700 mb-3" />
            <p className="text-sm text-slate-400 dark:text-slate-500">Henüz mesai talebi bulunmuyor</p>
          </div>
        ) : (
          <div className="space-y-2">
            {requests.slice(0, 6).map((req) => (
              <Link 
                key={req.id} 
                href="/panel/overtime/approvals" 
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-150 dark:border-white/10 px-4 py-3 hover:border-indigo-200 dark:hover:border-indigo-500/30 transition-colors bg-white dark:bg-slate-900 group"
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center text-sm font-medium dark:bg-indigo-500/15 dark:text-indigo-300 shrink-0">
                    {req.employee?.firstName?.[0] || ""}{req.employee?.lastName?.[0] || ""}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                      {req.employee?.firstName} {req.employee?.lastName}
                    </div>
                    <div className="text-sm text-slate-500 dark:text-slate-400">
                      {new Date(req.requestedDate).toLocaleDateString('tr-TR')} · {req.plannedHours} saat · {req.employee?.department || "Departman Yok"}
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className={clsx(
                    "rounded-md px-2 py-0.5 text-[11px] font-medium", 
                    req.status === 'PENDING' ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" :
                    req.status === 'APPROVED' ? "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300" :
                    "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                  )}>
                    {req.status === 'PENDING' ? 'Bekliyor' : req.status === 'APPROVED' ? 'Onaylandı' : 'Reddedildi'}
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-indigo-500 transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Mesai istatistikleri ve onaylari eklendi (Mesai = 9 olmali)