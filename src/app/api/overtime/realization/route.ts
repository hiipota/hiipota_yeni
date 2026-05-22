import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { differenceInMinutes } from "date-fns";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const body = await req.json();
    const { preApprovalId, actualStart, actualEnd, notes } = body;

    // 1. Ön Onayı Kontrol Et
    const preApproval = await (prisma as any).overtimePreApproval.findUnique({
      where: { id: preApprovalId, tenantId: tenantId! }
    });

    if (!preApproval) return NextResponse.json({ error: "Ön onay bulunamadı" }, { status: 404 });
    if (preApproval.status !== "APPROVED") {
      return NextResponse.json({ error: "Yalnızca onaylanmış ön talepler için gerçekleşme girilebilir" }, { status: 400 });
    }

    // 2. Süre Hesapla
    const start = new Date(actualStart);
    const end = new Date(actualEnd);
    let diffMinutes = differenceInMinutes(end, start);
    
    if (diffMinutes <= 0) return NextResponse.json({ error: "Bitiş zamanı başlangıçtan sonra olmalıdır" }, { status: 400 });

    // 3. Şirket Ayarlarını Al
    const config = await (prisma as any).overtimeConfig.findUnique({ where: { tenantId: tenantId! } });
    
    // 4. Otomatik Mola Düşme (7.5 saat üzeri çalışma için 1 saat mola)
    let actualHours = diffMinutes / 60;
    if (actualHours > 7.5) {
      actualHours -= 1.0; // 1 saat mola düşülür
    }

    // 5. Eşik Kontrolü (Örn: 30dk altındaki mesailer sayılmasın)
    if (config && actualHours * 60 < config.overtimeThresholdMinutes) {
      return NextResponse.json({ error: `Mesai süresi minimum eşiğin (${config.overtimeThresholdMinutes} dk) altında.` }, { status: 400 });
    }

    // 6. Gerçekleşme Kaydını Oluştur
    const realization = await (prisma as any).overtimeRealization.create({
      data: {
        preApprovalId,
        actualStart: start,
        actualEnd: end,
        actualHours,
        notes,
        status: config?.postApprovalRequired ? "PENDING" : "APPROVED",
        approvedAt: config?.postApprovalRequired ? null : new Date(),
      }
    });

    // 7. Eğer otomatik onaylandıysa bütçeyi güncelle
    if (!config?.postApprovalRequired) {
      const employee = await prisma.employee.findUnique({ where: { id: preApproval.employeeId } });
      const dept = await (prisma as any).department.findFirst({ where: { tenantId: tenantId!, name: employee?.department || "" } });
      
      if (dept) {
        await (prisma as any).overtimeBudget.updateMany({
          where: {
            tenantId: tenantId!,
            departmentId: dept.id,
            year: start.getFullYear(),
            month: start.getMonth() + 1
          },
          data: { usedHours: { increment: actualHours } }
        });
      }
    }

    // Audit Log
    await (prisma as any).overtimeAuditLog.create({
      data: {
        tenantId: tenantId!,
        employeeId: session.user.id!,
        actionType: "REALIZATION_SUBMIT",
        newValue: JSON.stringify({ id: realization.id, actualHours }),
      }
    });

    return NextResponse.json({ realization, message: config?.postApprovalRequired ? "Mesai gerçekleşmesi kaydedildi, yönetici onayı bekleniyor." : "Mesai gerçekleşmesi onaylandı." });

  } catch (error) {
    console.error("[POST /api/overtime/realization]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
