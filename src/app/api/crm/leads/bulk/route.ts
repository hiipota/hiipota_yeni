import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tenantId = (session.user as any).tenantId;
  const { ids, status, assignedToId } = await req.json();

  if (!ids || !Array.isArray(ids)) {
    return NextResponse.json({ error: "Invalid IDs" }, { status: 400 });
  }

  try {
    const updateData: any = {};
    if (status) updateData.status = status;
    if (assignedToId) updateData.assignedToId = assignedToId;

    const result = await (prisma as any).crmLead.updateMany({
      where: {
        id: { in: ids },
        tenantId
      },
      data: updateData
    });

    return NextResponse.json({ success: true, count: result.count });
  } catch (error) {
    return NextResponse.json({ error: (error as any).message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tenantId = (session.user as any).tenantId;
  const { ids, templateId, subject, body } = await req.json();

  if (!ids || !Array.isArray(ids)) {
    return NextResponse.json({ error: "Invalid IDs" }, { status: 400 });
  }

  try {
    // In a real system, this would integrate with an email service (SendGrid, Postmark, etc.)
    // For now, we simulate sending and log the activity
    const leads = await (prisma as any).crmLead.findMany({
      where: { id: { in: ids }, tenantId },
      select: { id: true, email: true, contactPerson: true }
    });

    const activities = leads.map((lead: any) => ({
      leadId: lead.id,
      tenantId,
      type: 'EMAIL',
      content: `Toplu E-Posta Gönderildi: ${subject}`,
      performedById: session.user.id
    }));

    await (prisma as any).crmActivity.createMany({
      data: activities
    });

    return NextResponse.json({ success: true, count: leads.length });
  } catch (error) {
    return NextResponse.json({ error: (error as any).message }, { status: 500 });
  }
}
