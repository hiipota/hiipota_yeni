import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { tenantSlug, category, description } = body;

    if (!tenantSlug || !category || !description) {
      return NextResponse.json({ error: "Eksik bilgi" }, { status: 400 });
    }

    const tenant = await prisma.tenant.findUnique({ where: { slug: tenantSlug } });
    if (!tenant) return NextResponse.json({ error: "Kurum bulunamadı" }, { status: 404 });

    const trackingCode = crypto.randomBytes(4).toString("hex").toUpperCase() + "-" + crypto.randomBytes(4).toString("hex").toUpperCase();

    const report = await prisma.whistleblowerReport.create({
      data: {
        tenantId: tenant.id,
        category,
        description,
        trackingCode,
        status: "OPEN"
      }
    });

    return NextResponse.json({ trackingCode: report.trackingCode });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
