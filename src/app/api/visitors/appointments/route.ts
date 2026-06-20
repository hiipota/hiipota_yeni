import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notifyVisitorInvitation } from "@/lib/mail-studio/event-mail";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const tenantId = session.user.tenantId;
  const { searchParams } = new URL(req.url);
  const phone = searchParams.get("phone")?.replace(/\D/g, "");
  const kioskLookup = searchParams.get("kiosk") === "true";

  if (kioskLookup && phone) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    const appointments = await prisma.visitorAppointment.findMany({
      where: {
        tenantId,
        phone: { contains: phone.slice(-10) },
        plannedDate: { gte: start, lte: end },
        status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] },
      },
      orderBy: { plannedDate: "asc" },
      take: 5,
    });

    return NextResponse.json({ appointments });
  }

  try {
    const appointments = await prisma.visitorAppointment.findMany({
      where: { tenantId },
      orderBy: { plannedDate: "asc" },
    });

    return NextResponse.json(appointments);
  } catch {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const tenantId = session.user.tenantId;
  const body = await req.json();

  try {
    const appointment = await prisma.visitorAppointment.create({
      data: {
        tenantId,
        fullName: body.fullName,
        phone: body.phone,
        email: body.email,
        company: body.company,
        hostId: body.hostId,
        plannedDate: new Date(body.plannedDate),
        purpose: body.purpose,
        status: "PENDING",
      },
    });

    if (body.email) {
      const host = body.hostId
        ? await prisma.user.findUnique({
            where: { id: body.hostId },
            select: { firstName: true, lastName: true, username: true },
          })
        : null;
      const hostName = host
        ? `${host.firstName || ""} ${host.lastName || ""}`.trim() || host.username || "Ev sahibi"
        : "Ev sahibi";
      void notifyVisitorInvitation(tenantId, body.email, {
        appointmentId: appointment.id,
        visitorName: body.fullName,
        hostName,
        visitDate: new Date(body.plannedDate),
      });
    }

    return NextResponse.json(appointment);
  } catch {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
