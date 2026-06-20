import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import {
  assertResourceTenant,
  isCompanyLevelAdmin,
  isSuperAdmin,
} from "@/lib/tenant-auth";
import { broadcastSurveyInvitations } from "@/lib/mail-studio/event-mail";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const survey = await prisma.survey.findUnique({
    where: { id },
    include: { questions: { orderBy: { order: "asc" } } },
  });
  if (!survey) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (!assertResourceTenant(session, survey.tenantId)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  return NextResponse.json({ survey });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const authorizedModules = (session.user as any).authorizedModules || [];
  const isSuperAdminUser = isSuperAdmin(session);
  const isCompanyAdminUser = isCompanyLevelAdmin(session);
  const hasModuleAccess = authorizedModules.includes("surveys");

  const survey = await prisma.survey.findUnique({ where: { id } });
  if (!survey) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (!isSuperAdminUser) {
    if (!assertResourceTenant(session, survey.tenantId)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }
    if (!isCompanyAdminUser && !hasModuleAccess) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }
  }

  const body = await req.json();
  const becomingActive = body.status === "ACTIVE" && survey.status !== "ACTIVE";
  await prisma.survey.update({ where: { id }, data: body });

  if (becomingActive) {
    const updated = await prisma.survey.findUnique({
      where: { id },
      include: { questions: { select: { id: true } } },
    });
    if (updated) {
      void broadcastSurveyInvitations(updated.tenantId, updated);
    }
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const authorizedModules = (session.user as any).authorizedModules || [];
  const isSuperAdminUser = isSuperAdmin(session);
  const isCompanyAdminUser = isCompanyLevelAdmin(session);
  const hasModuleAccess = authorizedModules.includes("surveys");

  const survey = await prisma.survey.findUnique({ where: { id } });
  if (!survey) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (!isSuperAdminUser) {
    if (!assertResourceTenant(session, survey.tenantId)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }
    if (!isCompanyAdminUser && !hasModuleAccess) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }
  }

  await prisma.survey.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
