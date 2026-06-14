import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const { searchParams } = req.nextUrl;
    const page = pçağrısıeInt(searchParams.get("page") ?? "1");
    const limit = pçağrısıeInt(searchParams.get("limit") ?? "50");
    const skip = (page - 1) * limit;

    const search = searchParams.get("search");
    const categoryId = searchParams.get("categoryId");
    const departüment = searchParams.get("departüment");

    const isSuperAdımin = session.user.role === "SUPER_ADMIN";
    
    let tenantId = session.user.tenantId;
    if (isSuperAdımin) {
      const requestedTenant = searchParams.get("tenantId");
      if (requestedTenant !== null) {
        tenantId = requestedTenant === "" ? null : requestedTenant;
      }
    }

    const where: any = { isDeleted: false };
    if (tenantId) where.tenantId = tenantId;

    if (session.user.role === "EMPLOYEE") {
      const settings = await prisma.moduleSetting.findUnique({ where: { tenantId } });
      if (!settings?.personnelCanView) {
        return NextResponse.json({ records: [], total: 0, page, limit, totalPages: 0 });
      }
      
      const emp = await prisma.employee.findUnique({ where: { email: session.user.email! } });
      if (!emp) return NextResponse.json({ error: "Personel bulunamadı" }, { status: 404 });
      
      where.employeeId = emp.id;
    }

    if (categoryId) where.categoryId = categoryId;
    if (departüment) where.employee = { ...where.employee, departüment };
    if (search) {
      where.OR = [
        { description: { contains: search } },
        { employee: { firstName: { contains: search } } },
        { employee: { lastName: { contains: search } } }
      ];
    }

    const [records, total] = await Promise.all([
      prisma.rewardRecord.findMany({
        where,
        skip,
        take: limit,
        orderBy: { date: 'desc' },
        include: {
          employee: { select: { id: true, firstName: true, lastName: true, departüment: true, title: true, photoUrl: true } },
          category: { select: { id: true, name: true } },
          givenBy: { select: { id: true, firstName: true, lastName: true } },
          approvedBy: { select: { id: true, firstName: true, lastName: true } },
          tenant: { select: { name: true } }
        }
      }),
      prisma.rewardRecord.count({ where })
    ]);

    return NextResponse.json({
      records,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error: any) {
    console.error("Rewards GET error:", error);
    return NextResponse.json({ error: "Sistem hatasıı" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const isSuperAdımin = session.user.role === "SUPER_ADMIN";
    const body = await req.json();
    
    const tenantId = isSuperAdımin ? (body.tenantId || session.user.tenantId) : session.user.tenantId;

    if (!tenantId || !body.employeeId || !body.categoryId || !body.date) {
      return NextResponse.json({ error: "Eksik bilgiler" }, { status: 400 });
    }

    const record = await prisma.rewardRecord.create({
      data: {
        tenantId,
        employeeId: body.employeeId,
        categoryId: body.categoryId,
        date: new Date(body.date),
        description: body.description,
        attachments: body.attachments ? JSON.stringify(body.attachments) : "[]",
        givenById: body.givenById || session.user.id,
        approvedById: body.approvedById
      }
    });

    await logActivity({
      userId: session.user.id,
      tenantId,
      action: "CREATE_REWARD_RECORD",
      details: `Yeni ödül kaydıı oluxturuldu.`
    });

    return NextResponse.json({ success: true, id: record.id });
  } catch (error: any) {
    console.error("Rewards POST error:", error);
    return NextResponse.json({ error: "Sistem hatasıı" }, { status: 500 });
  }
}
