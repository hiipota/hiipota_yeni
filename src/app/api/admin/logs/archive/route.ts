import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import * as fs from "fs";
import * as path from "path";
import * as zlib from "zlib";

export async function POST() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
  }

  const thresholdDate = new Date();
  thresholdDate.setDate(thresholdDate.getDate() - 14);

  const oldLogs = await prisma.activity.findMany({
    where: { createdAt: { lt: thresholdDate } },
  });

  if (oldLogs.length === 0) {
    return NextResponse.json({ success: true, message: "Arşivlenecek kayıt bulunamadı." });
  }

  // Compress data and save to archive folder
  const archiveDir = path.join(process.cwd(), "archives");
  if (!fs.existsSync(archiveDir)) {
    fs.mkdirSync(archiveDir);
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const archivePath = path.join(archiveDir, `audit_logs_${timestamp}.json.gz`);

  const jsonStr = JSON.stringify(oldLogs);
  const compressed = zlib.gzipSync(jsonStr);
  fs.writeFileSync(archivePath, compressed);

  // Delete from db
  await prisma.activity.deleteMany({
    where: { createdAt: { lt: thresholdDate } },
  });

  return NextResponse.json({ success: true, count: oldLogs.length, file: archivePath });
}
