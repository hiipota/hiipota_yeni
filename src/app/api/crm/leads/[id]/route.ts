import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const lead = await (prisma as any).crmLead.findUnique({
    where: { id: params.id },
    include: {
      activities: {
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: { firstName: true, lastName: true }
          }
        }
      },
      reminders: {
        where: { isCompleted: false },
        orderBy: { dueDate: "asc" }
      },
      assignedTo: {
        select: { firstName: true, lastName: true }
      }
    }
  });

  if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  return NextResponse.json(lead);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const oldLead = await (prisma as any).crmLead.findUnique({ where: { id: params.id } });

  const lead = await (prisma as any).crmLead.update({
    where: { id: params.id },
    data: body
  });

  // Log status change if status updated
  if (body.status && body.status !== oldLead?.status) {
    await (prisma as any).crmActivity.create({
      data: {
        tenantId: lead.tenantId,
        leadId: lead.id,
        userId: session.user.id,
        type: "STATUS_CHANGE",
        content: `Durum güncellendi: ${oldLead?.status} -> ${body.status}`
      }
    });
  }

  return NextResponse.json(lead);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await (prisma as any).crmLead.update({
    where: { id: params.id },
    data: { isDeleted: true }
  });

  return NextResponse.json({ success: true });
}
