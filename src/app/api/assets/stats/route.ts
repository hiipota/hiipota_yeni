import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const MANAGE_ROLES = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"];

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

  const role = session.user.role;
  let userPermissions: string[] = [];
  try {
    userPermissions = JSON.parse((session.user as any).permissions || "[]");
  } catch {
    userPermissions = [];
  }
  const authorizedModules = Array.isArray((session.user as any).authorizedModules)
    ? (session.user as any).authorizedModules
    : [];

  const hasAssetsAccess =
    MANAGE_ROLES.includes(role) ||
    userPermissions.includes("assets.manage") ||
    authorizedModules.includes("assets");

  if (!hasAssetsAccess) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const tenantId = isSuperAdmin ? searchParams.get("tenantId") : session.user.tenantId;

  if (!isSuperAdmin && !tenantId) {
    return NextResponse.json({ error: "TenantId gerekli" }, { status: 400 });
  }

  const where: any = {};
  if (tenantId && tenantId !== "all") where.tenantId = tenantId;

  // Tüm varlıkları istatistiksel analiz için çekelim
  const assets = await prisma.asset.findMany({
    where,
    include: {
      employee: { select: { id: true, firstName: true, lastName: true, department: true } }
    }
  });

  const totalCount = assets.length;
  let totalValue = 0;
  const statusCounts: Record<string, number> = {
    AVAILABLE: 0,
    ASSIGNED: 0,
    PERT: 0,
    UNDER_REPAIR: 0
  };
  const categoryData: Record<string, { count: number; value: number }> = {};
  const conditionCounts: Record<string, number> = {};
  
  let warrantyExpired = 0;
  let warrantyActive = 0;
  let warrantyExpiringSoon = 0; // Son 90 gün

  const now = new Date();
  const ninetyDaysFromNow = new Date();
  ninetyDaysFromNow.setDate(now.getDate() + 90);

  const departmentAssignments: Record<string, number> = {};
  const employeeAssignments: Record<string, { id: string; name: string; count: number }> = {};

  assets.forEach(asset => {
    // Toplam Değer
    if (asset.purchasePrice) {
      totalValue += asset.purchasePrice;
    }

    // Durum Dağılımı
    const status = asset.status || "AVAILABLE";
    statusCounts[status] = (statusCounts[status] || 0) + 1;

    // Kategori Dağılımı
    const category = asset.category || "Diğer";
    if (!categoryData[category]) {
      categoryData[category] = { count: 0, value: 0 };
    }
    categoryData[category].count += 1;
    if (asset.purchasePrice) {
      categoryData[category].value += asset.purchasePrice;
    }

    // Kondisyon Dağılımı
    const cond = asset.condition || "Belirtilmemiş";
    conditionCounts[cond] = (conditionCounts[cond] || 0) + 1;

    // Garanti Durumu
    if (asset.warrantyExpiry) {
      const expDate = new Date(asset.warrantyExpiry);
      if (expDate < now) {
        warrantyExpired += 1;
      } else if (expDate <= ninetyDaysFromNow) {
        warrantyExpiringSoon += 1;
      } else {
        warrantyActive += 1;
      }
    }

    // Zimmet Dağılımı (Personel ve Departman)
    if (asset.status === "ASSIGNED" && asset.employee) {
      const dept = asset.employee.department || "Departmansız";
      departmentAssignments[dept] = (departmentAssignments[dept] || 0) + 1;

      const empId = asset.employee.id;
      const empName = `${asset.employee.firstName} ${asset.employee.lastName}`;
      if (!employeeAssignments[empId]) {
        employeeAssignments[empId] = { id: empId, name: empName, count: 0 };
      }
      employeeAssignments[empId].count += 1;
    }
  });

  // En çok zimmetli personel sıralaması
    const topEmployees = Object.values(employeeAssignments)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  let moduleManagerName = null;
  if (tenantId && tenantId !== "all") {
    const t = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { moduleManagers: true }
    });
    if (t?.moduleManagers) {
      try {
        const mgrs = JSON.parse(t.moduleManagers);
        const mId = mgrs["assets"] || mgrs["ASSETS"] || mgrs["asset"] || mgrs["ASSET"] || mgrs["VARLIK_YONETIMI"];
        if (mId) {
          const mUser = await prisma.user.findUnique({
            where: { id: mId },
            select: { firstName: true, lastName: true }
          });
          if (mUser) {
            moduleManagerName = "${mUser.firstName} ";
          }
        }
      } catch (e) {}
    }
  }

  // Kategori istatistiklerini array formatına getirelim
  const categories = Object.keys(categoryData).map(key => ({
    name: key,
    count: categoryData[key].count,
    value: categoryData[key].value
  })).sort((a, b) => b.count - a.count);

  return NextResponse.json({
    summary: {
      totalCount,
      totalValue,
      statusCounts,
      warranty: {
        expired: warrantyExpired,
        active: warrantyActive,
        expiringSoon: warrantyExpiringSoon
      }
    },
    categories,
    conditions: Object.keys(conditionCounts).map(k => ({ name: k, count: conditionCounts[k] })),
    departments: Object.keys(departmentAssignments).map(k => ({ name: k, count: departmentAssignments[k] })),
    topEmployees,
    moduleManagerName
  });
}


