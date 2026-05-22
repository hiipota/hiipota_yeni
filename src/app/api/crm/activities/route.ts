import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const tenantId = (session.user as any).tenantId;

  const activity = await prisma.crmActivity.create({
    data: {
      ...body,
      tenantId,
      userId: session.user.id,
    },
  });

  // Update last contact and note on lead
  const updateData: any = {
    lastContactAt: new Date(),
    lastNote: body.content,
  };

  if (body.type === 'VISIT') {
    updateData.lastVisitAt = new Date();
  }

  await prisma.crmLead.update({
    where: { id: body.leadId },
    data: updateData
  });

  return NextResponse.json(activity);
}
