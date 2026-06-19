import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getOnboardingTracking } from '@/lib/onboarding';
import { resolveManagedTenantId } from '@/lib/tenant-auth';

const MANAGE_ROLES = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"];

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = session.user as any;
  if (!MANAGE_ROLES.includes(user.role))
    return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const scope = await resolveManagedTenantId(session, searchParams.get("tenantId"), async () => {
    const firstTenant = await prisma.tenant.findFirst({ select: { id: true } });
    return firstTenant?.id || null;
  });
  if (!scope.ok) {
    return NextResponse.json({ error: scope.error }, { status: scope.status });
  }
  const tenantId = scope.tenantId;

  try {
    const data = await getOnboardingTracking(tenantId);

    const employeeId = searchParams.get("employeeId");
    if (employeeId) {
      const filtered = data.employees.filter((r: any) => r.id === employeeId);
      return NextResponse.json({ employees: filtered, mandatoryTemplates: data.mandatoryTemplates });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Onboarding Tracking Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = session.user as any;
  if (!MANAGE_ROLES.includes(user.role))
    return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });

  const body = await req.json();
  const { fileId, status, note, expiryDate } = body;

  const fileTenantId = async (id: string) => {
    const file = await (prisma as any).employeeOnboardingFile.findUnique({
      where: { id },
      include: { employee: true }
    });
    return file?.employee?.tenantId;
  };

  if (user.role !== "SUPER_ADMIN") {
    const tId = await fileTenantId(fileId);
    if (tId !== user.tenantId) {
      return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });
    }
  }

  try {
    await (prisma as any).employeeOnboardingFile.update({
      where: { id: fileId },
      data: {
        status,
        note,
        receivedAt: status === "APPROVED" ? new Date() : undefined,
        expiryDate: expiryDate ? new Date(expiryDate) : undefined,
      },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Güncelleme başarısız" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = session.user as any;
  if (!MANAGE_ROLES.includes(user.role))
    return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });

  const body = await req.json();
  const { fileIds, status, expiryDate } = body;

  if (!fileIds || !Array.isArray(fileIds) || fileIds.length === 0) {
    return NextResponse.json({ error: "fileIds dizisi gereklidir" }, { status: 400 });
  }

  if (!status) {
    return NextResponse.json({ error: "status alanı gereklidir" }, { status: 400 });
  }

  let validFileIds = fileIds;
  if (user.role !== "SUPER_ADMIN") {
    const files = await (prisma as any).employeeOnboardingFile.findMany({
      where: { id: { in: fileIds } },
      include: { employee: true }
    });
    validFileIds = files.filter((f: any) => f.employee?.tenantId === user.tenantId).map((f: any) => f.id);
  }

  if (validFileIds.length === 0) {
    return NextResponse.json({ error: "İşlem yapılacak yetkili dosya bulunamadı" }, { status: 403 });
  }

  try {
    const result = await (prisma as any).employeeOnboardingFile.updateMany({
      where: { id: { in: validFileIds } },
      data: {
        status,
        receivedAt: status === "APPROVED" ? new Date() : undefined,
        expiryDate: expiryDate ? new Date(expiryDate) : undefined,
      },
    });
    return NextResponse.json({ success: true, count: result.count });
  } catch (error) {
    console.error("Toplu güncelleme hatası:", error);
    return NextResponse.json({ error: "Toplu güncelleme başarısız" }, { status: 500 });
  }
}