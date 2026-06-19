import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { initializeOnboardingDocuments } from "@/lib/onboarding";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { hasPermission } from "@/lib/permissions";
import { logSystem } from "@/lib/system-logger";
import bcrypt from "bcryptjs";

/** GET /api/employees — Personel listesi */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    const sessionTenantId = session.user.tenantId;

    const { searchParams } = req.nextUrl;
    const search = searchParams.get("search") ?? "";
    const department = searchParams.get("department") ?? "";
    const status = searchParams.get("status") ?? "";
    const title = searchParams.get("title") ?? "";
    const bloodType = searchParams.get("bloodType") ?? "";
    const hireYear = searchParams.get("hireYear") ?? "";
    const gender = searchParams.get("gender") ?? "";
    const educationLevel = searchParams.get("educationLevel") ?? "";
    
    const page = parseInt(searchParams.get("page") ?? "1");
    const limit = parseInt(searchParams.get("limit") ?? "50");
    const skip = (page - 1) * limit;

    let sortBy = searchParams.get("sortBy") ?? "createdAt";
    const sortOrder = (searchParams.get("sortOrder") ?? "desc") as "asc" | "desc";

    const rawTenantId = searchParams.get("tenantId");
    const queryTenantId = (rawTenantId === "" || rawTenantId === "null") ? null : rawTenantId;
    const effectiveTenantId = isSuperAdmin ? queryTenantId : sessionTenantId;

    const where: Record<string, any> = {};
    if (effectiveTenantId) where.tenantId = effectiveTenantId;
    else if (!isSuperAdmin) where.tenantId = sessionTenantId;

    if (!isSuperAdmin) {
      where.NOT = {
        user: {
          role: "SUPER_ADMIN"
        }
      };
    }

    const isDirectory = searchParams.get("directory") === "true";

    if (session.user.role === "EMPLOYEE" && !isDirectory) {
      where.email = session.user.email!;
    }

    if (search) {
      where.OR = [
        { firstName: { contains: search } },
        { lastName: { contains: search } },
        { email: { contains: search } },
        { department: { contains: search } },
        { title: { contains: search } },
      ];
    }
    if (department) where.department = department;
    if (status) where.employmentStatus = status;
    if (title) where.title = title;
    if (bloodType) where.bloodType = bloodType;
    if (gender) where.gender = gender;
    if (educationLevel) where.educationLevel = educationLevel;
    if (hireYear) {
      const year = parseInt(hireYear);
      if (!isNaN(year)) {
        where.hireDate = {
          gte: new Date(`${year}-01-01`),
          lte: new Date(`${year}-12-31T23:59:59.999Z`)
        };
      }
    }

    let orderBy: any = {};
    if (sortBy === "company") sortBy = "tenant.name";
    if (sortBy === "fullName") {
      orderBy = [{ firstName: sortOrder }, { lastName: sortOrder }];
    } else if (sortBy === "tenant.name") {
      orderBy = { tenant: { name: sortOrder } };
    } else if (sortBy === "firstManager" || sortBy === "reportingManager" || sortBy === "leaveApprover1" || sortBy === "leaveApprover2") {
      orderBy = { [sortBy]: { firstName: sortOrder } };
    } else {
      orderBy = { [sortBy]: sortOrder };
    }

    const [employees, total] = await Promise.all([
      prisma.employee.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          department: true,
          title: true,
          employmentStatus: true,
          photoUrl: true,
          phone: true,
          gender: true,
          nationalId: true,
          birthDate: true,
          address: true,
          bloodType: true,
          emergencyName: true,
          emergencyPhone: true,
          educationLevel: true,
          hireDate: true,
          seniorityDate: true,
          terminationDate: true,
          contractType: true,
          salary: true,
          salaryType: true,
          iban: true,
          firstManagerId: true,
          reportingManagerId: true,
          leaveApprover1Id: true,
          leaveApprover2Id: true,
          createdAt: true,
          tenantId: true,
          userId: true,
          tenant: { select: { id: true, name: true } },
          firstManager: { select: { id: true, firstName: true, lastName: true } },
          reportingManager: { select: { id: true, firstName: true, lastName: true } },
          leaveApprover1: { select: { id: true, firstName: true, lastName: true } },
          leaveApprover2: { select: { id: true, firstName: true, lastName: true } },
          customFieldValues: {
            select: {
              value: true,
              definition: {
                select: { name: true }
              }
            }
          }
        }
      }),
      prisma.employee.count({ where })
    ]);

    const flattenedEmployees = employees.map((emp: any) => {
      const customFields: Record<string, any> = {};
      emp.customFieldValues.forEach((val: any) => {
        customFields[`custom_${val.definition.name.toLowerCase().replace(/\s+/g, "_")}`] = val.value;
      });
      
      const { customFieldValues, ...rest } = emp;
      
      const now = new Date();
      const hireDate = emp.hireDate || now;
      const seniority = now.getFullYear() - hireDate.getFullYear();
      let leaveBalance = 0;
      if (seniority >= 15) leaveBalance = 26;
      else if (seniority >= 5) leaveBalance = 20;
      else if (seniority >= 1) leaveBalance = 14;

      return { ...rest, ...customFields, leaveBalance };
    });

    return NextResponse.json({
      employees: flattenedEmployees,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error: any) {
    const session = await getServerSession(authOptions);
    await logSystem({
      tenantId: session?.user?.tenantId || "unknown",
      userId: session?.user?.id || "unknown",
      type: "ERROR",
      level: "FULL",
      data: { error: error.message, stack: error.stack, url: req.url },
      sessionId: "api-error"
    });
    return NextResponse.json({ error: "Sistem hatası" }, { status: 500 });
  }
}

