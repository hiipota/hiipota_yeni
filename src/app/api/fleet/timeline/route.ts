import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const vehicles = await (prisma as any).vehicleDetail.findMany({
      where: { asset: { tenantId } },
      select: {
        plate: true,
        insuranceEnd: true,
        inspectionEnd: true,
        kaskoEnd: true,
        leaseEnd: true,
      }
    });

    const events: any[] = [];

    vehicles.forEach((v: any) => {
      if (v.insuranceEnd) events.push({ date: v.insuranceEnd, type: "Sigorta", plate: v.plate, color: "indigo" });
      if (v.inspectionEnd) events.push({ date: v.inspectionEnd, type: "Muayene", plate: v.plate, color: "amber" });
      if (v.kaskoEnd) events.push({ date: v.kaskoEnd, type: "Kasko", plate: v.plate, color: "rose" });
      if (v.leaseEnd) events.push({ date: v.leaseEnd, type: "Kira", plate: v.plate, color: "blue" });
    });

    // Filter events in the future and sort
    const now = new Date();
    const sortedEvents = events
      .filter(e => new Date(e.date) >= now)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(0, 10);

    return NextResponse.json(sortedEvents);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
