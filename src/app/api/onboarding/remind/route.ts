import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { employeeId, bulk = false } = await req.json();
  const tenantId = session.user.tenantId;

  try {
    const tenantIdStr = tenantId as string;
    const targetEmployees = bulk 
      ? await prisma.employee.findMany({ where: { tenantId: tenantIdStr } }) 
      : await prisma.employee.findMany({ where: { id: employeeId, tenantId: tenantIdStr } });

    for (const emp of targetEmployees) {
      // 1. Create a System Notification for the employee
      const user = await prisma.user.findFirst({ where: { email: emp.email } });
      if (user) {
        await prisma.notification.create({
          data: {
            userId: user.id,
            title: "Eksik Evrak Hatırlatması",
            content: "İşe giriş süreciniz için bazı zorunlu evraklarınız eksik görünüyor. Lütfen en kısa sürede tamamlayınız.",
            type: "WARNING",
            link: "/panel/profile/documents"
          }
        });
      }

      // 2. Queue an Email (Mocking the real mail send)
      await (prisma as any).emailQueue.create({
        data: {
          tenantId: tenantId as string,
          to: emp.email,
          subject: "İşe Giriş Evraklarınız Hakkında Önemli Hatırlatma",
          body: `Sayın ${emp.firstName} ${emp.lastName}, işe giriş sürecinizin tamamlanması için sistemimizde eksik görünen belgelerinizi en kısa sürede iletmenizi rica ederiz.`,
          status: "PENDING"
        }
      });
    }

    return NextResponse.json({ success: true, count: targetEmployees.length });
  } catch (error) {
    console.error("Reminder Error:", error);
    return NextResponse.json({ error: "Hatırlatma gönderilemedi" }, { status: 500 });
  }
}
