import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isCompanyLevelAdmin, isSuperAdmin, resolveScopedTenantId } from "@/lib/tenant-auth";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  const { searchParams } = new URL(req.url);
  const scope = resolveScopedTenantId(session, searchParams.get("tenantId"));
  if (!scope.ok) {
    return NextResponse.json({ error: scope.error }, { status: scope.status });
  }

  try {
    let config = await prisma.visitorConfig.findUnique({
      where: { tenantId: scope.tenantId },
    });

    if (!config) {
      config = await prisma.visitorConfig.create({
        data: {
          tenantId: scope.tenantId,
          fieldsJson: JSON.stringify([
            { id: "fullName", label: "Ad Soyad", type: "text", required: true, isStandard: true, active: true },
            { id: "company", label: "Şirket", type: "text", required: false, isStandard: true, active: true },
            { id: "phone", label: "Telefon", type: "tel", required: false, isStandard: true, active: true },
          ]),
          purposesJson: JSON.stringify([
            { id: "MEETING", label: "Toplantı", icon: "Users" },
            { id: "INTERVIEW", label: "Mülakat", icon: "UserPlus" },
            { id: "MAINTENANCE", label: "Teknik Servis", icon: "HardHat" },
            { id: "DELIVERY", label: "Kargo / Teslimat", icon: "Truck" },
            { id: "OTHER", label: "Diğer", icon: "MessageSquare" },
          ]),
          authorizedEmployeeIds: "[]",
        },
      });
    }

    return NextResponse.json(config);
  } catch (error) {
    console.error("Visitor Config GET Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const { searchParams } = new URL(req.url);

  if (!session?.user) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  if (!isSuperAdmin(session) && !isCompanyLevelAdmin(session)) {
    return NextResponse.json({ error: "Yetkisiz işlem" }, { status: 403 });
  }

  const scope = resolveScopedTenantId(session, searchParams.get("tenantId"));
  if (!scope.ok) {
    return NextResponse.json({ error: scope.error }, { status: scope.status });
  }

  const body = await req.json();

  try {
    const config = await prisma.visitorConfig.upsert({
      where: { tenantId: scope.tenantId },
      update: {
        fieldsJson: body.fieldsJson,
        purposesJson: body.purposesJson,
        authorizedEmployeeIds: body.authorizedEmployeeIds,
      },
      create: {
        tenantId: scope.tenantId,
        fieldsJson: body.fieldsJson || "[]",
        purposesJson: body.purposesJson || "[]",
        authorizedEmployeeIds: body.authorizedEmployeeIds || "[]",
      },
    });

    return NextResponse.json(config);
  } catch (error) {
    console.error("Visitor Config POST Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
