import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveScopedTenantId, resolveTenantId } from "@/lib/leave-auth";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const tenantId = resolveTenantId(session, req);
    if (!tenantId) return NextResponse.json({ error: "Tenant bulunamadı" }, { status: 400 });

    const mailSettings = await prisma.leaveMailSettings.findUnique({ where: { tenantId } });

    return NextResponse.json({
      settings: mailSettings ?? {
        enableMails: true,
        testModeActive: true,
        corporateFooter: "",
        enableReminders: true,
        reminderFrequencyDays: 3,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

async function saveSettings(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const url = new URL(req.url);
  const scope = resolveScopedTenantId(session, url.searchParams.get("tenantId") ?? session.user.tenantId);
  if (!scope.ok) return NextResponse.json({ error: scope.error }, { status: scope.status });

  const body = await req.json();
  const { enableMails, testModeActive, corporateFooter, enableReminders, reminderFrequencyDays } = body;

  const settings = await prisma.leaveMailSettings.upsert({
    where: { tenantId: scope.tenantId },
    update: {
      enableMails,
      testModeActive,
      corporateFooter,
      enableReminders,
      reminderFrequencyDays,
    },
    create: {
      tenantId: scope.tenantId,
      enableMails: enableMails ?? true,
      testModeActive: testModeActive ?? true,
      corporateFooter: corporateFooter ?? "",
      enableReminders: enableReminders ?? true,
      reminderFrequencyDays: reminderFrequencyDays ?? 3,
    },
  });

  return NextResponse.json({ settings });
}

export async function PATCH(req: NextRequest) {
  try {
    return saveSettings(req);
  } catch (error) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    return saveSettings(req);
  } catch (error) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
