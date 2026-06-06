import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const { id } = await params;
    const userRole = session.user.role;
    // Check if user is Super Admin, Company Admin, or Modül Yetkilisi (HR_ADMIN or check permissions)
    const isAuthorized = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN" || userRole === "HR_ADMIN" || ((session.user as any).isAlsoEmployee);

    if (!isAuthorized) {
      return NextResponse.json({ error: "Eski versiyonları görme yetkiniz yok" }, { status: 403 });
    }

    const procedure = await prisma.procedure.findUnique({ where: { id } });
    if (!procedure) return NextResponse.json({ error: "Prosedür bulunamadı" }, { status: 404 });

    // Scope check
    if (userRole !== "SUPER_ADMIN" && procedure.tenantId !== session.user.tenantId) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    const versions = await prisma.procedureVersion.findMany({
      where: { procedureId: id },
      include: {
        updatedBy: {
          select: {
            username: true,
            firstName: true,
            lastName: true
          }
        }
      },
      orderBy: { version: "desc" }
    });

    return NextResponse.json(versions);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
