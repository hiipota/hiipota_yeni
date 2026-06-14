import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const tenantId = searchParams.get("tenantId");

  try {
    let tenant;
    if (tenantId) {
      tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { settingsJson: true }
      });
    } else {
      // Default to first tenant if none specified
      tenant = await prisma.tenant.findFirst({
        where: { isActive: true },
        select: { settingsJson: true }
      });
    }

    if (!tenant) {
      return NextResponse.json({ theme: null });
    }

    let parsed = {};
    try {
      parsed = JSON.parse(tenant.settingsJson || "{}");
    } catch (e) {}

    return NextResponse.json({ theme: parsed.theme || null });
  } catch (error) {
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}
