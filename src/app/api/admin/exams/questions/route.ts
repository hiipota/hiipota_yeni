import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    if (userRole !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Yetkiniz yok. Sadece Süper Admin bu veriyi görebilir." }, { status: 403 });
    }

    const questions = await prisma.examQuestion.findMany({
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
