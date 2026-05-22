import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  let tenantId = searchParams.get("tenantId");

  // Yetki Kontrolü
  if (session.user.role !== "SUPER_ADMIN") {
    tenantId = session.user.tenantId;
  }

  if (!tenantId) {
    return NextResponse.json({ error: "tenantId belirtilmedi" }, { status: 400 });
  }

  const users = await prisma.user.findMany({
    where: { tenantId },
    select: {
      id: true,
      username: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true
    }
  });

  // Melis Yılmaz Teknopark A.Ş.'de hiç bir sürece dahil olmasın
  const filteredUsers = users.filter(u => {
    if (tenantId === "cmp2prmkk0000czmqnb8rjosq") {
      const email = u.email?.toLowerCase();
      const username = u.username?.toLowerCase();
      const firstName = u.firstName?.toLowerCase();
      const lastName = u.lastName?.toLowerCase();
      if (
        email === "melis.yilmaz@teknopark.com" ||
        email === "melis.yilmaz@teknopark.com.tr" ||
        email === "melis.yilmaz@example.com" ||
        username === "melis.yilmaz@teknopark.com" ||
        username === "melis.yilmaz@teknopark.com.tr" ||
        username === "melis.yilmaz@example.com" ||
        (firstName === "melis" && (lastName === "yilmaz" || lastName === "yılmaz"))
      ) {
        return false;
      }
    }
    return true;
  });

  return NextResponse.json({ users: filteredUsers });
}