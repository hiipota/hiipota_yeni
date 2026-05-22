import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Şablon Sil
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  if (session.user.role !== "SUPER_ADMIN" && session.user.role !== "COMPANY_ADMIN") {
    return NextResponse.json({ error: "Silme yetkiniz yok" }, { status: 403 });
  }

  await prisma.workflowStepTemplate.deleteMany({ where: { workflowTemplateId: params.id } });
  await prisma.workflowTemplate.delete({ where: { id: params.id } });

  return NextResponse.json({ success: true });
}

// Şablon Güncelle
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  if (session.user.role !== "SUPER_ADMIN" && session.user.role !== "COMPANY_ADMIN") {
    return NextResponse.json({ error: "Güncelleme yetkiniz yok" }, { status: 403 });
  }

  const body = await req.json();
  const { name, type, steps, isActive } = body;

  const template = await prisma.workflowTemplate.update({
    where: { id: params.id },
    data: {
      name,
      type,
      isActive,
      steps: {
        deleteMany: {}, // Mevcut adımları silip yenilerini ekliyoruz (en basit yol)
        create: steps.map((s: any, idx: number) => ({
          questionText: s.questionText,
          description: s.description,
          approverDescription: s.approverDescription,
          executorDescription: s.executorDescription,
          department: s.department,
          order: idx + 1,
          startDate: s.startDate ? new Date(s.startDate) : null,
          endDate: s.endDate ? new Date(s.endDate) : null
        }))
      }
    },
    include: { steps: true }
  });

  return NextResponse.json({ success: true, template });
}
