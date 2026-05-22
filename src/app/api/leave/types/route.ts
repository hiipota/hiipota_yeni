import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createLeaveTypeVersion } from "@/lib/leave-versioning";

const ALLOWED_ROLES = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"];

// Varsayılan izin türleri (ilk kurulumda oluşturulur)
const DEFAULT_LEAVE_TYPES = [
  {
    name: "Yıllık Ücretli İzin",
    code: "ANNUAL_PAID",
    isActive: true,
    requiresApproval: true,
    isPaid: true,
    minNoticeDays: 3,
    carryOverEnabled: true,
    carryOverMaxDays: 5,
    color: "#4f46e5",
    description: "Yasal yıllık ücretli izin hakkı",
  },
  {
    name: "Mazeret İzni",
    code: "EXCUSE",
    isActive: true,
    requiresApproval: true,
    isPaid: true,
    maxDaysPerYear: 5,
    minNoticeDays: 0,
    color: "#f59e0b",
    description: "Kısa süreli mazeret izni",
  },
  {
    name: "Ölüm İzni",
    code: "BEREAVEMENT",
    isActive: true,
    requiresApproval: false,
    isPaid: true,
    maxDaysPerYear: 5,
    minNoticeDays: 0,
    color: "#6b7280",
    description: "Yakın aile üyesinin vefatı durumunda kullanılan izin",
  },
  {
    name: "Doğum İzni",
    code: "MATERNITY",
    isActive: true,
    requiresApproval: true,
    isPaid: true,
    color: "#ec4899",
    description: "Doğum ve ebeveyn izni",
  },
  {
    name: "Doğum Günü İzni",
    code: "BIRTHDAY",
    isActive: true,
    requiresApproval: false,
    isPaid: true,
    maxDaysPerYear: 1,
    minNoticeDays: 0,
    color: "#8b5cf6",
    description: "Doğum günü izni",
  },
];

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    if (!tenantId) return NextResponse.json({ error: "Şirket bilgisi bulunamadı" }, { status: 400 });

    const { searchParams } = new URL(req.url);
    const onlyActive = searchParams.get("active") === "true";

    // OTOMATİK TAMİR: Eksik varsayılan izin türlerini kontrol et ve ekle
    const existingTypes = await prisma.leaveType.findMany({ where: { tenantId: tenantId! } });
    const existingCodes = new Set(existingTypes.map(t => t.code));

    for (const defType of DEFAULT_LEAVE_TYPES) {
      if (!existingCodes.has(defType.code)) {
        await prisma.leaveType.create({
          data: { ...defType, tenantId: tenantId!, isActive: true },
        });
      } else {
        // Eğer varsa ve pasifse aktif hale getir (Kullanıcı talebi üzerine)
        const current = existingTypes.find(t => t.code === defType.code);
        if (current && !current.isActive) {
          await prisma.leaveType.update({
            where: { id: current.id },
            data: { isActive: true }
          });
        }
      }
    }

    const leaveTypes = await prisma.leaveType.findMany({
      where: { tenantId: tenantId!, ...(onlyActive ? { isActive: true } : {}) },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    });

    return NextResponse.json({ leaveTypes });
  } catch (error) {
    console.error("[GET /api/leave/types]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !ALLOWED_ROLES.includes(session.user.role)) {
      return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });
    }

    const tenantId = session.user.tenantId;
    if (!tenantId) return NextResponse.json({ error: "Şirket bilgisi bulunamadı" }, { status: 400 });

    const body = await req.json();
    const { 
      name, code, isActive, requiresApproval, isPaid, 
      maxDaysPerYear, minNoticeDays, carryOverEnabled, 
      carryOverMaxDays, color, description,
      isLegalLocked, isCustom, status
    } = body;

    if (!name || !code) return NextResponse.json({ error: "İzin türü adı ve kodu zorunludur" }, { status: 422 });

    const existing = await prisma.leaveType.findUnique({ where: { tenantId_code: { tenantId: tenantId!, code } } });
    if (existing) return NextResponse.json({ error: "Bu kod ile izin türü zaten mevcut" }, { status: 409 });

    const leaveType = await prisma.leaveType.create({
      data: { 
        tenantId: tenantId!, 
        name, 
        code, 
        isActive: isActive ?? true, 
        requiresApproval: requiresApproval ?? true, 
        isPaid: isPaid ?? true, 
        maxDaysPerYear, 
        minNoticeDays: minNoticeDays ?? 1, 
        carryOverEnabled: carryOverEnabled ?? false, 
        carryOverMaxDays, 
        color: color ?? "#4f46e5", 
        description,
        isLegalLocked: isLegalLocked ?? false,
        isCustom: isCustom ?? true,
        status: status ?? "ACTIVE"
      },
    });

    return NextResponse.json({ leaveType }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/leave/types]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !ALLOWED_ROLES.includes(session.user.role)) {
      return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });
    }

    const tenantId = session.user.tenantId;
    if (!tenantId) return NextResponse.json({ error: "Şirket bilgisi bulunamadı" }, { status: 400 });

    const body = await req.json();
    const { id, changeReason, ...updates } = body;
    if (!id) return NextResponse.json({ error: "ID zorunludur" }, { status: 422 });

    const existing = await prisma.leaveType.findFirst({ where: { id, tenantId: tenantId! } });
    if (!existing) return NextResponse.json({ error: "İzin türü bulunamadı" }, { status: 404 });

    // Create version before update
    await createLeaveTypeVersion(id, session.user.id, changeReason || "Düzenleme yapıldı");

    const leaveType = await prisma.leaveType.update({
      where: { id },
      data: {
        ...updates,
        version: { increment: 1 }
      },
    });

    return NextResponse.json({ leaveType });
  } catch (error) {
    console.error("[PATCH /api/leave/types]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
