import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || "";
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "10");
  const skip = (page - 1) * limit;

  const sortBy = searchParams.get("sortBy") || "createdAt";
  const sortOrder = searchParams.get("sortOrder") || "desc";

  let orderBy: any = { createdAt: "desc" };
  if (sortBy) {
    if (sortBy === "tenant.name") {
      orderBy = { tenant: { name: sortOrder } };
    } else if (sortBy === "employee") {
      orderBy = { employee: { firstName: sortOrder } };
    } else {
      orderBy = { [sortBy]: sortOrder };
    }
  }

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isEmployee = session.user.role === "EMPLOYEE";
  let tenantId = isSuperAdmin ? searchParams.get("tenantId") : session.user.tenantId;

  if (!isSuperAdmin && !tenantId) {
    return NextResponse.json({ data: [], total: 0, totalPages: 0 });
  }

  const where: any = {};
  if (tenantId && tenantId !== "all") where.tenantId = tenantId;
  if (isEmployee) where.employee = { email: session.user.email };

  const status = searchParams.get("status");
  if (status) where.status = status;

  const category = searchParams.get("category");
  if (category) where.category = category;

  const condition = searchParams.get("condition");
  if (condition) where.condition = condition;

  const employeeId = searchParams.get("employeeId");
  if (employeeId) where.employeeId = employeeId;

  const warrantyStatus = searchParams.get("warrantyStatus");
  if (warrantyStatus) {
    const now = new Date();
    if (warrantyStatus === "EXPIRED") {
      where.warrantyExpiry = { lt: now };
    } else if (warrantyStatus === "EXPIRING_SOON") {
      const ninetyDaysFromNow = new Date();
      ninetyDaysFromNow.setDate(now.getDate() + 90);
      where.warrantyExpiry = {
        gte: now,
        lte: ninetyDaysFromNow
      };
    }
  }

  if (search) {
    where.OR = [
      { name: { contains: search } },
      { category: { contains: search } },
      { serialNumber: { contains: search } },
    ];
  }

  const [assets, total] = await Promise.all([
    prisma.asset.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        employee: { select: { id: true, firstName: true, lastName: true } },
        tenant: { select: { name: true } }
      }
    }),
    prisma.asset.count({ where })
  ]);

  return NextResponse.json({
    data: assets,
    total,
    totalPages: Math.ceil(total / limit)
  });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const body = await req.json();
  const { action, categoryName, tenantId: bodyTenantId } = body;

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const tenantId = isSuperAdmin ? (bodyTenantId || session.user.tenantId) : session.user.tenantId;

  if (action === "ADD_CUSTOM_CATEGORY") {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) return NextResponse.json({ error: "Tenant bulunamadı" }, { status: 404 });

    const currentCats = JSON.parse(tenant.customAssetCategories || "[]");
    if (!currentCats.includes(categoryName)) {
      currentCats.push(categoryName);
      await prisma.tenant.update({
        where: { id: tenantId },
        data: { customAssetCategories: JSON.stringify(currentCats) }
      });
    }
    return NextResponse.json({ success: true });
  }

  // Create Asset
  try {
    const asset = await prisma.asset.create({
      data: {
        tenantId,
        name: body.name,
        brand: body.brand,
        model: body.model,
        category: body.category,
        serialNumber: body.serialNumber,
        condition: body.condition,
        purchasePrice: body.purchasePrice,
        images: JSON.stringify(body.images || []),
        specifications: body.specifications || "{}",
        warrantyExpiry: body.warrantyExpiry ? new Date(body.warrantyExpiry) : null,
        nextMaintenance: body.nextMaintenance ? new Date(body.nextMaintenance) : null,
        costCenter: body.costCenter,
        status: body.employeeId ? "ASSIGNED" : "AVAILABLE",
        employeeId: body.employeeId || null,
        assignedAt: body.employeeId ? new Date(body.assignedAt || new Date()) : null,
      }
    });

    if (body.employeeId) {
      await prisma.assetAssignment.create({
        data: {
          assetId: asset.id,
          employeeId: body.employeeId,
          assignedAt: new Date(body.assignedAt || new Date()),
        }
      });
    }

    return NextResponse.json({ success: true, data: asset });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
