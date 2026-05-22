import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const formData = await req.formData();
    const file = formData.get("file") as Blob;
    const leadId = formData.get("leadId") as string;
    const duration = formData.get("duration") as string;

    if (!file || !leadId) return NextResponse.json({ error: "Missing data" }, { status: 400 });

    const tenantId = (session.user as any).tenantId;
    const buffer = Buffer.from(await file.arrayBuffer());
    
    const fileName = `${tenantId}_${leadId}_${Date.now()}.webm`;
    const relativePath = `uploads/crm/voice/${fileName}`;
    const absolutePath = path.join(process.cwd(), relativePath);

    await writeFile(absolutePath, buffer);

    const activity = await prisma.crmActivity.create({
      data: {
        tenantId,
        leadId,
        userId: session.user.id,
        type: "VOICE",
        content: `Sesli Not: ${duration} saniye süreli kayıt.`,
        metadata: JSON.stringify({ fileName, relativePath, duration })
      },
    });

    return NextResponse.json(activity);
  } catch (error) {
    console.error("Voice upload error:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
