import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const role = session.user.role;
    const tenantId = session.user.tenantId;

    const hasPermission = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(role);
    if (!hasPermission) {
      return NextResponse.json({ error: "Bu sayfaya erişim yetkiniz yok." }, { status: 403 });
    }

    let tenants;

    if (role === "SUPER_ADMIN") {
      tenants = await prisma.tenant.findMany({
        include: {
          leaveConfigs: true
        },
        orderBy: { name: "asc" }
      });
    } else {
      tenants = await prisma.tenant.findMany({
        where: { id: tenantId! },
        include: {
          leaveConfigs: true
        }
      });
    }

    // Format data for the data grid
    const data = tenants.map(tenant => {
      const config = tenant.leaveConfigs;
      return {
        id: tenant.id, // Tenant ID used as row ID
        tenantName: tenant.name,
        leaveConfigId: config?.id || null,
        workOnSaturday: config?.workOnSaturday ?? false,
        maxTeamAbsencePercent: config?.maxTeamAbsencePercent ?? 30,
        backupRequired: config?.backupRequired ?? false,
        allowEmployeeBackupSuggest: config?.allowEmployeeBackupSuggest ?? true,
        notifyBackupBeforeApproval: config?.notifyBackupBeforeApproval ?? true,
        emailApprovalEnabled: config?.emailApprovalEnabled ?? true,
        approvalExpiryHours: config?.approvalExpiryHours ?? 48,
        allowPastLeaveCancellation: config?.allowPastLeaveCancellation ?? false,
        pastMonthLock: config?.pastMonthLock ?? true,
      };
    });

    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error fetching leave configs:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const role = session.user.role;
    const userTenantId = session.user.tenantId;

    const hasPermission = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(role);
    if (!hasPermission) {
      return NextResponse.json({ error: "Bu işlemi yapmaya yetkiniz yok" }, { status: 403 });
    }

    const body = await req.json();
    const { 
      tenantId, 
      workOnSaturday, 
      maxTeamAbsencePercent, 
      backupRequired, 
      allowEmployeeBackupSuggest, 
      notifyBackupBeforeApproval, 
      emailApprovalEnabled, 
      approvalExpiryHours, 
      allowPastLeaveCancellation, 
      pastMonthLock 
    } = body;

    // Permissions check
    if (role !== "SUPER_ADMIN" && tenantId !== userTenantId) {
      return NextResponse.json({ error: "Başka bir şirketin ayarlarını değiştiremezsiniz" }, { status: 403 });
    }

    const updatedConfig = await prisma.leaveConfig.upsert({
      where: { tenantId: tenantId },
      update: {
        workOnSaturday,
        maxTeamAbsencePercent,
        backupRequired,
        allowEmployeeBackupSuggest,
        notifyBackupBeforeApproval,
        emailApprovalEnabled,
        approvalExpiryHours,
        allowPastLeaveCancellation,
        pastMonthLock
      },
      create: {
        tenantId,
        workOnSaturday: workOnSaturday ?? false,
        maxTeamAbsencePercent: maxTeamAbsencePercent ?? 30,
        backupRequired: backupRequired ?? false,
        allowEmployeeBackupSuggest: allowEmployeeBackupSuggest ?? true,
        notifyBackupBeforeApproval: notifyBackupBeforeApproval ?? true,
        emailApprovalEnabled: emailApprovalEnabled ?? true,
        approvalExpiryHours: approvalExpiryHours ?? 48,
        allowPastLeaveCancellation: allowPastLeaveCancellation ?? false,
        pastMonthLock: pastMonthLock ?? true
      }
    });

    return NextResponse.json({ success: true, config: updatedConfig });
  } catch (error) {
    console.error("Error updating leave config:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