/** POST /api/employees — Yeni personel ekle */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const MANAGE_ROLES = ["SUPER_ADMIN", "COMPANY_ADMIN"];
    if (!session || !MANAGE_ROLES.includes(session.user.role)) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    }
    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    const body = await req.json();
    
    const tenantId = isSuperAdmin ? (body.tenantId || session.user.tenantId) : session.user.tenantId;

    if (!tenantId || !body.firstName || !body.lastName || !body.email) {
      return NextResponse.json({ error: "Eksik bilgiler" }, { status: 400 });
    }

    const existingEmail = await prisma.employee.findFirst({ where: { tenantId, email: body.email } });
    if (existingEmail) return NextResponse.json({ error: "Bu E-posta adresi ile Şirketinizde zaten kayıtlı bir personel var." }, { status: 400 });
    
    if (body.nationalId) {
      const existingTC = await prisma.employee.findFirst({ where: { tenantId, nationalId: body.nationalId } });
      if (existingTC) return NextResponse.json({ error: "Bu TCKN ile Şirketinizde zaten kayıtlı bir personel var." }, { status: 400 });
    }

    const standardFields = {};
    const customFields = {};
    const previousExperiences = body.previousExperiences || [];
    
    Object.keys(body).forEach(key => {
      if (key.startsWith("custom_")) {
        customFields[key] = body[key];
      } else if (key !== "tenantId" && key !== "previousExperiences") {
        standardFields[key] = body[key];
      }
    });

    let user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user) {
      const passwordHash = await bcrypt.hash("123456", 10);
      user = await prisma.user.create({
        data: {
          tenantId,
          username: body.email.split("@")[0] + "_" + Math.floor(Math.random() * 10000),
          email: body.email,
          firstName: body.firstName,
          lastName: body.lastName,
          passwordHash,
          role: "EMPLOYEE",
          isAlsoEmployee: true
        }
      });
      if (body.photoUrl) {
        await prisma.$executeRawUnsafe(
          "UPDATE User SET photoUrl = ? WHERE id = ?",
          body.photoUrl,
          user.id
        );
      }
    } else {
      await prisma.$executeRawUnsafe(
        "UPDATE User SET firstName = ?, lastName = ?, photoUrl = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?",
        body.firstName,
        body.lastName,
        body.photoUrl || user.photoUrl,
        user.id
      );
    }

    const employee = await prisma.employee.create({
      data: {
        ...standardFields,
        tenantId,
        userId: user.id,
        birthDate: body.birthDate ? new Date(body.birthDate) : null,
        hireDate: body.hireDate ? new Date(body.hireDate) : null,
        seniorityDate: body.seniorityDate ? new Date(body.seniorityDate) : null,
        terminationDate: body.terminationDate ? new Date(body.terminationDate) : null,
        salary: body.salary ? parseFloat(body.salary) : null,
        employmentHistories: previousExperiences.length > 0 ? {
          create: previousExperiences.map((exp) => ({
            companyName: exp.companyName,
            startDate: new Date(exp.startDate),
            endDate: exp.endDate ? new Date(exp.endDate) : null,
            sector: exp.sector || null,
            position: exp.position || null
          }))
        } : undefined
      }
    });

    for (const [key, value] of Object.entries(customFields)) {
      const fieldName = key.replace("custom_", "").replace(/_/g, " ");
      let definition = await prisma.customFieldDefinition.findFirst({
        where: { tenantId, name: { equals: fieldName } }
      });
      if (!definition) {
        definition = await prisma.customFieldDefinition.create({
          data: { tenantId, name: fieldName, type: "TEXT" }
        });
      }
      await prisma.customFieldValue.create({
        data: { employeeId: employee.id, definitionId: definition.id, value: String(value) }
      });
    }

    await initializeOnboardingDocuments(tenantId, [employee.id]);

    await logActivity({
      userId: session.user.id,
      tenantId,
      action: "CREATE_EMPLOYEE",
      details: "Yeni personel eklendi: " + body.firstName + " " + body.lastName
    });

    return NextResponse.json({ success: true, id: employee.id });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}