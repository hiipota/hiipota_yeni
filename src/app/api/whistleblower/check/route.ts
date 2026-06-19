import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const trackingCode = searchParams.get("code");

    if (!trackingCode) {
      return NextResponse.json({ error: "Takip kodu gerekli" }, { status: 400 });
    }

    const report = await prisma.whistleblowerReport.findUnique({
      where: { trackingCode }
    });

    if (!report) return NextResponse.json({ error: "Rapor bulunamadı" }, { status: 404 });

    return NextResponse.json({
      status: report.status,
      createdAt: report.createdAt,
      category: report.category
    });
  } catch (err: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
