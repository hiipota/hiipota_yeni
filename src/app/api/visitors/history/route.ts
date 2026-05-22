import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const phone = searchParams.get("phone") || undefined;
  const idNumber = searchParams.get("idNumber") || undefined;

  if (!phone && !idNumber) return NextResponse.json({ error: "Parametre eksik" }, { status: 400 });

  try {
    const visitor = await prisma.visitor.findFirst({
      where: {
        tenantId: session.user.tenantId as string,
        OR: [
          phone ? { phone: { equals: phone as string } } : undefined,
          idNumber ? { idNumber: { equals: idNumber as string } } : undefined
        ].filter(Boolean) as any
      },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json(visitor);
  } catch (error) {
    return NextResponse.json({ error: "Hata" }, { status: 500 });
  }
}
