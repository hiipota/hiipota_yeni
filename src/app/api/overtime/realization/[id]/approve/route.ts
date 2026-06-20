import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { mailApproved, mailRejected, getCompanyName } from "@/lib/mail-studio/approval-mail";

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
  const MANAGE_ROLES = ["SUPER_ADMIN","COMPANY_ADMIN","HR_ADMIN","MANAGER"];
  if (!session || !MANAGE_ROLES.includes(session.user.role)) {
    return NextResponse.json({ error: "Yetki yetersiz" }, { status: 403 });
  }

    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const { id } = await params;
    const body = await req.json();
    const { status } = body; // APPROVED | REJECTED

    const realization = await (prisma as any).overtimeRealization.findUnique({
      where: { id, tenantId: tenantId! },
      include: { preApproval: { include: { employee: true } } }
    });

    if (!realization) return NextResponse.json({ error: "Kayıt bulunamadı" }, { status: 404 });

    const updated = await (prisma as any).overtimeRealization.update({
      where: { id },
      data: { 
        status,
        approvedById: session.user.id
      }
    });

    // 6. Öneri: Yemek/Servis Otomasyonu (2 saat üzeri mesai)
    let extraActions = [];
    if (status === "APPROVED" && realization.actualHours >= 2) {
      extraActions.push({
        type: "MEAL_ORDER",
        message: "2 saat üzeri mesai onaylandı. Yemek çeki/siparişi otomatik tanımlandı."
      });
    }

    const emp = realization.preApproval?.employee;
    if (emp?.email) {
      const companyName = await getCompanyName(tenantId!);
      const mailCtx = {
        module: "overtime" as const,
        tenantId: tenantId!,
        entityId: realization.id,
        employeeId: emp.id,
        employee: {
          firstName: emp.firstName,
          lastName: emp.lastName,
          email: emp.email,
          department: emp.department,
        },
        companyName,
        details: `Gerçekleşen mesai: ${realization.actualHours} saat`,
        portalPath: "/panel/overtime",
        extra: {
          hours: String(realization.actualHours),
          overtime_date: new Date(realization.actualDate || realization.createdAt).toLocaleDateString("tr-TR"),
          overtime_type: "Gerçekleşme",
        },
        referenceId: realization.id,
      };
      if (status === "APPROVED") {
        void mailApproved(mailCtx, emp.email);
      } else {
        void mailRejected(mailCtx, emp.email);
      }
    }

    return NextResponse.json({
      realization: updated, 
      message: status === "APPROVED" ? "Gerçekleşme onaylandı." : "Gerçekleşme reddedildi.",
      extraActions
    });

  } catch (error) {
    console.error("[PUT /api/overtime/realization/[id]/approve]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
