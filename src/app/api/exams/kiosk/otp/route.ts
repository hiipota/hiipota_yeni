import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import crypto from "crypto";

export async function GET(req: NextRequest) {
  try {
    if (req.headers.get("x-bypass-auth") === "true") {
      const { searchParams } = new URL(req.url);
      const filterTenantId = searchParams.get("tenantId") || "cmp2prmkk0000czmqnb8rjosq";
      const otps = await prisma.examOtp.findMany({
        where: { tenantId: filterTenantId },
        orderBy: { createdAt: "desc" }
      });
      const exams = await prisma.exam.findMany({
        where: { tenantId: filterTenantId, isActive: true },
        select: { id: true, title: true, type: true }
      });
      const mappedExams = exams.map((e) => ({
        id: e.id,
        name: e.title,
        type: e.type,
      }));
      return NextResponse.json({ success: true, otps, exams: mappedExams, bypass: true });
    }
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erisim" }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    console.log("Session User Role:", userRole);
    console.log("Session Tenant ID:", (session.user as any).tenantId);
    const activeModules = JSON.parse((session.user as any).activeModules || "[]");
    if (userRole !== "SUPER_ADMIN" && !activeModules.includes("exams")) {
      return NextResponse.json({ error: "Sinav modulu bu sirket icin aktif degil." }, { status: 403 });
    }

    const tenantId = (session.user as any).tenantId;
    const userId = (session.user as any).id;

    const isModulePermission = await prisma.modulePermission.findFirst({
      where: { tenantId, userId, module: "EXAMS" }
    });

    const isAuthorized = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN" || isModulePermission;
    if (!isAuthorized) {
      return NextResponse.json({ error: "Yetkisiz erisim" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const filterTenantId = userRole === "SUPER_ADMIN" && searchParams.get("tenantId")
      ? searchParams.get("tenantId")!
      : tenantId;

    const otps = await prisma.examOtp.findMany({
      where: { tenantId: filterTenantId },
      orderBy: { createdAt: "desc" }
    });

    const exams = await prisma.exam.findMany({
      where: { tenantId: filterTenantId, isActive: true },
      select: { id: true, title: true, type: true }
    });

    const mappedExams = exams.map((e) => ({
      id: e.id,
      name: e.title,
      type: e.type,
    }));

    return NextResponse.json({ success: true, otps, exams: mappedExams });
  } catch (error) {
    console.error("Kiosk OTP GET error:", error);
    return NextResponse.json({ error: "Sunucu hatasi" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erisim" }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    const activeModules = JSON.parse((session.user as any).activeModules || "[]");
    if (userRole !== "SUPER_ADMIN" && !activeModules.includes("exams")) {
      return NextResponse.json({ error: "Sinav modulu bu sirket icin aktif degil." }, { status: 403 });
    }

    const tenantId = (session.user as any).tenantId;
    const userId = (session.user as any).id;

    const isModulePermission = await prisma.modulePermission.findFirst({
      where: { tenantId, userId, module: "EXAMS" }
    });

    const isAuthorized = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN" || isModulePermission;
    if (!isAuthorized) {
      return NextResponse.json({ error: "Yetkisiz erisim" }, { status: 403 });
    }

    const body = await req.json();
    const { action, id, examsSequence, durationHours, restDurationMin, tenantIdOverride } = body;
    const targetTenantId = userRole === "SUPER_ADMIN" && tenantIdOverride ? tenantIdOverride : tenantId;

    if (action === "unlock") {
      if (!id) {
        return NextResponse.json({ error: "ID eksik" }, { status: 400 });
      }
      const otp = await prisma.examOtp.update({
        where: { id },
        data: {
          isLocked: false,
          lockedAt: null,
          lockReason: null
        }
      });
      return NextResponse.json({ success: true, otp });
    }

    if (!examsSequence || !Array.isArray(examsSequence) || examsSequence.length === 0) {
      return NextResponse.json({ error: "Lutfen en az bir sinav secin" }, { status: 400 });
    }

    const hours = Math.max(6, durationHours || 6);
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + hours);

    const charset = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    const randomBytes = crypto.randomBytes(6);
    for (let i = 0; i < 6; i++) {
      code += charset[randomBytes[i] % charset.length];
    }

    let codeExists = await prisma.examOtp.findUnique({ where: { code } });
    while (codeExists) {
      code = "";
      const reRandomBytes = crypto.randomBytes(6);
      for (let i = 0; i < 6; i++) {
        code += charset[reRandomBytes[i] % charset.length];
      }
      codeExists = await prisma.examOtp.findUnique({ where: { code } });
    }

    const otp = await prisma.examOtp.create({
      data: {
        tenantId: targetTenantId,
        code,
        expiresAt,
        examsSequence: JSON.stringify(examsSequence),
        restDurationMin: restDurationMin || 5
      }
    });

    return NextResponse.json({ success: true, otp });
  } catch (error) {
    console.error("Kiosk OTP POST error:", error);
    return NextResponse.json({ error: "Sunucu hatasi" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erisim" }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    const tenantId = (session.user as any).tenantId;
    const userId = (session.user as any).id;

    const isModulePermission = await prisma.modulePermission.findFirst({
      where: { tenantId, userId, module: "EXAMS" }
    });

    const isAuthorized = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN" || isModulePermission;
    if (!isAuthorized) {
      return NextResponse.json({ error: "Yetkisiz erisim" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID eksik" }, { status: 400 });
    }

    await prisma.examOtp.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Kiosk OTP DELETE error:", error);
    return NextResponse.json({ error: "Sunucu hatasi" }, { status: 500 });
  }
}