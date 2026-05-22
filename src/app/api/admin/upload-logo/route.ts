import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import path from "path";
import fs from "fs/promises";

const UPLOAD_DIR = path.join(process.cwd(), "public", "logos");

/** POST /api/admin/upload-logo — multipart/form-data { file, tenantId } */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";

  if (!isSuperAdmin && !isCompanyAdmin) {
    return NextResponse.json({ error: "Yetki gerekli" }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const bodyTenantId = formData.get("tenantId") as string | null;

    const tenantId = isSuperAdmin ? bodyTenantId : session.user.tenantId;

    if (!file) return NextResponse.json({ error: "Dosya bulunamadı" }, { status: 400 });
    if (!tenantId) return NextResponse.json({ error: "Şirket ID gerekli" }, { status: 400 });

    // Dosya tipi kontrolü
    const allowedTypes = ["image/png", "image/jpeg", "image/jpg", "image/svg+xml", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: "Sadece PNG, JPG, SVG, WEBP dosyaları yüklenebilir" }, { status: 400 });
    }

    // Max 2MB
    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json({ error: "Dosya boyutu 2MB'dan büyük olamaz" }, { status: 400 });
    }

    // Klasör oluştur
    await fs.mkdir(UPLOAD_DIR, { recursive: true });

    const ext = file.name.split(".").pop() ?? "png";
    const fileName = `logo_${tenantId}.${ext}`;
    const filePath = path.join(UPLOAD_DIR, fileName);

    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(filePath, buffer);

    const logoUrl = `/logos/${fileName}`;

    await prisma.tenant.update({
      where: { id: tenantId },
      data: { logoUrl },
    });

    return NextResponse.json({ success: true, logoUrl });
  } catch (err) {
    console.error("Logo upload error:", err);
    return NextResponse.json({ error: "Yükleme başarısız" }, { status: 500 });
  }
}

/** DELETE /api/admin/upload-logo */
export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";

  if (!isSuperAdmin && !isCompanyAdmin) {
    return NextResponse.json({ error: "Yetki gerekli" }, { status: 403 });
  }

  const { tenantId: bodyTenantId } = await req.json();
  const tenantId = isSuperAdmin ? bodyTenantId : session.user.tenantId;

  if (!tenantId) return NextResponse.json({ error: "Şirket ID gerekli" }, { status: 400 });

  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { logoUrl: true } });
  if (tenant?.logoUrl) {
    try {
      const filePath = path.join(process.cwd(), "public", tenant.logoUrl);
      await fs.unlink(filePath);
    } catch {}
  }

  await prisma.tenant.update({ where: { id: tenantId }, data: { logoUrl: null } });
  return NextResponse.json({ success: true });
}
