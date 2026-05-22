import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Şablonları Listele
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const { searchParams } = req.nextUrl;
  const type = searchParams.get("type");
  
  let tenantId = session.user.role === "SUPER_ADMIN" ? null : session.user.tenantId;
  const queryTenantId = searchParams.get("tenantId");
  if (session.user.role === "SUPER_ADMIN" && queryTenantId) {
    tenantId = queryTenantId;
  }

  if (tenantId) {
    const types = ["ONBOARDING", "OFFBOARDING", "INTERNAL"];
    for (const t of types) {
      const existing = await prisma.workflowTemplate.findFirst({
        where: { tenantId, type: t }
      });
      if (!existing) {
        const globalTemplate = await prisma.workflowTemplate.findFirst({
          where: { tenantId: null, type: t },
          include: { steps: true }
        });
        if (globalTemplate) {
          await prisma.workflowTemplate.create({
            data: {
              tenantId,
              name: globalTemplate.name,
              type: globalTemplate.type,
              isActive: true,
              steps: {
                create: globalTemplate.steps.map(s => ({
                  questionText: s.questionText,
                  description: s.description,
                  approverDescription: s.approverDescription,
                  executorDescription: s.executorDescription,
                  department: s.department,
                  order: s.order,
                  globalStepId: s.id
                }))
              }
            }
          });
        }
      }
    }
  }

  const whereClause: any = {
    tenantId,
    isActive: true
  };

  if (type) {
    whereClause.type = type;
  }

  const templates = await prisma.workflowTemplate.findMany({
    where: whereClause,
    select: {
      id: true,
      name: true,
      type: true,
      isActive: true,
      createdAt: true,
      steps: {
        where: { isActive: true },
        select: {
          id: true,
          questionText: true,
          description: true,
          approverDescription: true,
          executorDescription: true,
          department: true,
          order: true
        },
        orderBy: { order: "asc" }
      }
    },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ templates });
}

// Yeni Şablon ve Sorular Ekle
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  if (session.user.role !== "SUPER_ADMIN" && session.user.role !== "COMPANY_ADMIN") {
     return NextResponse.json({ error: "Şablon ekleme yetkiniz yok" }, { status: 403 });
  }

  const body = await req.json();
  const { name, type, steps } = body; 

  if (!name || !type || !steps || !Array.isArray(steps)) {
    return NextResponse.json({ error: "Eksik veya hatalı parametre" }, { status: 400 });
  }

  const template = await prisma.workflowTemplate.create({
    data: {
      tenantId: session.user.tenantId,
      name,
      type,
      steps: {
        create: steps.map((s: any) => ({
          questionText: s.questionText,
          description: s.description,
          approverDescription: s.approverDescription,
          executorDescription: s.executorDescription,
          department: s.department,
          startDate: s.startDate ? new Date(s.startDate) : null,
          endDate: s.endDate ? new Date(s.endDate) : null
        }))
      }
    },
    include: { steps: true }
  });

  return NextResponse.json({ success: true, template });
}