import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const onlyManageable = searchParams.get("manageable") === "true";

    let where: any = {
      OR: [
        { tenantId: null }, // Global templates
        { tenantId: tenantId } // Tenant-specific templates
      ],
      isActive: true
    };

    if (category) {
      where.category = category;
    }

    if (onlyManageable) {
      if (session.user.role !== "SUPER_ADMIN" && session.user.role !== "COMPANY_ADMIN") {
        // @ts-ignore
        const permissions = await prisma.templatePermission.findMany({
          where: {
            userId: session.user.id,
            tenantId: tenantId!,
            canManage: true
          }
        });

        const allowedCategories = permissions.map((p: any) => p.category);
        if (!allowedCategories.includes("ALL")) {
          where.category = { in: allowedCategories };
        }
      }
    }

    // @ts-ignore
    const templates = await prisma.ticketTemplate.findMany({
      where,
      include: {
        fields: {
          orderBy: { order: "asc" }
        }
      },
      orderBy: { name: "asc" }
    });

    return NextResponse.json(templates);
  } catch (error) {
    console.error("[GET /api/tickets/templates]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const body = await req.json();
    const { id, name, description, category, defaultAssigneeId, slaHours, fields, isGlobal } = body;

    // Authority Check
    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";
    
    let canManage = isSuperAdmin || isCompanyAdmin;
    
    if (!canManage) {
      // @ts-ignore
      const permission = await prisma.templatePermission.findFirst({
        where: {
          userId: session.user.id,
          tenantId: tenantId!,
          OR: [{ category: "ALL" }, { category }],
          canManage: true
        }
      });
      canManage = !!permission;
    }

    if (!canManage) return NextResponse.json({ error: "Bu kategoride şablon yönetme yetkiniz yok" }, { status: 403 });

    // Global template check
    if (isGlobal && !isSuperAdmin) {
      return NextResponse.json({ error: "Global şablon oluşturma yetkiniz yok" }, { status: 403 });
    }

    const targetTenantId = isGlobal ? null : tenantId;

    if (id) {
      // Update
      // @ts-ignore
      const existing = await prisma.ticketTemplate.findUnique({ where: { id } });
      if (!existing) return NextResponse.json({ error: "Şablon bulunamadı" }, { status: 404 });
      if (existing.tenantId !== targetTenantId && !isSuperAdmin) {
        return NextResponse.json({ error: "Bu şablonu düzenleme yetkiniz yok" }, { status: 403 });
      }

      const updated = await prisma.$transaction(async (tx) => {
        // Delete existing fields to recreate (simplest for dynamic fields)
        // @ts-ignore
        await tx.ticketTemplateField.deleteMany({ where: { templateId: id } });

        // @ts-ignore
        return tx.ticketTemplate.update({
          where: { id },
          data: {
            name,
            description,
            category,
            defaultAssigneeId,
            slaHours: slaHours ? parseInt(slaHours) : null,
            tenantId: targetTenantId,
            fields: {
              create: fields.map((f: any) => ({
                name: f.name,
                label: f.label,
                type: f.type,
                isRequired: f.isRequired,
                optionsJson: f.optionsJson,
                order: f.order
              }))
            }
          }
        });
      });

      return NextResponse.json(updated);
    } else {
      // Create
      // @ts-ignore
      const created = await prisma.ticketTemplate.create({
        data: {
          name,
          description,
          category,
          defaultAssigneeId,
          slaHours: slaHours ? parseInt(slaHours) : null,
          tenantId: targetTenantId,
          fields: {
            create: fields.map((f: any) => ({
              name: f.name,
              label: f.label,
              type: f.type,
              isRequired: f.isRequired,
              optionsJson: f.optionsJson,
              order: f.order
            }))
          }
        }
      });

      return NextResponse.json(created, { status: 201 });
    }
  } catch (error) {
    console.error("[POST /api/tickets/templates]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
