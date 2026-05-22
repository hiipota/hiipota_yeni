import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Workflow Ayarlarını Güncelle (settingsJson)
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  if (session.user.role !== "SUPER_ADMIN" && session.user.role !== "COMPANY_ADMIN") {
     return NextResponse.json({ error: "Yetkiniz yok" }, { status: 403 });
  }

  const body = await req.json();
  const { daily_email_limit, reminder_interval_hours, token_expiry_hours } = body;

  const tenantId = session.user.tenantId;
  if (!tenantId) return NextResponse.json({ error: "TenantId required" }, { status: 400 });

  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId }
  });

  if (!tenant) return NextResponse.json({ error: "Şirket bulunamadı" }, { status: 404 });

  let settings = {};
  try {
    settings = JSON.parse(tenant.settingsJson || "{}");
  } catch (e) {}

  settings = {
    ...settings,
    personelMovements: {
      daily_email_limit: daily_email_limit || 50,
      reminder_interval_hours: reminder_interval_hours || 24,
      token_expiry_hours: token_expiry_hours || 24
    }
  };

  await prisma.tenant.update({
    where: { id: tenant.id },
    data: { settingsJson: JSON.stringify(settings) }
  });

  return NextResponse.json({ success: true, settings: settings });
}
