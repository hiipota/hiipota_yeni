import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const survey = await prisma.survey.findUnique({ where: { id }, include: { questions: { orderBy: { order: "asc" } } } });
  if (!survey) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ survey });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const role = (session.user as any).role;
  const authorizedModules = (session.user as any).authorizedModules || [];
  const userTenantId = (session.user as any).tenantId;

  const isSuperAdmin = role === "SUPER_ADMIN";
  const isCompanyAdmin = role === "COMPANY_ADMIN" || role === "ADMIN";
  const hasModuleAccess = authorizedModules.includes("surveys");

  const survey = await prisma.survey.findUnique({ where: { id } });
  if (!survey) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Access Control: Super Admin can do anything, others only in their own tenant
  if (!isSuperAdmin) {
    if (survey.tenantId !== userTenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    if (!isCompanyAdmin && !hasModuleAccess) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await req.json();
  await prisma.survey.update({ where: { id }, data: body });
  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const role = (session.user as any).role;
  const authorizedModules = (session.user as any).authorizedModules || [];
  const userTenantId = (session.user as any).tenantId;

  const isSuperAdmin = role === "SUPER_ADMIN";
  const isCompanyAdmin = role === "COMPANY_ADMIN" || role === "ADMIN";
  const hasModuleAccess = authorizedModules.includes("surveys");

  const survey = await prisma.survey.findUnique({ where: { id } });
  if (!survey) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (!isSuperAdmin) {
    if (survey.tenantId !== userTenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    if (!isCompanyAdmin && !hasModuleAccess) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  await prisma.survey.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
