import { NextRequest, NextResponse } from "next/server";
import { parseOCRText, calculateDuplicateScore } from "@/lib/ocr-rule-engine";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

// Not: Gerçek PaddleOCR entegrasyonu için bir Python microservice'i 
// veya ONNX runtime gereklidir. Bu örnekte mantık ve kural motoru simüle edilmiştir.

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const formData = await req.formData();
    const image = formData.get("image") as File;
    
    if (!image) {
      return NextResponse.json({ error: "Görsel yüklenmedi" }, { status: 400 });
    }

    // 1. Görsel Doğrulama
    const validMimes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (!validMimes.includes(image.type)) {
      return NextResponse.json({ error: "Geçersiz dosya formatı" }, { status: 400 });
    }

    // 2. OCR İşlemi
    let ocrLines: string[] = [];
    
    try {
      // 1. Yol: Python PaddleOCR servisini dene
      const ocrResponse = await fetch("http://localhost:5001/ocr", {
        method: "POST",
        body: formData,
        signal: AbortSignal.timeout(3000) // Hızlıca fallback'e geç
      });
      
      if (ocrResponse.ok) {
        const ocrData = await ocrResponse.json();
        ocrLines = ocrData.lines;
        console.log("[OCR SUCCESS] PaddleOCR servisi kullanıldı.");
      } else {
        throw new Error("Python servisi cevapsız");
      }
    } catch (err) {
      console.warn("[OCR FALLBACK] Python bulunamadı, Windows Native OCR kullanılıyor...");
      try {
        const { execSync } = await import("child_process");
        const fs = await import("fs");
        const path = await import("path");
        const os = await import("os");

        // Görseli geçici bir dosyaya kaydet
        const tempDir = os.tmpdir();
        const tempPath = path.join(tempDir, `ocr_${Date.now()}.jpg`);
        const buffer = Buffer.from(await image.arrayBuffer());
        fs.writeFileSync(tempPath, buffer);

        // PowerShell script'ini çalıştır
        const scriptPath = path.join(process.cwd(), "scripts", "win_ocr.ps1");
        const command = `powershell -ExecutionPolicy Bypass -File "${scriptPath}" -ImagePath "${tempPath}"`;
        
        const output = execSync(command, { encoding: "utf-8" });
        ocrLines = output.split("\n").map(l => l.trim()).filter(l => l.length > 2);
        
        // Geçici dosyayı sil
        fs.unlinkSync(tempPath);
        console.log("[OCR SUCCESS] Windows Native OCR kullanıldı.");
      } catch (winErr: any) {
        console.error("[OCR CRITICAL ERROR]", winErr);
        throw new Error("OCR işlemi gerçekleştirilemedi: " + winErr.message);
      }
    }

    const parsedResult = parseOCRText(ocrLines);

    // 3. Duplicate Kontrolü ve Skorlama
    const tenantId = session.user.tenantId as string;
    if (!tenantId) return NextResponse.json({ error: "Tenant bilgisi bulunamadı" }, { status: 400 });

    const existingVisitors = await prisma.visitor.findMany({
      where: { tenantId },
      select: { id: true, fullName: true, phone: true, company: true }
    });

    const duplicates = existingVisitors.map((v: any) => ({
      ...v,
      score: calculateDuplicateScore({
        fullName: parsedResult.fields.fullName?.value || "",
        phone: parsedResult.fields.phone?.value || "",
        company: parsedResult.fields.company?.value || ""
      }, v)
    })).filter((d: any) => d.score >= 50).sort((a: any, b: any) => b.score - a.score);

    if (duplicates.length > 0) {
      console.log(`[OCR DUPLICATE] ${duplicates.length} adet benzer kayıt tespit edildi.`);
    }

    // 4. Loglama
    console.log(`[OCR DONE] Ayrıştırılan Kişi: ${parsedResult.fields.fullName?.value || "Bilinmiyor"}`);

    return NextResponse.json({
      success: true,
      data: parsedResult,
      duplicates: duplicates.slice(0, 3)
    });

  } catch (error: any) {
    console.error("[OCR ERROR]", error);
    let message = error.message;
    if (error.code === "ECONNREFUSED" || message.includes("fetch failed")) {
      message = "OCR Servisine bağlanılamadı. Lütfen 'scripts/ocr_service.py' dosyasının 5001 portunda çalıştığından emin olun.";
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
