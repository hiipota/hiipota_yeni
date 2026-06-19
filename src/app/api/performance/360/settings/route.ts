import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const tenantId = session.user.tenantId;

  try {
    const settings = await prisma.evaluationSettings.findUnique({
      where: { tenantId },
    });

    const smsSettings = await prisma.evalSmsSetting.findMany({
      where: { tenantId },
    });

    return NextResponse.json({
      settings: settings || {
        weightSelf: 20,
        weightManager: 40,
        weightSubordinate: 15,
        weightPeer: 15,
        weightColleague: 10,
        weightExternal: 10,
        minSubordinate: 2,
        maxSubordinate: 5,
        minPeer: 1,
        maxPeer: 3,
        minColleague: 1,
        maxColleague: 3,
        minExternal: 0,
        maxExternal: 2,
        evaluationDurationDays: 15,
        reminderStartDay: 4,
        allowEmployeeEvaluateManager: false,
      },
      smsSettings,
    });
  } catch (error) {
    console.error("360 Settings GET Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const MANAGE_ROLES = ["SUPER_ADMIN","COMPANY_ADMIN","HR_ADMIN"];
  if (!session || !MANAGE_ROLES.includes(session.user.role)) {
    return NextResponse.json({ error: "Yetki yetersiz" }, { status: 403 });
  }

  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const tenantId = session.user.tenantId;
  const data = await req.json();

  try {
    const { settings, smsSettings } = data;

    // Update Evaluation Settings
    const updatedSettings = await prisma.evaluationSettings.upsert({
      where: { tenantId },
      update: {
        ...settings,
        updatedAt: new Date(),
      },
      create: {
        ...settings,
        tenantId,
      },
    });

    // Update SMS Settings (if provided)
    if (smsSettings && Array.isArray(smsSettings)) {
      for (const sms of smsSettings) {
        await prisma.evalSmsSetting.upsert({
          where: {
            tenantId_provider: {
              tenantId,
              provider: sms.provider,
            },
          },
          update: {
            apiKey: sms.apiKey,
            apiSecret: sms.apiSecret,
            senderId: sms.senderId,
            isActive: sms.isActive,
            updatedAt: new Date(),
          },
          create: {
            tenantId,
            provider: sms.provider,
            apiKey: sms.apiKey,
            apiSecret: sms.apiSecret,
            senderId: sms.senderId,
            isActive: sms.isActive,
          },
        });
      }
    }

    // Log Activity
    await (prisma as any).activity.create({
      data: {
        tenantId,
        userId: session.user.id,
        type: "PERFORMANCE_SETTINGS_UPDATED",
        content: "360 Değerlendirme ayarları güncellendi.",
      },
    });

    return NextResponse.json({ success: true, settings: updatedSettings });
  } catch (error) {
    console.error("360 Settings POST Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
