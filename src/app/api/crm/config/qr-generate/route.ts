import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { assertResourceTenant, isCompanyLevelAdmin, isSuperAdmin } from "@/lib/tenant-auth";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = session.user as any;
  const { employeeId, settings } = await req.json();

  // Authorization check (Super Admin, Admin, or CRM Manager)
  const isSuperAdminUser = isSuperAdmin(session);
  const isCompanyAdminUser = isCompanyLevelAdmin(session);
  
  const tenant = await (prisma as any).tenant.findUnique({
    where: { id: user.tenantId },
    select: { moduleManagers: true }
  });
  const managers = JSON.parse(tenant?.moduleManagers || "{}");
  const crmManagers = Array.isArray(managers.crm) ? managers.crm : [];
  const isModuleManager = crmManagers.includes(user.id);

  if (!isSuperAdminUser && !isCompanyAdminUser && !isModuleManager) {
    return NextResponse.json({ error: "Yetkisiz işlem" }, { status: 403 });
  }

  try {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: { user: true }
    });

    if (!employee) return NextResponse.json({ error: "Personel bulunamadı" }, { status: 404 });
    if (!assertResourceTenant(session, employee.tenantId)) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    const qrData = `${settings.targetUrl}${employee.id}?name=${encodeURIComponent(employee.firstName + ' ' + employee.lastName)}&title=${encodeURIComponent(employee.title || '')}`;

    await prisma.employee.update({
      where: { id: employeeId },
      data: {
        qrCodeData: qrData,
        qrDataConfigJson: JSON.stringify(settings)
      }
    });

    return NextResponse.json({ success: true, qrData });
  } catch (error) {
    return NextResponse.json({ error: (error as any).message }, { status: 500 });
  }
}
