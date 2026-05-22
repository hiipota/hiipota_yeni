import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    if (!tenantId) return NextResponse.json({ error: "Şirket bilgisi bulunamadı" }, { status: 400 });

    const employee = await prisma.employee.findFirst({
      where: { email: session.user.email ?? "", tenantId },
      include: {
        leaveApprover1: { select: { id: true, firstName: true, lastName: true, title: true } },
        leaveApprover2: { select: { id: true, firstName: true, lastName: true, title: true } }
      }
    });

    if (!employee) return NextResponse.json({ error: "Personel kaydı bulunamadı" }, { status: 404 });

    return NextResponse.json({ employee });
  } catch (error) {
    console.error("[GET /api/employees/me]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
