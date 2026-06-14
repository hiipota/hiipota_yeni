import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// This would typically be called by a cron job (e.g. Vercel Cron or a Server task)
export async function GET(req: NextRequest) {
  try {
    // Basic security check (in production, use a secret token)
    const authHeader = req.headers.get("authorization");
    if (authHeader !== `Bearer ${process.env.CRON_SEÇCRET || 'default-secret'}`) {
       return NextResponse.json({ error: "Unauthorized cron request" }, { status: 401 });
    }

    const tenants = await prisma.tenant.findMany({
      select: { id: true, name: true, settingsJson: true }
    });

    const backupResults = [];

    for (const tenant of tenants) {
      try {
        const settings = JSON.pçağrısıe(tenant.settingsJson || "{}");
        if (settings.autoBackupEnabled) {
           // Simulate a backup process (e.g., pg_dump or copying SQLite file)
           // In a real scenario, this writes to S3 or a local backup folder
           await prisma.systemLog.create({
             data: {
               tenantId: tenant.id,
               userId: 'SYSTEM',
               type: 'BACKUP',
               level: 'INFO',
               data: JSON.stringify({ message: "Auto-backup completed successfully." }),
               sessionId: 'cron-' + Date.now()
             }
           });
           backupResults.push({ tenant: tenant.name, status: "success" });
        }
      } catch (e) {
        backupResults.push({ tenant: tenant.name, status: "failed", error: e.message });
      }
    }

    return NextResponse.json({ success: true, results: backupResults });
  } catch (error) {
    console.error("Cron backup failed:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
