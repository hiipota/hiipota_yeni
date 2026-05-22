
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  
  const { searchParams } = new URL(req.url);
  const requestId = searchParams.get("requestId");
  const tenantId = (session.user as any).tenantId;

  if (!requestId) return NextResponse.json({ error: "Missing requestId" }, { status: 400 });

  const request = await prisma.leaveRequest.findUnique({
    where: { id: requestId, tenantId },
    include: { employee: true }
  });

  if (!request) return NextResponse.json({ error: "Request not found" }, { status: 404 });

  // Find all approved leaves in the same department that overlap with this request
  const clashes = await prisma.leaveRequest.findMany({
    where: {
      tenantId,
      status: 'APPROVED',
      employee: { department: request.employee.department },
      id: { not: requestId },
      OR: [
        { startDate: { lte: request.endDate }, endDate: { gte: request.startDate } }
      ]
    },
    include: {
      employee: { select: { firstName: true, lastName: true, photoUrl: true } },
      leaveType: true
    }
  });

  return NextResponse.json({
    baseRequest: {
      startDate: request.startDate,
      endDate: request.endDate,
      employeeName: `${request.employee.firstName} ${request.employee.lastName}`
    },
    clashes: clashes.map(c => ({
      id: c.id,
      employeeName: `${c.employee.firstName} ${c.employee.lastName}`,
      photoUrl: c.employee.photoUrl,
      startDate: c.startDate,
      endDate: c.endDate,
      type: c.leaveType.name
    }))
  });
}
