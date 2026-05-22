import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const vehicle = await prisma.asset.findUnique({
      where: { id: params.id },
      include: {
        vehicleDetail: {
          include: {
            fuelLogs: { orderBy: { date: "desc" }, take: 20 },
            tollLogs: { orderBy: { date: "desc" }, take: 20 },
            damageLogs: { orderBy: { date: "desc" }, take: 20 },
            fineLogs: { orderBy: { date: "desc" }, take: 20 },
            tireLogs: { orderBy: { changeDate: "desc" } }
          }
        },
        employee: true,
        assignments: {
          include: { employee: { select: { firstName: true, lastName: true } } },
          orderBy: { assignedDate: "desc" }
        }
      }
    });

    if (!vehicle) return NextResponse.json({ error: "Araç bulunamadı" }, { status: 404 });

    // Security check
    if (session.user.role !== "SUPER_ADMIN" && vehicle.tenantId !== session.user.tenantId) {
      return NextResponse.json({ error: "Yasak" }, { status: 403 });
    }

    return NextResponse.json(vehicle);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
