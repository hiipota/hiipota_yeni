import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const id = parseInt(params.id);
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tenantId = (session.user as any)?.tenantId;
  const isSuperAdmin = session.user?.role === "SUPER_ADMIN";

  try {
    // Security check
    const anket = await (prisma as any).cmaAnket.findUnique({
      where: { id: id }
    });

    if (!anket || (!isSuperAdmin && anket.tenantId !== tenantId)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Fetch all employees and their survey status
    const employees = await prisma.employee.findMany({
      where: { tenantId: anket.tenantId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        department: true
      }
    });

    const responses = await (prisma as any).cmaYanitDurum.findMany({
      where: { anketId: id }
    });

    // Map responses
    const report = employees.map(emp => {
      const resp = responses.find((r: any) => r.uuidHash.includes(emp.id) || r.uuidHash.includes(emp.email));
      return {
        ...emp,
        durum: resp ? resp.durum : "bekliyor"
      };
    });

    return NextResponse.json(report);
  } catch (error) {
    console.error("Fetch Participation Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
