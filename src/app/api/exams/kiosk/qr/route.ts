import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import crypto from "crypto";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");

    if (!token) {
      const session = await getServerSession(authOptions);
      if (!session || !session.user) {
        return NextResponse.json({ error: "Yetkisiz erisim" }, { status: 401 });
      }
      const tenantId = (session.user as any).tenantId;
      const qr = await prisma.examQrCode.findFirst({
        where: { tenantId, isActive: true, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: 'desc' }
      });
      return NextResponse.json({ success: true, qr });
    }

    const qr = await prisma.examQrCode.findUnique({
      where: { token }
    });

    if (!qr) {
      return NextResponse.json({ error: "Gecersiz QR kodu" }, { status: 404 });
    }

    if (!qr.isActive || new Date() > qr.expiresAt) {
      return NextResponse.json({ 
        isExpired: true, 
        error: "Bu QR kodunun gecerlilik suresi dolmustur. Lutfen sinav salonu gorevlisi veya insan kaynaklari departmani ile iletisime geciniz." 
      });
    }

    return NextResponse.json({
      success: true,
      isScanned: qr.isScanned,
      token: qr.token,
      expiresAt: qr.expiresAt
    });
  } catch (error) {
    console.error("Kiosk QR GET error:", error);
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

    const isModulePermission = (tenantId ? await prisma.modulePermission.findFirst({ where: { tenantId, userId, module: "EXAMS" } }) : null);

    const isAuthorized = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN" || isModulePermission;
    if (!isAuthorized) {
      return NextResponse.json({ error: "Kiosk QR kodu olusturma yetkiniz yok" }, { status: 403 });
    }

    const body = await req.json();
    const { durationHours, tenantIdOverride } = body;
    const targetTenantId = userRole === "SUPER_ADMIN" && tenantIdOverride ? tenantIdOverride : tenantId;

    const hours = Math.max(1, Math.min(168, durationHours || 8));
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + hours);

    // 5 haneli, 0 ve 1 ile baslamayan rastgele sayi (20000-99999)
    let token = "";
    let exists = true;
    while (exists) {
      const firstDigit = crypto.randomInt(2, 10); // 2-9
      const rest = crypto.randomInt(0, 10000).toString().padStart(4, "0");
      token = `${firstDigit}${rest}`;
      const dup = await prisma.examQrCode.findUnique({ where: { token } });
      exists = !!dup;
    }

    const qr = await prisma.examQrCode.create({
      data: {
        tenantId: targetTenantId || undefined,
        token,
        expiresAt
      }
    });

    return NextResponse.json({
      success: true,
      token: qr.token,
      expiresAt: qr.expiresAt
    });
  } catch (error) {
    console.error("Kiosk QR POST error:", error);
    return NextResponse.json({ error: "Sunucu hatasi" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { token } = body;

    if (!token) {
      return NextResponse.json({ error: "Token eksik" }, { status: 400 });
    }

    const qr = await prisma.examQrCode.findUnique({
      where: { token }
    });

    if (!qr) {
      return NextResponse.json({ error: "Gecersiz QR kodu" }, { status: 404 });
    }

    if (!qr.isActive || new Date() > qr.expiresAt) {
      return NextResponse.json({ error: "QR kodunun suresi dolmustur." }, { status: 400 });
    }

    const updatedQr = await prisma.examQrCode.update({
      where: { token },
      data: {
        isScanned: true,
        scannedAt: new Date()
      }
    });

    return NextResponse.json({ success: true, token: updatedQr.token });
  } catch (error) {
    console.error("Kiosk QR PATCH error:", error);
    return NextResponse.json({ error: "Sunucu hatasi" }, { status: 500 });
  }
}