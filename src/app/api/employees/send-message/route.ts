import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { type, employeeIds, subject, body } = await req.json();
  if (!type || !employeeIds?.length || !body) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const tid = (session.user as any).tenantId;
  
  // Simülasyon: gerçek gönderim yapmıyoruz, sadece log kaydı tutuyoruz
  const employees = await prisma.employee.findMany({
    where: { id: { in: employeeIds } },
    select: { id: true, firstName: true, lastName: true, email: true, phone: true },
  });

  // EmailQueue'ya ekle (simülasyon olarak SIMULATED statüsü ile)
  if (type === "email" && tid) {
    const queueItems = employees.map(emp => ({
      tenantId: tid,
      to: emp.email,
      subject: subject || "Bilgilendirme",
      body: body.replace("{AD}", emp.firstName).replace("{SOYAD}", emp.lastName),
      status: "SIMULATED",
    }));

    for (const item of queueItems) {
      await prisma.emailQueue.create({ data: item });
    }
  }

  return NextResponse.json({
    success: true,
    sent: employees.length,
    mode: "simulation",
    message: `${employees.length} kişiye ${type === "email" ? "e-posta" : "SMS"} gönderildi (simülasyon)`,
  });
}
