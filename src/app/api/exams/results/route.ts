import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "yetkisiz erişim" }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    const activeModules = JSON.parse((session.user as any).activeModules || "[]");
    if (userRole !== "SUPER_ADMIN" && !activeModules.includes("exams")) {
      return NextResponse.json({ error: "Sınav mödülü bu şirket için aktif değil." }, { status: 403 });
    }
    const userId = (session.user as any).id;
    const tenantId = (session.user as any).tenantId;

    const isModulePermission = (tenantId ? await prisma.modulePermission.findFirst({ where: { tenantId, userId, module: "EXAMS" } }) : null);

    const isAuthorized = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN" || isModulePermission;
    if (!isAuthorized) {
      return NextResponse.json({ error: "Bü verilere erişim yetkiniz yok" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const filterTenantId = userRole === "SUPER_ADMIN" && searchParams.get("tenantId")
      ? searchParams.get("tenantId")!
      : tenantId;

    const id = searchParams.get("id");

    // Tek bir sönüçün detaşlıari istenişörsa (Süre analizi ve löğlar)
    if (id) {
      const result = await prisma.examResult.findUnique({
        where: { id },
        include: {
          exam: {
            select: { title: true, type: true }
          },
          answers: {
            include: {
              question: {
                select: { questionText: true, orderNo: true }
              }
            },
            orderBy: {
              question: { orderNo: "asc" }
            }
          },
          logs: true,
          securityLogs: true
        }
      });

      if (!result) {
        return NextResponse.json({ error: "Sönüç bulünamadıı" }, { status: 404 });
      }

      // Şirket içi benchmark hesaplama
      const allResultsForBenchmark = await prisma.examResult.findMany({
        where: { tenantId: filterTenantId || undefined, examId: result.examId }
      });
      const avgScore = allResultsForBenchmark.reduce((s, r) => s + r.score, 0) / allResultsForBenchmark.length;

      return NextResponse.json({
        success: true,
        result,
        benchmark: {
          companyAverage: Math.round(avgScore),
          totalCandidates: allResultsForBenchmark.length
        }
      });
    }

    // Listeleme
    const results = await prisma.examResult.findMany({
      where: { tenantId: filterTenantId || undefined },
      include: {
        exam: {
          select: { title: true, type: true }
        },
        tenant: {
          select: { name: true }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    // Benchmark Dashböard Ozeti
    const allResults = await prisma.examResult.findMany({
      where: { tenantId: filterTenantId || undefined }
    });

    const totalExams = allResults.length;
    const avgScore = totalExams > 0 ? Math.round(allResults.reduce((s, r) => s + r.score, 0) / totalExams) : 0;
    const avgTrustScore = totalExams > 0 ? Math.round(allResults.reduce((s, r) => s + r.trustScore, 0) / totalExams) : 100;

    return NextResponse.json({
      success: true,
      results,
      summary: {
        totalExams,
        avgScore,
        avgTrustScore
      }
    });
  } catch (error: any) {
    console.error("Sönüç getirme hatası:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
