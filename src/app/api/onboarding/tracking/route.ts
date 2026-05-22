import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getOnboardingTracking } from "@/lib/onboarding";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const tenantId = session.user.role === "SUPER_ADMIN" ? searchParams.get("tenantId") : session.user.tenantId;
  if (!tenantId) return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });

  try {
    let results = await getOnboardingTracking(tenantId);
    
    const employeeId = searchParams.get("employeeId");
    if (employeeId) {
      results = results.filter((r: any) => r.id === employeeId);
    }
    
    return NextResponse.json(results);
  } catch (error) {
    console.error("Onboarding Tracking Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { fileId, status, note } = body;

    try {
        await (prisma as any).employeeOnboardingFile.update({
            where: { id: fileId },
            data: { status, note, receivedAt: status === "APPROVED" ? new Date() : undefined }
        });
        return NextResponse.json({ success: true });
    } catch (error) {
        return NextResponse.json({ error: "Update failed" }, { status: 500 });
    }
}
