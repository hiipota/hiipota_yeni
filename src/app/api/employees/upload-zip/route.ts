import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import AdmZip from "adm-zip";
import fs from "fs";
import path from "path";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const bodyTenantId = formData.get("tenantId") as string;
    const tenantId = bodyTenantId || session.user.tenantId;

    if (!file || !tenantId) {
      return NextResponse.json({ error: "Eksik dosya veya şirket bilgisi" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const zip = new AdmZip(buffer);
    const zipEntries = zip.getEntries();

    const uploadDir = path.join(process.cwd(), "public", "uploads", "employees");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const results = {
      matched: [] as string[],
      unmatched: [] as string[],
      skipped: [] as string[],
    };

    const imageExtensions = [".jpg", ".jpeg", ".png", ".webp"];

    for (const entry of zipEntries) {
      if (entry.isDirectory) continue;

      const entryName = entry.entryName;
      // Skip macOS auto-generated hidden files / folders
      if (entryName.startsWith("__MACOSX") || path.basename(entryName).startsWith(".")) {
        results.skipped.push(entryName);
        continue;
      }

      const ext = path.extname(entryName).toLowerCase();
      if (!imageExtensions.includes(ext)) {
        results.skipped.push(entryName);
        continue;
      }

      const baseName = path.basename(entryName);
      const nameWithoutExt = path.basename(baseName, ext).trim();

      // Find employee
      let employee = null;

      // 1. By National ID (11-digit check)
      if (/^\d{11}$/.test(nameWithoutExt)) {
        employee = await prisma.employee.findFirst({
          where: { tenantId, nationalId: nameWithoutExt }
        });
      }

      // 2. By Email
      if (!employee && nameWithoutExt.includes("@")) {
        employee = await prisma.employee.findFirst({
          where: { tenantId, email: nameWithoutExt.toLowerCase() }
        });
      }

      // 3. By Name (Fallback: e.g. "Ahmet Yilmaz" or "Ahmet_Yilmaz")
      if (!employee) {
        const nameParts = nameWithoutExt.split(/[-_ ]+/);
        if (nameParts.length >= 2) {
          const firstName = nameParts.slice(0, -1).join(" ");
          const lastName = nameParts[nameParts.length - 1];
          
          employee = await prisma.employee.findFirst({
            where: {
              tenantId,
              firstName: { equals: firstName, mode: "insensitive" },
              lastName: { equals: lastName, mode: "insensitive" }
            }
          });
        }
      }

      if (employee) {
        const uniqueFileName = `${employee.id}-${Date.now()}${ext}`;
        const targetFilePath = path.join(uploadDir, uniqueFileName);
        
        fs.writeFileSync(targetFilePath, entry.getData());

        // Update employee record
        await prisma.employee.update({
          where: { id: employee.id },
          data: { photoUrl: `/uploads/employees/${uniqueFileName}` }
        });

        results.matched.push(`${baseName} -> ${employee.firstName} ${employee.lastName}`);
      } else {
        results.unmatched.push(baseName);
      }
    }

    return NextResponse.json({
      success: true,
      summary: {
        totalFiles: zipEntries.length,
        matchedCount: results.matched.length,
        unmatchedCount: results.unmatched.length,
        skippedCount: results.skipped.length
      },
      results
    });

  } catch (error: any) {
    console.error("ZIP Upload error:", error);
    return NextResponse.json({ error: "Fotoğraflar yüklenemedi", details: error.message }, { status: 500 });
  }
}