import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { resolveTenantId, canManageLeave } from "@/lib/leave-auth";

const DEFAULT_TYPES = [
  { code: 'ANNUAL_PAID', name: 'Yıllık İzin', isPaid: true, deductsFromBalance: true, isLegalLocked: true },
  { code: 'EXCUSE', name: 'Mazeret İzni', isPaid: true, deductsFromBalance: false, isLegalLocked: false },
  { code: 'SICK', name: 'Hastalık İzni', isPaid: true, deductsFromBalance: false, isLegalLocked: false },
  { code: 'BEREAVEMENT', name: 'Ölüm İzni', isPaid: true, deductsFromBalance: false, isLegalLocked: true },
  { code: 'MATERNITY', name: 'Doğum İzni (Anne)', isPaid: true, deductsFromBalance: false, isLegalLocked: true, gender: 'FEMALE' },
  { code: 'MARRIAGE', name: 'Evlilik İzni', isPaid: true, deductsFromBalance: false, isLegalLocked: true }
];

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const tenantId = resolveTenantId(session, req);
    if (!tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    let types = await prisma.leaveType.findMany({
      where: { tenantId, status: { not: "DELETED" } },
      orderBy: { createdAt: "asc" }
    });

    if (types.length === 0) {
      // Auto-seed
      await Promise.all(DEFAULT_TYPES.map(t => 
        prisma.leaveType.create({
          data: {
            tenantId,
            ...t,
            color: "#4f46e5",
            status: "ACTIVE",
            requiresApproval: true
          }
        })
      ));
      types = await prisma.leaveType.findMany({
        where: { tenantId, status: { not: "DELETED" } },
        orderBy: { createdAt: "asc" }
      });
    }
    
    return NextResponse.json(types);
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
        minNoticeDays: body.minNoticeDays || 1,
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
      // Pasifleştir
      const type = await prisma.leaveType.update({
        where: { id },
        data: { isActive: false, status: "DEACTIVATED" }
      });
      return NextResponse.json({ message: "Kullanımda olduğu için pasifleştirildi", type });
    } else {
      // Tamamen sil
      await prisma.leaveType.delete({ where: { id } });
      return NextResponse.json({ message: "Silindi" });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
