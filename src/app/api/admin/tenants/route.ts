import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { backupTenant, deleteTenantData, runAutoPurge } from "@/lib/tenant-backup";
import { seedTenantDefaults } from "@/lib/onboarding-seed";

/**
 * GET /api/admin/tenants
 * Süper Admin: Tüm şirketleri listeler
 * ID parametresi varsa tek şirketi döndürür
 */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    // Sadece Süper Admin tüm listeyi görebilir, ancak kendi şirketini görebilir
    const userTenantId = session?.user?.tenantId;
    if (!userTenantId) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    
    const tenant = await prisma.tenant.findUnique({ where: { id: userTenantId } });
    return NextResponse.json({ tenants: tenant ? [tenant] : [] });
  }

  const id = req.nextUrl.searchParams.get("id");

  if (id) {
    const tenant = await prisma.tenant.findUnique({ where: { id } });
    return NextResponse.json({ tenants: tenant ? [tenant] : [] });
  }

  const tenantsRaw = await prisma.tenant.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      users: {
        where: { role: "COMPANY_ADMIN" },
        select: { email: true, username: true },
      },
    },
  });

  const tenants = await Promise.all(
    tenantsRaw.map(async (t) => {
      const [total, active] = await Promise.all([
        prisma.employee.count({
          where: {
            tenantId: t.id,
            NOT: {
              user: {
                role: "SUPER_ADMIN"
              }
            }
          }
        }),
        prisma.employee.count({
          where: {
            tenantId: t.id,
            employmentStatus: "ACTIVE",
            NOT: {
              user: {
                role: "SUPER_ADMIN"
              }
            }
          }
        }),
      ]);
      return {
        ...t,
        employeeCount: total,
        activeCount: active,
        passiveCount: total - active,
      };
    })
  );

  return NextResponse.json({ tenants });
}

/**
 * PATCH /api/admin/tenants
 * Şirket bilgilerini güncelleme (Örn: isActive)
 */
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Sadece Süper Admin bu işlemi yapabilir" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { id, isActive } = body;

    if (!id) return NextResponse.json({ error: "ID gerekli" }, { status: 400 });

    const updated = await prisma.tenant.update({
      where: { id },
      data: { isActive: isActive ?? undefined },
    });

    return NextResponse.json({ success: true, tenant: updated });
  } catch (error) {
    console.error("Tenant update error:", error);
    return NextResponse.json({ error: "Güncelleme başarısız" }, { status: 500 });
  }
}

/**
 * POST /api/admin/tenants
 * Yeni Şirket Ekle (Sadece Süper Admin)
 */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Sadece Süper Admin bu işlemi yapabilir" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { name, logoUrl, adminName, adminEmail, maxEmployees, licenseEnd, contractUrl } = body;

    if (!name || !adminEmail || !adminName) {
      return NextResponse.json({ error: "Eksik bilgi: Şirket Adı, Admin Adı veya Maili gerekli" }, { status: 400 });
    }

    // Email check
    const existingUser = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (existingUser) {
      return NextResponse.json({ error: "Bu email adresi zaten kullanımda." }, { status: 400 });
    }

    // Şirketi oluştur ve aynı transaction içinde User ve Employee oluştur
    const result = await prisma.$transaction(async (tx) => {
      // 1. Create Tenant
      const slug = name.toLowerCase().replace(/[^a-z0-9]/g, '-') + '-' + Date.now().toString().slice(-4);
      const tenant = await tx.tenant.create({
        data: {
          name,
          slug,
          logoUrl: logoUrl || null,
          maxEmployees: maxEmployees ? parseInt(maxEmployees) : 50,
          licenseEnd: licenseEnd ? new Date(licenseEnd) : null,
          isActive: true
        }
      });

      // 2. Create User (COMPANY_ADMIN)
      const bcrypt = require('bcryptjs');
      const hashedPassword = await bcrypt.hash("Demo123!", 10);
      const user = await tx.user.create({
        data: {
          tenantId: tenant.id,
          username: adminName,
          email: adminEmail,
          password: hashedPassword,
          role: "COMPANY_ADMIN",
        }
      });

      // 3. Create initial empty Employee linked to this User
      // Bu sayede kişi ilk girdiğinde onboarding akışına (ya da personel bilgilerini tamamlama ekranına) düşebilir.
      const names = adminName.split(" ");
      const lastName = names.length > 1 ? names.pop()! : "";
      const firstName = names.join(" ");
      
      await tx.employee.create({
        data: {
          tenantId: tenant.id,
          userId: user.id,
          firstName,
          lastName,
          email: adminEmail,
          department: "Yönetim",
          title: "Şirket Yöneticisi",
          hireDate: new Date(),
          employmentStatus: "ACTIVE",
        }
      });

      return tenant;
    });

    await seedTenantDefaults(result.id);

    return NextResponse.json({ success: true, tenant: result });
  } catch (error: any) {
    console.error("Tenant create error:", error);
    return NextResponse.json({ error: "Şirket eklenirken hata oluştu", details: error.message }, { status: 500 });
  }
}


/**
 * DELETE /api/admin/tenants
 * Şirket Silme, Yedekleme ve Sistemden Tamamen Kaldırma (Sadece Süper Admin)
 */
export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Sadece Süper Admin bu işlemi yapabilir" }, { status: 403 });
  }

  try {
    await runAutoPurge();
  } catch (purgeError) {
    console.error("Auto purge error:", purgeError);
  }

  try {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Silinecek şirket ID'si gerekli" }, { status: 400 });
    }

    const tenant = await prisma.tenant.findUnique({
      where: { id }
    });

    if (!tenant) {
      return NextResponse.json({ error: "Şirket bulunamadı" }, { status: 404 });
    }

    const backupResult = await backupTenant(id);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 90);

    await prisma.tenantBackup.create({
      data: {
        tenantId: id,
        tenantName: tenant.name,
        tenantSlug: tenant.slug,
        backupPath: backupResult.backupPath,
        size: backupResult.size,
        expiresAt
      }
    });

    await deleteTenantData(id);

    return NextResponse.json({ success: true, message: "Şirket başarıyla yedeklendi ve silindi." });
  } catch (error: any) {
    console.error("Tenant delete error:", error);
    return NextResponse.json({ error: "Şirket silinirken bir hata oluştu", details: error.message }, { status: 500 });
  }
}