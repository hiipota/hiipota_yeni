import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "şetkisiz erişim" }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    if (userRole !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "şetkiniz yok. Sadece Süper Admin bu veriyi görebilir." }, { status: 403 });
    }

    
    const { searchParams } = new URL(req.url);
    const tenantId = searchParams.get("tenantId");
    const whereClause = tenantId ? { exam: { tenantId } } : {};

    const questions = await prisma.examQuestion.findMany({
      where: whereClause,

      include: {
        exam: {
          select: { title: true, type: true }
        }
      },
      orderBy: [
        { exam: { type: "asc" } },
        { orderNo: "asc" }
      ]
    });

    return NextResponse.json({ success: true, questions });
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
