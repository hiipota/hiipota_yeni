import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const { stepId } = await req.json();
  if (!stepId) return NextResponse.json({ error: "Eksik parametre" }, { status: 400 });

  const customStep = await prisma.workflowStepTemplate.findUnique({
    where: { id: stepId },
    include: { workflowTemplate: true }
  });

  if (!customStep) return NextResponse.json({ error: "Madde bulunamadı" }, { status: 404 });

  // Find the global template for this type
  const globalTemplate = await prisma.workflowTemplate.findFirst({
    where: { tenantId: null, type: customStep.workflowTemplate.type }
  });

  if (!globalTemplate) return NextResponse.json({ error: "Global şablon bulunamadı" }, { status: 500 });

  // Get max order
  const maxOrderStep = await prisma.workflowStepTemplate.findFirst({
    where: { workflowTemplateId: globalTemplate.id },
    orderBy: { order: 'desc' }
  });
  const newOrder = maxOrderStep ? maxOrderStep.order + 1 : 1;

  // Add to global
  const newGlobalStep = await prisma.workflowStepTemplate.create({
    data: {
      workflowTemplateId: globalTemplate.id,
      questionText: customStep.questionText,
      description: customStep.description,
      approverDescription: customStep.approverDescription,
      executorDescription: customStep.executorDescription,
      department: customStep.department,
      order: newOrder
    }
  });

  // Link the custom step to the global step so it's no longer 'custom'
  await prisma.workflowStepTemplate.update({
    where: { id: stepId },
    data: { globalStepId: newGlobalStep.id }
  });

  return NextResponse.json({ success: true, newGlobalStep });
}
