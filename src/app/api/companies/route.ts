import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);

  // Sadece süperadmin tüm şirketleri görebilir
  if (session?.user?.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
  }

  try {
    const companies = await prisma.tenant.findMany({
      select: {
        id: true,
        name: true,
        activeModules: true,
      },
      orderBy: {
        name: "asc",
      },
    });
    return NextResponse.json(companies);
  } catch (error) {
    return NextResponse.json({ error: "Şirketler yüklenemedi" }, { status: 500 });
  }
}
