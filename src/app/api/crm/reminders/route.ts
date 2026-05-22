import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tenantId = (session.user as any).tenantId;

  const reminders = await prisma.crmReminder.findMany({
    where: {
      tenantId,
      isCompleted: false,
    },
    include: {
      lead: {
        select: { companyName: true }
      }
    },
    orderBy: {
      dueDate: "asc",
    },
  });

  return NextResponse.json(reminders);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const tenantId = (session.user as any).tenantId;

  const reminder = await prisma.crmReminder.create({
    data: {
      ...body,
      tenantId,
      userId: session.user.id,
      dueDate: new Date(body.dueDate),
    },
  });

  return NextResponse.json(reminder);
}
