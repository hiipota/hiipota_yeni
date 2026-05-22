import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return NextResponse.json([], { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";

  if (q.length < 3) return NextResponse.json([]);

  try {
    const previousVisits = await prisma.visitor.findMany({
      where: {
        tenantId: session.user.tenantId,
        OR: [
          { fullName: { contains: q } },
          { phone: { contains: q } }
        ]
      },
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        fullName: true,
        company: true,
        phone: true,
        photoUrl: true,
        createdAt: true
      }
    });

    return NextResponse.json(previousVisits);
  } catch (error) {
    return NextResponse.json([]);
  }
}
