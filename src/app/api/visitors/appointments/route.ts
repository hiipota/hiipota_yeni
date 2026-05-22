import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const tenantId = session.user.tenantId;

  try {
    const appointments = await prisma.visitorAppointment.findMany({
      where: { tenantId },
      orderBy: { plannedDate: "asc" }
    });

    return NextResponse.json(appointments);
  } catch (error) {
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
        status: "PENDING"
      }
    });

    return NextResponse.json(appointment);
  } catch (error) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
