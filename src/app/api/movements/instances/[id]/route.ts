import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const workflow = await prisma.workflowInstance.findUnique({
    where: { id: params.id },
    include: {
      employee: true,
      workflowTemplate: true,
      stepInstances: {
        include: {
          stepTemplate: true,
          assignees: { include: { user: { select: { id: true, username: true, email: true } } } }
        },
        orderBy: { stepTemplate: { order: 'asc' } }
      }
    }
  });

  if (!workflow) {
    return NextResponse.json({ error: "Süreç bulunamadı" }, { status: 404 });
  }

  if (session.user.role !== "SUPER_ADMIN" && workflow.tenantId !== session.user.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
  }

  const availableUsers = await prisma.user.findMany({
    where: session.user.role === "SUPER_ADMIN" ? {} : { tenantId: workflow.tenantId },
    select: { id: true, username: true, email: true, role: true, firstName: true, lastName: true }
  });

  const filteredAvailableUsers = availableUsers.filter(u => {
    if (workflow.tenantId === "cmp2prmkk0000czmqnb8rjosq") {
      const email = u.email?.toLowerCase();
      const username = u.username?.toLowerCase();
      const firstName = u.firstName?.toLowerCase();
      const lastName = u.lastName?.toLowerCase();
      if (
        email === "melis.yilmaz@teknopark.com" ||
        email === "melis.yilmaz@teknopark.com.tr" ||
        email === "melis.yilmaz@example.com" ||
        username === "melis.yilmaz@teknopark.com" ||
        username === "melis.yilmaz@teknopark.com.tr" ||
        username === "melis.yilmaz@example.com" ||
        (firstName === "melis" && (lastName === "yilmaz" || lastName === "yılmaz"))
      ) {
        return false;
      }
    }
    return true;
  });

  return NextResponse.json({ workflow, availableUsers: filteredAvailableUsers });
}