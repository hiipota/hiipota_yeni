import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { resolveTenantId, canManageLeave } from "@/lib/leave-auth";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const tenantId = resolveTenantId(session, req);
    if (!tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    let config = await prisma.leaveConfig.findUnique({
      where: { tenantId }
    });

    if (!config) {
      config = await prisma.leaveConfig.create({
        data: { tenantId }
      });
    }

    return NextResponse.json(config);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const tenantId = resolveTenantId(session, req);
    if (!tenantId || !canManageLeave(session)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    
    const config = await prisma.leaveConfig.upsert({
      where: { tenantId },
      update: {
        workOnSaturday: body.workOnSaturday,
        maxTeamAbsencePercent: body.maxTeamAbsencePercent,
        backupRequired: body.backupRequired,
        allowEmployeeBackupSuggest: body.allowEmployeeBackupSuggest,
        notifyBackupBeforeApproval: body.notifyBackupBeforeApproval,
        emailApprovalEnabled: body.emailApprovalEnabled,
        approvalExpiryHours: body.approvalExpiryHours,
        allowPastLeaveCancellation: body.allowPastLeaveCancellation,
        pastMonthLock: body.pastMonthLock,
      },
      create: {
        tenantId,
        workOnSaturday: body.workOnSaturday ?? false,
        maxTeamAbsencePercent: body.maxTeamAbsencePercent ?? 30,
        backupRequired: body.backupRequired ?? false,
        allowEmployeeBackupSuggest: body.allowEmployeeBackupSuggest ?? true,
        notifyBackupBeforeApproval: body.notifyBackupBeforeApproval ?? true,
        emailApprovalEnabled: body.emailApprovalEnabled ?? true,
        approvalExpiryHours: body.approvalExpiryHours ?? 48,
        allowPastLeaveCancellation: body.allowPastLeaveCancellation ?? false,
        pastMonthLock: body.pastMonthLock ?? true,
      }
    });

    return NextResponse.json(config);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
