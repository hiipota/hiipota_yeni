import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");
    const action = searchParams.get("action"); // APPROVED or REJECTED

    if (!token || !action) {
      return new NextResponse("Geçersiz istek (Token veya aksiyon eksik)", { status: 400 });
    }

    const approval = await prisma.leaveApproval.findFirst({
      where: { actionToken: token, status: "PENDING" },
      include: { leaveRequest: true }
    });

    if (!approval) {
      return new NextResponse("Geçersiz veya süresi dolmuş onay linki.", { status: 404 });
    }

    if (approval.tokenExpiresAt && approval.tokenExpiresAt < new Date()) {
      return new NextResponse("Bu onay linkinin süresi dolmuş.", { status: 410 });
    }

    // Process the action
    const result = await prisma.$transaction(async (tx) => {
        const freshRequest = await tx.leaveRequest.findUnique({ 
        where: { id: approval.leaveRequestId },
        include: { employee: true, leaveType: true, submittedBy: { select: { firstName: true, lastName: true, email: true } } }
      });
      if (!freshRequest || (freshRequest.status !== "PENDING" && freshRequest.status !== "MANAGER_APPROVED")) {
        throw new Error("ALREADY_DECIDED");
      }

      await tx.leaveApproval.update({
        where: { id: approval.id },
        data: { 
          status: action, 
          decidedAt: new Date(),
          tokenUsed: true 
        }
      });

      if (action === "REJECTED") {
        await tx.leaveRequest.update({
          where: { id: approval.leaveRequestId },
          data: { status: "REJECTED", rejectionReason: "Onaylayıcı tarafından reddedildi" },
        });
        return { status: "REJECTED", freshRequest };
      }

      // APPROVED: Sıradaki onaylayıcıyı bul
      const nextApproval = await tx.leaveApproval.findFirst({
        where: { leaveRequestId: approval.leaveRequestId, approverOrder: { gt: approval.approverOrder }, status: "PENDING" },
        orderBy: { approverOrder: "asc" }
      });

      if (nextApproval) {
        await tx.leaveRequest.update({
          where: { id: approval.leaveRequestId },
          data: { status: "MANAGER_APPROVED" }
        });

        // Mail gönder
        const nextApprover = await tx.employee.findUnique({ where: { id: nextApproval.approverId } });
        if (nextApprover?.email) {
           const { sendLeaveMail } = await import("@/lib/leave-mail");
           const submitter = freshRequest.submittedBy
             ? `${freshRequest.submittedBy.firstName ?? ""} ${freshRequest.submittedBy.lastName ?? ""}`.trim() || freshRequest.submittedBy.email || "Yetkili"
             : null;
           const proxyNote = freshRequest.isProxyRequest && submitter
             ? `\n\n⚠ Bu talep, ${submitter} tarafından ${freshRequest.employee.firstName} ${freshRequest.employee.lastName} adına oluşturulmuştur.`
             : "";
           await sendLeaveMail(freshRequest.tenantId, "MANAGER_APPROVED", nextApprover.email, {
              employee_name: `${freshRequest.employee.firstName} ${freshRequest.employee.lastName}`,
              manager_name: `${nextApprover.firstName} ${nextApprover.lastName}`,
              leave_type: freshRequest.leaveType.name,
              start_date: new Date(freshRequest.startDate).toLocaleDateString("tr-TR"),
              end_date: new Date(freshRequest.endDate).toLocaleDateString("tr-TR"),
              total_days: freshRequest.workingDays.toString(),
              company_name: "Hiipota",
              approval_link: `${process.env.NEXTAUTH_URL}/api/leave/approvals/token?token=${nextApproval.actionToken}&action=APPROVED`,
              additional_notes: proxyNote.trim(),
           });
        }
        return { status: "MANAGER_APPROVED" };
      } else {
        await tx.leaveRequest.update({
          where: { id: approval.leaveRequestId },
          data: { status: "APPROVED_WAITING_FOR_FORM" }
        });

        // Mail gönder
        if (freshRequest.employee.email) {
           const { sendLeaveMail } = await import("@/lib/leave-mail");
           await sendLeaveMail(freshRequest.tenantId, "FINAL_APPROVAL", freshRequest.employee.email, {
              employee_name: freshRequest.employee.firstName,
              leave_type: freshRequest.leaveType.name,
              start_date: new Date(freshRequest.startDate).toLocaleDateString("tr-TR"),
              end_date: new Date(freshRequest.endDate).toLocaleDateString("tr-TR"),
              total_days: freshRequest.workingDays.toString(),
              company_name: "Hiipota",
              additional_notes: "Lütfen izin formunun çıktısını alıp imzalayarak İK departmanına teslim ediniz. İzniniz form tesliminden sonra kesinleşecektir."
           });
        }

        return { status: "APPROVED_WAITING_FOR_FORM" };
      }
    });

    if (result.status === "REJECTED" && result.freshRequest?.employee?.email) {
      const { sendLeaveMail } = await import("@/lib/leave-mail");
      const fr = result.freshRequest;
      await sendLeaveMail(fr.tenantId, "REQUEST_REJECTED", fr.employee.email, {
        employee_name: `${fr.employee.firstName} ${fr.employee.lastName}`,
        leave_type: fr.leaveType.name,
        start_date: new Date(fr.startDate).toLocaleDateString("tr-TR"),
        end_date: new Date(fr.endDate).toLocaleDateString("tr-TR"),
        total_days: String(fr.workingDays),
        rejection_reason: fr.rejectionReason ?? "Onaylayıcı tarafından reddedildi",
        company_name: "Şirket",
      }, { leaveRequestId: fr.id });
    }

    const message = action === "APPROVED" ? "İzin başarıyla ONAYLANDI." : "İzin REDDEDİLDİ.";
    return new NextResponse(`
      <html>
        <body style="font-family:sans-serif; display:flex; align-items:center; justify-content:center; height:100vh; background:#f8fafc">
          <div style="background:white; padding:40px; border-radius:24px; box-shadow:0 10px 25px rgba(0,0,0,0.05); text-align:center">
            <h1 style="color:#4f46e5; margin-bottom:16px">${message}</h1>
            <p style="color:#64748b">İşlem başarıyla tamamlandı. Bu pencereyi kapatabilirsiniz.</p>
          </div>
        </body>
      </html>
    `, { headers: { "Content-Type": "text/html; charset=utf-8" } });

  } catch (error) {
    console.error("[GET /api/leave/approvals/token]", error);
    return new NextResponse("Sunucu hatası oluştu.", { status: 500 });
  }
}
