import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const { searchParams } = req.nextUrl;
  const tenantId = session.user.role === "SUPER_ADMIN" ? searchParams.get("tenantId") : session.user.tenantId;
  const type = searchParams.get("type");
  const search = searchParams.get("search");
  const limit = parseInt(searchParams.get("limit") || "50");

  const where: any = {};
  if (tenantId) where.tenantId = tenantId;
  if (type) where.type = type;
  if (search) {
    where.OR = [
      { content: { contains: search } },
      { type: { contains: search } },
      { category: { contains: search } },
      { user: { username: { contains: search } } }
    ];
  }

  try {
    const activities = await prisma.activity.findMany({
      where,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        type: true,
        category: true,
        content: true,
        metadata: true,
        ipAddress: true,
        createdAt: true,
        user: { 
          select: { 
            username: true,
            firstName: true,
            lastName: true
          } 
        },
        tenant: { 
          select: { 
            name: true 
          } 
        }
      }
    });

    return NextResponse.json({ activities });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
