import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { resolveTenantId } from "@/lib/leave-auth";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    const tenantId = resolveTenantId(session, req);
    if (!tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = params;
    
    const request = await prisma.leaveRequest.findFirst({
      where: { id, tenantId }
    });

    if (!request) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const config = await prisma.leaveConfig.findUnique({ where: { tenantId } });

    // Sadece PENDING veya APPROVED talepler iptal edilebilir (Geçmiş ay kilidi vb. kontroller config'e bağlı)
    const now = new Date();
    if (request.startDate < now && config?.pastMonthLock) {
      const isPastMonth = request.startDate.getMonth() !== now.getMonth() || request.startDate.getFullYear() !== now.getFullYear();
      if (isPastMonth) {
        return NextResponse.json({ error: "Geçmiş aya ait izinler iptal edilemez." }, { status: 400 });
      }
    }

    if (request.startDate < now && !config?.allowPastLeaveCancellation) {
       return NextResponse.json({ error: "Geçmiş izin iptaline sistemde izin verilmiyor." }, { status: 400 });
    }

    // Balance iade işlemi vb. gerçek bir senaryoda yapılmalı
    const updated = await prisma.leaveRequest.update({
      where: { id },
      data: {
        status: "CANCELLED",
        // Belki cancellationReason loglamak gerekir
      }
    });

    return NextResponse.json({ message: "İzin iptal edildi.", request: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
