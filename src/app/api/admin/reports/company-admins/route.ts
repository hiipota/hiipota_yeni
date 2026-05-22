import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const admins = await prisma.user.findMany({
    where: { role: "COMPANY_ADMIN" },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      isAlsoEmployee: true,
      tenant: {
        select: {
          name: true,
        },
      },
    },
    orderBy: {
      tenant: {
        name: "asc",
      },
    },
  });

  return NextResponse.json(admins);
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  try {
    const { userId, isAlsoEmployee } = await req.json();
    if (!userId) return NextResponse.json({ error: "Kullanıcı ID gerekli" }, { status: 400 });

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { isAlsoEmployee },
    });

    return NextResponse.json({ success: true, user: updated });
  } catch (error) {
    return NextResponse.json({ error: "Güncelleme hatası" }, { status: 500 });
  }
}
