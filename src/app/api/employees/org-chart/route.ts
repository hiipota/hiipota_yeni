import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const tid = new URL(req.url).searchParams.get("tenantId");
  if (!tid) return NextResponse.json({ file: null });

  const file = await (prisma as any).orgChartFile.findUnique({ where: { tenantId: tid } });
  return NextResponse.json({ file: file ? { fileName: file.fileName, fileType: file.fileType, fileData: file.fileData } : null });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const role = (session.user as any).role;
  if (role !== "SUPER_ADMIN" && role !== "COMPANY_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { tenantId, fileName, fileType, fileData } = await req.json();
  if (!tenantId || !fileName || !fileData) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  await (prisma as any).orgChartFile.upsert({
    where: { tenantId },
    create: { tenantId, fileName, fileType, fileData, uploadedById: (session.user as any).id || "" },
    update: { fileName, fileType, fileData, uploadedById: (session.user as any).id || "" },
  });

  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tid = new URL(req.url).searchParams.get("tenantId");
  if (!tid) return NextResponse.json({ error: "tenantId required" }, { status: 400 });

  await (prisma as any).orgChartFile.deleteMany({ where: { tenantId: tid } });
  return NextResponse.json({ success: true });
}
