import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getOnboardingTracking } from '@/lib/onboarding';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const user = session.user as any;
  let tenantId = user.role === "SUPER_ADMIN" ? searchParams.get("tenantId") : user.tenantId;

  if (!tenantId && user.role === "SUPER_ADMIN") {
    const firstTenant = await prisma.tenant.findFirst({ select: { id: true } });
    tenantId = firstTenant?.id || null;
  }

  if (!tenantId) return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });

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

  const body = await req.json();
  const { fileId, status, note, expiryDate } = body;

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

  const body = await req.json();
  const { fileIds, status } = body;

  if (!fileIds || !Array.isArray(fileIds) || fileIds.length === 0) {
    return NextResponse.json({ error: "fileIds dizisi gereklidir" }, { status: 400 });
  }

  if (!status) {
    return NextResponse.json({ error: "status alanı gereklidir" }, { status: 400 });
  }

  try {
    const result = await (prisma as any).employeeOnboardingFile.updateMany({
      where: { id: { in: fileIds } },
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