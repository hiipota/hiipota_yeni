import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
  }

  const tenants = await prisma.tenant.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      licenseEnd: true,
      isActive: true,
      _count: {
        select: {
          employees: true,
          assets: true,
          expenses: true,
          workflowInstances: true,
          systemLogs: true,
          activities: true,
          leaveRequests: true,
        }
      }
    }
  });

  // Toplam kayıt sayılarını hesapla
  const globalStats = {
    totalEmployees: 0,
    totalAssets: 0,
    totalExpenses: 0,
    totalWorkflows: 0,
    totalLogs: 0,
    totalActivities: 0,
    totalLeaves: 0,
  };

  const tenantAnalysis = tenants.map(t => {
    const totalRecords = Object.values(t._count).reduce((a, b) => a + b, 0);
    
    globalStats.totalEmployees += t._count.employees;
    globalStats.totalAssets += t._count.assets;
    globalStats.totalExpenses += t._count.expenses;
    globalStats.totalWorkflows += t._count.workflowInstances;
    globalStats.totalLogs += t._count.systemLogs;
    globalStats.totalActivities += t._count.activities;
    globalStats.totalLeaves += t._count.leaveRequests;

    return {
      id: t.id,
      name: t.name,
      slug: t.slug,
      counts: t._count,
      totalRecords,
    };
  });

  const grandTotal = Object.values(globalStats).reduce((a, b) => a + b, 0);

  // Analiz ve Yüzdeler
  const processedTenants = tenantAnalysis.map(t => ({
    ...t,
    usagePercentage: grandTotal > 0 ? ((t.totalRecords / grandTotal) * 100).toFixed(1) : 0,
  })).sort((a, b) => b.totalRecords - a.totalRecords);

  // Modül bazlı yük analizi
  const moduleLoad = [
    { name: "Personel", count: globalStats.totalEmployees, color: "#4f46e5" },
    { name: "Zimmet", count: globalStats.totalAssets, color: "#06b6d4" },
    { name: "Harcamalar", count: globalStats.totalExpenses, color: "#f59e0b" },
    { name: "İş Akışları", count: globalStats.totalWorkflows, color: "#8b5cf6" },
    { name: "Sistem Logları", count: globalStats.totalLogs, color: "#ef4444" },
    { name: "Aktiviteler", count: globalStats.totalActivities, color: "#10b981" },
    { name: "İzinler", count: globalStats.totalLeaves, color: "#ec4899" },
  ].sort((a, b) => b.count - a.count);

  // Canlı Trafik (İBB API - İstanbul Yol Yoğunluğu)
  let ibbTraffic = { TI: 0, TI_An: 0, TI_Av: 0 };
  try {
    const ibbRes = await fetch("https://tkmservices.ibb.gov.tr/web/api/TrafficData/v1/TrafficIndex_Sc1_Cont", {
       next: { revalidate: 300 } // 5 dakika cache
    });
    if (ibbRes.ok) {
      ibbTraffic = await ibbRes.json();
    }
  } catch (e) {
    console.error("IBB Traffic API error:", e);
  }

  // Canlı Sistem Trafiği (Son 24 saat)
  const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const liveTrafficCount = await prisma.activity.count({
    where: { createdAt: { gte: last24h } }
  });

  return NextResponse.json({
    tenants: processedTenants,
    globalStats,
    moduleLoad,
    grandTotal,
    ibbTraffic,
    liveTraffic: {
      total: liveTrafficCount,
    },
    recommendations: generateRecommendations(processedTenants, globalStats)
  });
}

function generateRecommendations(tenants: any[], global: any) {
  const recs = [];

  // Lisans Kontrolleri
  const now = new Date();
  const expiringSoon = tenants.filter(t => t.licenseEnd && new Date(t.licenseEnd).getTime() - now.getTime() < 30 * 24 * 60 * 60 * 1000);
  const expired = tenants.filter(t => t.licenseEnd && new Date(t.licenseEnd) < now);

  if (expired.length > 0) {
    recs.push({
      level: "CRITICAL",
      title: "Süresi Dolan Lisanslar",
      message: `${expired.length} şirketin lisans süresi dolmuş. Bu şirketlerin erişimlerini kısıtlamayı veya yenilemeyi düşünün.`,
      action: "Şirketleri Yönet"
    });
  } else if (expiringSoon.length > 0) {
    recs.push({
      level: "WARNING",
      title: "Yaklaşan Lisans Bitişleri",
      message: `${expiringSoon.length} şirketin lisansı 30 gün içinde bitecek. Yenileme görüşmelerine başlayın.`,
      action: "Sözleşmeleri İncele"
    });
  }

  // Log Yükü Kontrolü
  if (global.totalLogs > global.totalEmployees * 50) {
    recs.push({
      level: "WARNING",
      title: "Yüksek Log Birikimi",
      message: "Sistem logları toplam personel sayısına göre çok hızlı büyüyor. Log temizleme periyodunu (retention policy) daraltmayı düşünün.",
      action: "Log Ayarlarını Düzenle"
    });
  }

  // En çok yük bindiren şirket
  if (tenants[0] && parseFloat(tenants[0].usagePercentage) > 50) {
    recs.push({
      level: "CRITICAL",
      title: "Asimetrik Kaynak Kullanımı",
      message: `${tenants[0].name} şirketi sistem kaynaklarının %${tenants[0].usagePercentage}'ini tek başına kullanıyor. Bu şirket için özel bir veritabanı veya kaynak limiti gerekebilir.`,
      action: "Şirket Limitlerini İncele"
    });
  }

  // İş Akışı Analizi
  if (global.totalWorkflows > 1000) {
    recs.push({
      level: "INFO",
      title: "Yoğun İş Akışı Trafiği",
      message: "İş akışı motoru yüksek hacimli veri işliyor. Tamamlanmış iş akışlarını periyodik olarak arşivlemek performansı artıracaktır.",
      action: "Arşivleme Başlat"
    });
  }

  if (recs.length === 0) {
    recs.push({
      level: "SUCCESS",
      title: "Sistem Dengeli",
      message: "Şu an için kaynak dağılımı normal sınırlar içerisinde. Herhangi bir müdahale gerekmiyor.",
      action: "İzlemeye Devam Et"
    });
  }

  return recs;
}
