/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, prefer-const */
import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { existsSync } from "fs";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const type = formData.get("type") as string; // "photo" or "video"

    if (!file) {
      return NextResponse.json({ error: "Dosya bulunamadı." }, { status: 400 });
    }

    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const mime = file.type;
    const size = file.size;

    if (type === "photo") {
      const allowedMimes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
      if (!allowedMimes.includes(mime)) {
        return NextResponse.json({ error: "Geçersiz görsel formatı. Sadece JPG, JPEG, PNG, WEBP yükleyebilirsiniz." }, { status: 400 });
      }
      if (size > 10 * 1024 * 1024) {
        return NextResponse.json({ error: "Görsel boyutu maksimum 10MB olmalıdır." }, { status: 400 });
      }
    } else if (type === "video") {
      const allowedMimes = ["video/mp4"];
      if (!allowedMimes.includes(mime)) {
        return NextResponse.json({ error: "Geçersiz video formatı. Sadece MP4 yükleyebilirsiniz." }, { status: 400 });
      }
      if (size > 100 * 1024 * 1024) {
        return NextResponse.json({ error: "Video boyutu maksimum 100MB olmalıdır." }, { status: 400 });
      }
    } else {
      return NextResponse.json({ error: "Geçersiz dosya türü." }, { status: 400 });
    }

    const uploadDir = path.join(process.cwd(), "public/uploads/marketplace");
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true });
    }

    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const filename = `${uniqueSuffix}-${sanitizedName}`;
    const filePath = path.join(uploadDir, filename);

    await writeFile(filePath, fileBuffer);

    return NextResponse.json({
      success: true,
      url: `/uploads/marketplace/${filename}`,
      name: file.name
    });
  } catch (error: any) {
    console.error("[MARKETPLACE_UPLOAD_ERROR]", error);
    return NextResponse.json({ error: "Dosya yüklenirken hata oluştu." }, { status: 500 });
  }
}