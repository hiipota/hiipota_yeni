import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const { id } = params;
    const { reason } = await req.json();

    if (!reason || reason.trim() === "") return NextResponse.json({ error: "İptal nedeni zorunludur" }, { status: 400 });

    const request = await prisma.leaveRequest.findFirst({
      where: { id, tenantId: tenantId! },
      include: { leaveType: true, employee: true },
    });

    if (!request) return NextResponse.json({ error: "İzin talebi bulunamadı" }, { status: 404 });

    // Yetki kontrolü
    const employee = await prisma.employee.findFirst({ where: { email: session.user.email ?? "", tenantId: tenantId! } });
    if (!employee || employee.id !== request.employeeId) {
      return NextResponse.json({ error: "Sadece kendi izin taleplerinizi iptal edebilirsiniz" }, { status: 403 });
    }

    if (request.status === "CANCELLED") return NextResponse.json({ error: "Zaten iptal edilmiş" }, { status: 400 });

    // --- AY KİLİDİ KONTROLÜ ---
    const config = await prisma.leaveConfig.findUnique({ where: { tenantId: tenantId! } });
    if (!config?.allowPastLeaveCancellation) {
      const now = new Date();
      const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      if (new Date(request.startDate) < currentMonthStart) {
        return NextResponse.json({ error: "Geçmiş aylara ait izinler iptal edilemez. Lütfen İK ile iletişime geçiniz." }, { status: 403 });
      }
    }

    await prisma.$transaction(async (tx) => {
      // Talebi güncelle - BAKİYE İADESİ BURADA YAPILMIYOR
      await tx.leaveRequest.update({
        where: { id },
        data: {
          status: "CANCELLED",
          cancellationReason: reason,
          cancelledAt: new Date(),
          cancelledBy: session.user.id,
          isCancelFormReceived: false
        }
      });

      // Audit Log
      await tx.leaveAuditLog.create({
        data: { 
          tenantId: tenantId!, 
          leaveRequestId: id, 
          action: "CANCEL_REQUESTED", 
          actorId: session.user.id!, 
          actorRole: session.user.role,
          details: JSON.stringify({ reason })
        },
      });
      
      // Onaycılara bildirim
      const approvals = await tx.leaveApproval.findMany({ where: { leaveRequestId: id }, include: { approver: true } });
      for (const approval of approvals) {
        if (approval.approver?.userId) {
          await tx.notification.create({
            data: {
              userId: approval.approver.userId,
              title: "İzin Talebi İptal Edildi",
              content: `${request.employee.firstName} ${request.employee.lastName} izin talebini iptal etti.`,
              type: "LEAVE_CANCELLED",
              category: "LEAVE",
              targetId: id
            }
          });
        }
      }
    });

    return NextResponse.json({ success: true, message: "İptal talebi alındı. Formu İK'ya teslim ettiğinizde bakiyeniz iade edilecektir." });

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
