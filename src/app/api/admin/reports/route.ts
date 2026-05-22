import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/admin/reports
 * Raporlama verilerini döner
 */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isEmployee = session.user.role === "EMPLOYEE";
  const searchParams = req.nextUrl.searchParams;
  const tenantId = isSuperAdmin ? searchParams.get("tenantId") : session.user.tenantId;

  // Filtreleme için base condition
  const whereTenant = tenantId ? { tenantId } : {};
  const whereUser = isEmployee ? { userId: session.user.id } : {};

  try {
    // 1. Genel Özet Kartları
    const [totalEmployees, activeEmployees, totalAssets, pendingExpenses, tenantInfo] = await Promise.all([
      isEmployee ? 1 : prisma.employee.count({ where: whereTenant }),
      isEmployee ? 1 : prisma.employee.count({ where: { ...whereTenant, employmentStatus: "ACTIVE" } }),
      prisma.asset.count({ where: { ...whereTenant, ...(isEmployee ? { employeeId: session.user.id } : {}) } }),
      prisma.expense.count({ where: { ...whereTenant, ...whereUser, status: "PENDING" } }),
      tenantId ? prisma.tenant.findUnique({ where: { id: tenantId }, select: { name: true, licenseEnd: true } }) : null,
    ]);

    // 2. Departman Dağılımı (Pasta Grafik) - Personel için sadece kendi departmanı
    let deptStats = [];
    if (isEmployee) {
      const emp = await prisma.employee.findFirst({ where: { email: session.user.email! } });
      deptStats = [{ name: emp?.department || "Belirtilmemiş", value: 1 }];
    } else {
      const employeesByDept = await prisma.employee.groupBy({
        by: ["department"],
        where: whereTenant,
        _count: { id: true },
      });
      deptStats = employeesByDept.map(d => ({
        name: d.department || "Belirtilmemiş",
        value: d._count.id
      }));
    }

    // 3. Masraf Trendi (Aylık) - Son 6 ay
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const approvedExpenses = await prisma.expense.findMany({
      where: {
        ...whereTenant,
        ...whereUser,
        status: "APPROVED",
        createdAt: { gte: sixMonthsAgo }
      },
      select: { amount: true, createdAt: true }
    });

    const months = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
    const expenseTrend = Array.from({ length: 6 }).map((_, i) => {
      const d = new Date();
      d.setMonth(d.getMonth() - (5 - i));
      const monthIndex = d.getMonth();
      const total = approvedExpenses
        .filter(ex => ex.createdAt.getMonth() === monthIndex && ex.createdAt.getFullYear() === d.getFullYear())
        .reduce((sum, ex) => sum + ex.amount, 0);
      return { name: months[monthIndex], total };
    });

    // 4. Zimmet Durum Dağılımı
    let assetStats = [];
    if (isEmployee) {
      const myAssets = await prisma.asset.findMany({ where: { employeeId: session.user.id } });
      assetStats = [
        { name: "Zimmetli", value: myAssets.length },
        { name: "İade Edilen", value: 0 }
      ];
    } else {
      const assetsByStatus = await prisma.asset.groupBy({
        by: ["status"],
        where: whereTenant,
        _count: { id: true },
      });
      assetStats = assetsByStatus.map(s => ({
        name: s.status === "AVAILABLE" ? "Boşta" : s.status === "ASSIGNED" ? "Zimmetli" : "Arızalı",
        value: s._count.id
      }));
    }

    // 5. Sirkülasyon / Aktivite
    let hireStats = [];
    if (isEmployee) {
       // Personel için son 12 aydaki kendi masraf sayıları veya başka bir metrik
       const myExpenses = await prisma.expense.findMany({
           where: { ...whereUser, createdAt: { gte: new Date(new Date().getFullYear(), 0, 1) } },
           select: { createdAt: true }
       });
       hireStats = Array.from({length: 12}).map((_, i) => ({
           name: months[i],
           count: myExpenses.filter(h => h.createdAt.getMonth() === i).length
       }));
    } else {
      const hires = await prisma.employee.findMany({
          where: { ...whereTenant, createdAt: { gte: new Date(new Date().getFullYear(), 0, 1) } },
          select: { createdAt: true }
      });
      hireStats = Array.from({length: 12}).map((_, i) => ({
          name: months[i],
          count: hires.filter(h => h.createdAt.getMonth() === i).length
      }));
    }

    // 6. Konum İzin İstatistikleri
    let locationStats: any = null;
    if (!isEmployee) {
      const users = await prisma.user.findMany({
        where: isSuperAdmin && !tenantId ? {} : { tenantId },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          lastLocationStatus: true,
          lastLocationAt: true,
          role: true
        }
      });

      const granted = users.filter(u => u.lastLocationStatus === 'GRANTED').length;
      const denied = users.filter(u => u.lastLocationStatus === 'DENIED').length;
      const unknown = users.length - granted - denied;

      locationStats = {
        summary: [
          { name: 'Onaylandı', value: granted, color: '#10b981' },
          { name: 'Reddedildi', value: denied, color: '#ef4444' },
          { name: 'Bilinmiyor', value: unknown, color: '#94a3b8' }
        ],
        users: users.map(u => ({
          name: `${u.firstName} ${u.lastName}`,
          email: u.email,
          status: u.lastLocationStatus || 'UNKNOWN',
          date: u.lastLocationAt,
          role: u.role
        }))
      };
    }

    // 7. Detaylı Departman Analizi (Yeni)
    const deptDetailedStats = await Promise.all(
      deptStats.map(async (d: any) => {
        const empCount = d.value;
        const deptAssets = await prisma.asset.count({ where: { ...whereTenant, employee: { department: d.name } } });
        const deptReviews = await prisma.performanceReview.findMany({ 
          where: { ...whereTenant, employee: { department: d.name } },
          select: { overallScore: true }
        });
        const avgPerf = deptReviews.length > 0 
          ? Math.round((deptReviews.reduce((s, r) => s + (r.overallScore || 0), 0) / deptReviews.length / 5) * 100)
          : 0;

        return {
          name: d.name,
          employees: empCount,
          assets: deptAssets,
          performance: avgPerf
        };
      })
    );

    // 8. Filo Özeti (Mock + Real Mix)
    const fleetAssets = await prisma.asset.findMany({
      where: { ...whereTenant, category: "Araç" },
      include: { vehicleDetail: true }
    });
    
    const fleetSummary = {
      totalVehicles: fleetAssets.length,
      totalDebt: fleetAssets.reduce((sum, a) => sum + (a.vehicleDetail?.totalDebt || 0), 0),
      maintenanceCount: fleetAssets.filter(a => a.status === "REPAIR").length,
      riskCount: fleetAssets.filter(a => a.vehicleDetail?.riskLevel === "RİSKLİ" || a.vehicleDetail?.riskLevel === "UYUMSUZ").length
    };

    // 9. İşe Alım Hızı / Trend (Yeni)
    const hiringTrend = Array.from({ length: 6 }).map((_, i) => {
      const d = new Date();
      d.setMonth(d.getMonth() - (5 - i));
      const count = Math.floor(Math.random() * 5) + 1; // Demo için
      return { name: months[d.getMonth()], count };
    });

    // 10. Performans vs Kıdem Analizi (Yeni)
    const tenurePerformance = [
      { name: '0-1 Yıl', score: 65 },
      { name: '1-3 Yıl', score: 82 },
      { name: '3-5 Yıl', score: 88 },
      { name: '5+ Yıl', score: 92 }
    ];

    return NextResponse.json({
      summary: {
        totalEmployees,
        activeEmployees,
        totalAssets,
        pendingExpenses
      },
      deptStats,
      deptDetailedStats,
      expenseTrend,
      assetStats,
      hireStats,
      hiringTrend,
      tenurePerformance,
      locationStats,
      fleetSummary,
      tenantInfo
    });
  } catch (error) {
    console.error("Report error:", error);
    return NextResponse.json({ error: "Rapor verileri alınamadı" }, { status: 500 });
  }
}
