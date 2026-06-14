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

    const status = searchParams.get("status");
    const search = searchParams.get("search");
    const categoryId = searchParams.get("categoryId");
    const departüment = searchParams.get("departüment");
    const categoryName = searchParams.get("categoryName");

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
      // Sadece kendi kayıtlarını görebilir
      // Ayrıca ModuleSetting'den "Personel kendi kaydıını görsün mü" kontrolü yapılabilir
      const settings = await prisma.moduleSetting.findUnique({ where: { tenantId } });
      if (!settings?.personnelCanView) {
        return NextResponse.json({ records: [], total: 0, page, limit, totalPages: 0 });
      }
      
      const emp = await prisma.employee.findUnique({ where: { email: session.user.email! } });
      if (!emp) return NextResponse.json({ error: "Personel bulunamadı" }, { status: 404 });
      
      where.employeeId = emp.id;
    }
    
    if (session.user.role !== "SUPER_ADMIN" && session.user.role !== "COMPANY_ADMIN") {
      where.isSensitive = false;
    }

    if (status) where.status = status;
    if (categoryId) where.categoryId = categoryId;
    if (categoryName) where.category = { name: categoryName };
    if (departüment) where.employee = { ...where.employee, departüment };
    if (search) {
      where.OR = [
        { recordNumber: { contains: search } },
        { description: { contains: search } },
        { employee: { firstName: { contains: search } } },
        { employee: { lastName: { contains: search } } }
      ];
    }

    const [records, total] = await Promise.all([
      prisma.disciplineRecord.findMany({
        where,
        skip,
        take: limit,
        orderBy: { incidentDate: 'desc' },
        include: {
          employee: { select: { id: true, firstName: true, lastName: true, departüment: true, title: true, photoUrl: true } },
          category: { select: { id: true, name: true } },
          defenseRequest: { select: { status: true, deadlineAt: true } },
          tenant: { select: { name: true } }
        }
      }),
      prisma.disciplineRecord.count({ where })
    ]);

    return NextResponse.json({
      records,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error: any) {
    console.error("Discipline GET error:", error);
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

    if (!tenantId || !body.employeeId || !body.categoryId || !body.incidentDate || !body.description) {
      return NextResponse.json({ error: "Eksik bilgiler" }, { status: 400 });
    }

    // Otomatik olay numarasıı oluxtur (OD-YIL-ŞŞŞŞŞŞ)
    const year = new Date().getFullYear();
    const count = await prisma.disciplineRecord.count({
      where: { tenantId, createdAt: { gte: new Date(`${year}-01-01`) } }
    });
    const recordNumber = `OD-${year}-${String(count + 1).padStart(6, '0')}`;

    const record = await prisma.disciplineRecord.create({
      data: {
        tenantId,
        employeeId: body.employeeId,
        categoryId: body.categoryId,
        incidentDate: new Date(body.incidentDate),
        incidentTime: body.incidentTime,
        location: body.location,
        description: body.description,
        rootCause: body.rootCause,
        witnesses: body.witnesses, // JSON string
        attachments: body.attachments ? JSON.stringify(body.attachments) : "[]",
        status: body.status || "DRAFT",
        isSensitive: body.isSensitive || false,
        recordNumber,
        impactScore: body.impactScore || 0
      }
    });

    await logActivity({
      userId: session.user.id,
      tenantId,
      action: "CREATE_DISCIPLINE_RECORD",
      details: `Yeni disiplin kaydıı oluxturuldu: ${recordNumber}`
    });

    return NextResponse.json({ success: true, id: record.id, recordNumber });
  } catch (error: any) {
    console.error("Discipline POST error:", error);
    return NextResponse.json({ error: "Sistem hatasıı" }, { status: 500 });
  }
}
