import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendExpenseNotification } from "@/lib/expense-mailer";

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.tenantId || session.user.role === 'EMPLOYEE') {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  try {
     const body = await req.json();
     const { status, rejectionReason, paymentStatus, paidAt, reviewNotes } = body;

     const expense = await (prisma as any).expense.update({
        where: { id: params.id, tenantId: session.user.tenantId },
        data: { 
          status, 
          rejectionReason,
          paymentStatus,
          paidAt: paidAt ? new Date(paidAt) : undefined,
          reviewNotes
        },
        include: { employee: true }
     });

     // 1. In-App Notification
     const linkedUser = await prisma.user.findFirst({
        where: { email: expense.employee.email, tenantId: session.user.tenantId }
     });

     if (linkedUser) {
       await prisma.notification.create({
         data: {
           userId: linkedUser.id,
           title: status === "APPROVED" ? "Masraf Talebiniz Onaylandı" : "Masraf Talebiniz Reddedildi",
           content: `${expense.title} başlıklı ${expense.amount} ${expense.currency} tutarındaki masraf talebiniz ${status === "APPROVED" ? "onaylandı." : "reddedildi."}`,
           type: status === "APPROVED" ? "SUCCESS" : "ERROR",
           link: "/panel/expense"
         }
       });

       // 2. Email Notification (Dinamik Şablon)
       const templateType = status === "APPROVED" ? "EXPENSE_APPROVED" : "EXPENSE_REJECTED";
       await sendExpenseNotification(
         session.user.tenantId,
         templateType,
         {
           TITLE: expense.title,
           AMOUNT: expense.amount.toString(),
           EMPLOYEE_NAME: `${expense.employee.firstName} ${expense.employee.lastName}`,
           MANAGER_NAME: session.user.name || "Yönetici"
         },
         expense.employee.email
       );
     }

     return NextResponse.json({ data: expense });
  } catch (error) {
     console.error(error);
     return NextResponse.json({ error: "Güncelleme hatası" }, { status: 500 });
  }
}
