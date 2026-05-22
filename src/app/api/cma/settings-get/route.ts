import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const tenantId = searchParams.get("tenantId");

  if (!tenantId) return NextResponse.json({ error: "Missing tenantId" }, { status: 400 });

  try {
    const settings = await prisma.$queryRaw<any[]>`
      SELECT karsilastirma_izni FROM cma_sirket_ayar WHERE sirket_id = ${tenantId}
    `;

    return NextResponse.json(settings?.[0] || { karsilastirma_izni: 0 });
  } catch (error) {
    console.error("Settings Get Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
