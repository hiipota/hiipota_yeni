
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, type } = await req.json();
  const user = session.user as any;

  // In a real app, this would send an email/notification to the approver.
  // For now, we'll log it and create a notification.
  
  // Find who to poke
  let targetUserId = null;
  let title = "Hatırlatma";
  let content = `${user.name} bir onay talebi için dürtme gönderdi.`;

  if (type === 'LEAVE') {
    const approval = await prisma.leaveApproval.findUnique({
      where: { id },
      include: { approver: { select: { userId: true } } }
    });
    targetUserId = approval?.approver?.userId;
    title = "İzin Onayı Hatırlatması";
  } else if (type === 'EXPENSE') {
    const expense = await prisma.expense.findUnique({
      where: { id },
      include: { employee: { select: { reportingManagerId: true } } }
    });
    // This is a bit complex since reportingManagerId is an employee ID
    if (expense?.employee?.reportingManagerId) {
      const manager = await prisma.employee.findUnique({
        where: { id: expense.employee.reportingManagerId },
        select: { userId: true }
      });
      targetUserId = manager?.userId;
    }
    title = "Masraf Onayı Hatırlatması";
  }

  if (targetUserId) {
    await prisma.notification.create({
      data: {
        userId: targetUserId,
        title,
        content,
        type: 'WARNING',
        hasAction: true,
        link: '/panel/approvals'
      }
    });
  }

  return NextResponse.json({ success: true });
}
