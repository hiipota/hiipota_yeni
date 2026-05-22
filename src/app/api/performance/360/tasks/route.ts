import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const tenantId = session.user.tenantId;

  try {
    const employee = await prisma.employee.findUnique({
      where: { email: session.user.email }
    });

    if (!employee) {
      return NextResponse.json([]);
    }

    const participants = await prisma.evalParticipant.findMany({
      where: {
        tenantId: tenantId as string,
        evaluatorId: employee.id,
        status: { not: "COMPLETED" },
        period: { status: "ACTIVE" }
      },
      include: {
        period: true,
        evaluatee: {
          select: { firstName: true, lastName: true }
        }
      }
    });

    const tasks = participants.map((p: any) => {
      const type = p.relationship === "SELF" ? "SELECTION" : "EVALUATION";
      const title = type === "SELECTION" 
        ? "Katılımcı Seçimi" 
        : `${p.evaluatee.firstName} ${p.evaluatee.lastName} - Değerlendirme`;
      
      return {
        id: p.id,
        type,
        title,
        period: p.period.name,
        deadline: p.period.endDate,
        status: p.status
      };
    });

    return NextResponse.json(tasks);
  } catch (error) {
    console.error("360 Tasks GET Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
