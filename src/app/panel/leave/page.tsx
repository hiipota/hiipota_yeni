import React from "react";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth"; // Correct auth path
import { prisma } from "@/lib/prisma";
import LeaveOverviewCards from "./components/LeaveOverviewCards";
import LeaveManagementClient from "./LeaveManagementClient";

export default async function LeaveManagementPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return <div>Lütfen giriş yapın.</div>;

  const user = session.user as any;
  const tenantId = user.tenantId;
  const employeeId = user.employeeId; // CORRECT: It must be user.employeeId
  const role = user.role;

  let annualLeaveBalance = 0;
  let annualLeaveTotal = 0;
  let pendingRequestsCount = 0;
  let upcomingTeamLeaves: any[] = [];

  if (employeeId) {
    // 1. Kalan Yıllık İzin Bakiyesi
    const balance = await prisma.leaveBalance.findFirst({
      where: { 
        tenantId, 
        employeeId, 
        leaveTypeCode: "ANNUAL_PAID",
        year: new Date().getFullYear()
      }
    });

    if (balance) {
      annualLeaveTotal = balance.entitledDays + balance.carriedOverDays;
      annualLeaveBalance = annualLeaveTotal - balance.usedDays;
    }

    // 2. Bekleyen Taleplerim
    pendingRequestsCount = await prisma.leaveRequest.count({
      where: { 
        tenantId, 
        employeeId, 
        status: "PENDING"
      }
    });

    // 3. Yaklaşan Ekip İzinleri
    const emp = await prisma.employee.findUnique({
      where: { id: employeeId },
      select: { departmentId: true }
    });

    if (emp?.departmentId) {
      const upcoming = await prisma.leaveRequest.findMany({
        where: {
          tenantId,
          status: "APPROVED",
          startDate: { gte: new Date() },
          employee: { departmentId: emp.departmentId }
        },
        include: { employee: true },
        orderBy: { startDate: "asc" },
        take: 5
      });

      upcomingTeamLeaves = upcoming.map(r => {
        const name = `${r.employee.firstName} ${r.employee.lastName}`;
        const initials = `${r.employee.firstName.charAt(0)}${r.employee.lastName.charAt(0)}`.toUpperCase();
        return {
          id: r.id,
          name,
          initials,
          startDate: r.startDate.toISOString(),
          endDate: r.endDate.toISOString()
        };
      });
    }
  }

  return (
    <div className="flex flex-col h-screen bg-slate-50 dark:bg-slate-950 p-6 overflow-hidden custom-scrollbar">
      {/* Sayfa Başlığı */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-white tracking-tight">İzin Yönetimi</h1>
        <p className="text-sm text-slate-500 mt-1">İzin taleplerinizi, bakiye bilgilerinizi ve onay süreçlerini takip edin.</p>
      </div>

      {/* Özet Kutuları */}
      <LeaveOverviewCards 
        annualLeaveBalance={annualLeaveBalance}
        annualLeaveTotal={annualLeaveTotal}
        pendingRequestsCount={pendingRequestsCount}
        upcomingTeamLeaves={upcomingTeamLeaves}
        role={role}
      />

      {/* Eski Client Component'in kapsayıcısı */}
      <div className="flex-1 overflow-hidden rounded-[2rem] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm relative">
        <LeaveManagementClient />
      </div>
    </div>
  );
}
