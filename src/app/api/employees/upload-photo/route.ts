import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const canEdit = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session.user.role ?? "");
  if (!canEdit) return NextResponse.json({ error: "Yetki yetersiz" }, { status: 403 });

  try {
    const formData = await req.formData();
    const file = formData.get("photo") as File | null;

    if (!file) return NextResponse.json({ error: "Dosya bulunamadı" }, { status: 400 });

    // Dosya tipi kontrolü
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: "Sadece JPG, PNG veya WEBP formatı desteklenir" }, { status: 400 });
    }

    // Boyut kontrolü (5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "Dosya boyutu 5MB'ı geçemez" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Upload klasörü oluştur
    const uploadDir = join(process.cwd(), "public", "uploads", "employees");
    await mkdir(uploadDir, { recursive: true });

    // Benzersiz dosya adı
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const filePath = join(uploadDir, fileName);

    await writeFile(filePath, buffer);

    const url = `/uploads/employees/${fileName}`;
    return NextResponse.json({ success: true, url });
  } catch (err) {
    console.error("Photo upload error:", err);
    return NextResponse.json({ error: "Fotoğraf yüklenemedi" }, { status: 500 });
  }
}
