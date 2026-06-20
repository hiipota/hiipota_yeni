import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveTenantId, canManageLeave } from "@/lib/leave-auth";
import { LEAVE_TYPE_CATALOG } from "@/lib/leave-type-catalog";
import { ensureTenantLeaveTypes } from "@/lib/seed-leave";

const SORT_ORDER = Object.fromEntries(
  LEAVE_TYPE_CATALOG.map((e) => [e.code, e.sortOrder])
);

function sortLeaveTypes<T extends { code: string; name: string }>(types: T[]): T[] {
  return [...types].sort((a, b) => {
    const ao = SORT_ORDER[a.code] ?? 999;
    const bo = SORT_ORDER[b.code] ?? 999;
    if (ao !== bo) return ao - bo;
    return a.name.localeCompare(b.name, "tr");
  });
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const tenantId = resolveTenantId(session, req);
    if (!tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const activeOnly = req.nextUrl.searchParams.get("active") === "true";

    await ensureTenantLeaveTypes(tenantId);

    const where: Record<string, unknown> = {
      tenantId,
      status: { not: "DELETED" },
    };
    if (activeOnly) {
      where.isActive = true;
      where.status = "ACTIVE";
    }

    const types = sortLeaveTypes(
      await prisma.leaveType.findMany({ where, orderBy: { name: "asc" } })
    );

    return NextResponse.json({ leaveTypes: types });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const tenantId = resolveTenantId(session, req);
    if (!tenantId || !canManageLeave(session)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const type = await prisma.leaveType.create({
      data: {
        tenantId,
        name: body.name,
        code: body.code,
        isPaid: body.isPaid ?? true,
        deductsFromBalance: body.deductsFromBalance ?? true,
        countsWeekends: body.countsWeekends ?? false,
        requiresApproval: body.requiresApproval ?? true,
        allowHalfDay: body.allowHalfDay ?? false,
        color: body.color || "#4f46e5",
        maxDaysPerYear: body.maxDaysPerYear || null,
        minNoticeDays: body.minNoticeDays ?? 0,
        enforceMinNotice: body.enforceMinNotice ?? false,
        reasonFieldLabel: body.reasonFieldLabel || "Açıklama",
        reasonFieldPlaceholder: body.reasonFieldPlaceholder || null,
        reasonFieldRequired: body.reasonFieldRequired ?? true,
        gender: body.gender || null,
        status: "ACTIVE",
        isCustom: true
      }
    });
    return NextResponse.json(type);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const tenantId = resolveTenantId(session, req);
    if (!tenantId || !canManageLeave(session)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { id, ...data } = body;

    const existing = await prisma.leaveType.findFirst({ where: { id, tenantId } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    if (existing.isLegalLocked && data.code && data.code !== existing.code) {
      return NextResponse.json({ error: "Yasal kilitli türde kod değiştirilemez." }, { status: 400 });
    }

    const type = await prisma.leaveType.update({
      where: { id },
      data: {
        name: data.name,
        code: data.code,
        isPaid: data.isPaid,
        deductsFromBalance: data.deductsFromBalance,
        countsWeekends: data.countsWeekends,
        requiresApproval: data.requiresApproval,
        allowHalfDay: data.allowHalfDay,
        color: data.color,
        maxDaysPerYear: data.maxDaysPerYear,
        minNoticeDays: data.minNoticeDays,
        enforceMinNotice: data.enforceMinNotice,
        reasonFieldLabel: data.reasonFieldLabel,
        reasonFieldPlaceholder: data.reasonFieldPlaceholder,
        reasonFieldRequired: data.reasonFieldRequired,
        gender: data.gender,
        isActive: data.isActive
      }
    });
    return NextResponse.json(type);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const tenantId = resolveTenantId(session, req);
    if (!tenantId || !canManageLeave(session)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const url = new URL(req.url);
    const id = url.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    const existing = await prisma.leaveType.findFirst({ where: { id, tenantId } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    if (existing.isLegalLocked) {
      return NextResponse.json({ error: "Yasal kilitli tür silinemez." }, { status: 400 });
    }

    const usageCount = await prisma.leaveRequest.count({ where: { leaveTypeId: id } });
    if (usageCount > 0) {
      const type = await prisma.leaveType.update({
        where: { id },
        data: { isActive: false, status: "DEACTIVATED" }
      });
      return NextResponse.json({ message: "Kullanımda olduğu için pasifleştirildi", type });
    } else {
      await prisma.leaveType.delete({ where: { id } });
      return NextResponse.json({ message: "Silindi" });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
