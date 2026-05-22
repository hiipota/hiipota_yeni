import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEFAULT_EMPLOYEE_FIELDS } from "@/lib/employee-fields";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const tenantId = searchParams.get("tenantId") || session.user.tenantId;

  if (!tenantId) return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });

  const tenant = await (prisma.tenant as any).findUnique({
    where: { id: tenantId },
    select: { employeeFieldsConfig: true }
  });

  if (!tenant) return NextResponse.json({ error: "Tenant not found" }, { status: 404 });

  let config = DEFAULT_EMPLOYEE_FIELDS;
  try {
    const savedConfig = JSON.parse(tenant.employeeFieldsConfig || "[]");
    if (savedConfig && Array.isArray(savedConfig) && savedConfig.length > 0) {
      config = savedConfig;
    }
  } catch (e) {
    console.error("Error parsing employeeFieldsConfig:", e);
  }

  return NextResponse.json({ config });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !["SUPER_ADMIN", "COMPANY_ADMIN"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { tenantId, config } = await req.json();
  const targetTenantId = tenantId || session.user.tenantId;

  if (!targetTenantId) return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });

  await (prisma.tenant as any).update({
    where: { id: targetTenantId },
    data: { employeeFieldsConfig: JSON.stringify(config) }
  });

  return NextResponse.json({ success: true });
}
