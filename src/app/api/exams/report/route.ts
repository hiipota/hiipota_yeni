import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveBand } from "@/lib/exam-bands";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "yetkisiz erişim" }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    const sessionTenantId = (session.user as any).tenantId;
    const hasExamsPermission = (session.user as any).hasExamsPermission;

    const isAuthorized = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN" || hasExamsPermission;
    if (!isAuthorized) {
      return NextResponse.json({ error: "yetkiniz yok" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const rawTenantId = searchParams.get("tenantId");
    const effectiveTenantId = userRole === "SUPER_ADMIN" ? rawTenantId : sessionTenantId;

    const whereClause: Record<string, any> = {};
    if (effectiveTenantId) {
      whereClause.tenantId = effectiveTenantId;
    }

    const links = await prisma.examLink.findMany({
      where: whereClause,
      include: {
        exam: {
          select: { title: true, type: true }
        },
        tenant: {
          select: { name: true }
        },
        result: true
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    
    const allSettings = await prisma.examCompanySetting.findMany();
    const settingsMap = new Map(allSettings.map((s: any) => [s.tenantId, s]));

    const reportData = links.map(link => {
      const companySettings = settingsMap.get(link.tenantId);
      const scoreBands = companySettings?.scoreBands || "[]";

      const result = link.result;
      const isExpired = new Date(link.expiresAt) < new Date();
      
      let status = "Aktif (Başlanmadı)";
      if (link.isUsed) {
        status = "Tamamlandı";
      } else if (isExpired) {
        status = "Süresi Doldu";
      }

      return {
        id: link.id,
        candidateName: link.candidateName,
        candidateEmail: link.candidateEmail,
        examTitle: link.exam.title,
        examType: link.exam.type,
        companyName: link.tenant.name,
        tenantId: link.tenantId,
        createdAt: link.createdAt,
        expiresAt: link.expiresAt,
        status: status,
        isUsed: link.isUsed,
        
        // Result fields
        completedAt: result ? result.createdAt : null,
        durationMinutes: result ? result.durationMinutes : null,
        score: result ? result.score : null,
        bandLabel: result && result.score !== null ? resolveBand(result.score, scoreBands, link.exam.type).label : null,
        bandColor: result && result.score !== null ? resolveBand(result.score, scoreBands, link.exam.type).color : null,
        correctCount: result ? result.correctCount : 0,
        wrongCount: result ? result.wrongCount : 0,
        emptyCount: result ? result.emptyCount : 0,
        trustScore: result ? result.trustScore : null,
        aiAnalysis: result ? result.aiAnalysis : null
      };
    });

    return NextResponse.json({ success: true, report: reportData });
  } catch (error: any) {
    console.error("Report API error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
