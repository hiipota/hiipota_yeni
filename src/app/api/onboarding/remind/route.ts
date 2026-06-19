import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

const MANAGE_ROLES = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"];

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = session.user as any;
  if (!MANAGE_ROLES.includes(user.role))
    return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });

  const body = await req.json();
  const { employeeId, employeeIds, bulk = false } = body;
  const tenantId = (session.user as any).tenantId;

  if (!tenantId) {
    return NextResponse.json({ error: "Tenant ID bulunamadı" }, { status: 400 });
  }

  try {
    let targetEmployees: any[] = [];

    if (bulk) {
      // Tüm çalışanlara toplu hatırlatma
      targetEmployees = await prisma.employee.findMany({
        where: { tenantId },
      });
    } else if (employeeIds && Array.isArray(employeeIds) && employeeIds.length > 0) {
      // Seçili çalışanlara hatırlatma
      targetEmployees = await prisma.employee.findMany({
        where: { id: { in: employeeIds }, tenantId },
      });
    } else if (employeeId) {
      // Tek çalışana hatırlatma
      targetEmployees = await prisma.employee.findMany({
        where: { id: employeeId, tenantId },
      });
    } else {
      return NextResponse.json(
        { error: "employeeId, employeeIds veya bulk parametresi gereklidir" },
        { status: 400 }
      );
    }

    for (const emp of targetEmployees) {
      // 1. Sistem bildirimi oluştur
      const user = await prisma.user.findFirst({ where: { email: emp.email } });
      if (user) {
        await prisma.notification.create({
          data: {
            userId: user.id,
            title: "Eksik Evrak Hatırlatması",
            content:
              "İşe giriş süreciniz için bazı zorunlu evraklarınız eksik görünüyor. Lütfen en kısa sürede tamamlayınız.",
            type: "WARNING",
            link: "/panel/profile/documents",
          },
        });
      }

      // 2. E-posta kuyruğuna ekle
      await (prisma as any).emailQueue.create({
        data: {
          tenantId,
          to: emp.email,
          subject: "İşe Giriş Evraklarınız Hakkında Önemli Hatırlatma",
          body: `Sayın ${emp.firstName} ${emp.lastName}, işe giriş sürecinizin tamamlanması için sistemimizde eksik görünen belgelerinizi en kısa sürede iletmenizi rica ederiz.`,
          status: "PENDING",
        },
      });
    }

    return NextResponse.json({ success: true, count: targetEmployees.length });
  } catch (error) {
    console.error("Hatırlatma Hatası:", error);
    return NextResponse.json(
      { error: "Hatırlatma gönderilemedi" },
      { status: 500 }
    );
  }
}