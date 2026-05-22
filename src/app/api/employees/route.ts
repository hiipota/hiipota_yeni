import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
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

    const sortBy = searchParams.get("sortBy") ?? "createdAt";
    const sortOrder = (searchParams.get("sortOrder") ?? "desc") as "asc" | "desc";

    const rawTenantId = searchParams.get("tenantId");
    const queryTenantId = (rawTenantId === "" || rawTenantId === "null") ? null : rawTenantId;
    const effectiveTenantId = isSuperAdmin ? queryTenantId : sessionTenantId;

    const where: Record<string, any> = {};
    if (effectiveTenantId) where.tenantId = effectiveTenantId;
    else if (!isSuperAdmin) where.tenantId = sessionTenantId;

    where.NOT = {
      user: {
        role: "SUPER_ADMIN"
      }
    };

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
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    const body = await req.json();
    
    const tenantId = isSuperAdmin ? (body.tenantId || session.user.tenantId) : session.user.tenantId;

    if (!tenantId || !body.firstName || !body.lastName || !body.email) {
      return NextResponse.json({ error: "Eksik bilgiler" }, { status: 400 });
    }

    // Split custom fields from standard fields
    const standardFields: any = {};
    const customFields: any = {};
    
    Object.keys(body).forEach(key => {
      if (key.startsWith("custom_")) {
        customFields[key] = body[key];
      } else if (key !== "tenantId") {
        standardFields[key] = body[key];
      }
    });

    // Create or find User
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
      // Update photoUrl separately with raw SQL
      if (body.photoUrl) {
        await (prisma as any).$executeRawUnsafe(
          "UPDATE User SET photoUrl = ? WHERE id = ?",
          body.photoUrl,
          user.id
        );
      }
    } else {
      // Sync existing user name and photo if they differ
      await (prisma as any).$executeRawUnsafe(
        "UPDATE User SET firstName = ?, lastName = ?, photoUrl = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?",
        body.firstName,
        body.lastName,
        (body.photoUrl as any) || (user as any).photoUrl,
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
      }
    });

    // Handle Custom Fields
    for (const [key, value] of Object.entries(customFields)) {
      const fieldName = key.replace("custom_", "").replace(/_/g, " ");
      
      // Find or create definition for this tenant
      let definition = await prisma.customFieldDefinition.findFirst({
        where: { tenantId, name: { equals: fieldName } }
      });

      if (!definition) {
        definition = await prisma.customFieldDefinition.create({
          data: {
            tenantId,
            name: fieldName,
            type: "TEXT"
          }
        });
      }

      await prisma.customFieldValue.create({
        data: {
          employeeId: employee.id,
          definitionId: definition.id,
          value: String(value)
        }
      });
    }

    await logActivity({
      tenantId,
      userId: session.user.id,
      type: "EMPLOYEE_CREATED",
      content: `${employee.firstName} ${employee.lastName} isimli yeni personel eklendi.`,
      metadata: { id: employee.id }
    });

    await logSystem({
      tenantId,
      userId: session.user.id,
      type: "AUDIT",
      level: "BASIC",
      data: { action: "CREATE_EMPLOYEE", employeeId: employee.id, name: `${employee.firstName} ${employee.lastName}` }
    });

    return NextResponse.json({ success: true, employee });
  } catch (error: any) {
    const session = await getServerSession(authOptions);
    await logSystem({
      tenantId: session?.user?.tenantId || "unknown",
      userId: session?.user?.id || "unknown",
      type: "ERROR",
      level: "FULL",
      data: { error: error.message, stack: error.stack },
      sessionId: "api-error"
    });
    return NextResponse.json({ error: "Personel eklenirken hata oluştu" }, { status: 500 });
  }
}

/** PATCH /api/employees — Personel bilgilerini güncelle */
export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";
    const userPermissions = JSON.parse((session.user as any)?.permissions || "[]");
    const hasHRRole = session.user.role === "HR_ADMIN" || userPermissions.includes("employees.edit");

    if (!isSuperAdmin && !isCompanyAdmin && !hasHRRole) {
      return NextResponse.json({ error: "Güncelleme yetkiniz bulunmamaktadır." }, { status: 403 });
    }

    const body = await req.json();
    const { id, ...updates } = body;

    if (!id) return NextResponse.json({ error: "ID belirtilmedi." }, { status: 400 });

    const employee = await prisma.employee.findUnique({ where: { id } });
    if (!employee) return NextResponse.json({ error: "Personel bulunamadı." }, { status: 404 });

    // Şirket kontrolü
    if (!isSuperAdmin && employee.tenantId !== session.user.tenantId) {
      return NextResponse.json({ error: "Bu şirket üzerinde işlem yapamazsınız." }, { status: 403 });
    }

    // Split custom fields from standard fields
    const standardFields: any = {};
    const customFields: any = {};
    
    const excludeFields = ["tenantId", "id", "userId", "email", "createdAt", "updatedAt", "firstManager", "reportingManager", "leaveApprover1", "leaveApprover2", "tenant", "user", "customFieldValues"];
    
    Object.keys(updates).forEach(key => {
      if (key.startsWith("custom_")) {
        customFields[key] = updates[key];
      } else if (!excludeFields.includes(key)) {
        standardFields[key] = updates[key];
      }
    });

    // Handle date and numeric types
    if (standardFields.birthDate) standardFields.birthDate = new Date(standardFields.birthDate);
    if (standardFields.hireDate) standardFields.hireDate = new Date(standardFields.hireDate);
    if (standardFields.seniorityDate) standardFields.seniorityDate = new Date(standardFields.seniorityDate);
    if (standardFields.terminationDate) standardFields.terminationDate = new Date(standardFields.terminationDate);
    if (standardFields.salary) standardFields.salary = parseFloat(standardFields.salary);

    const updatedEmployee = await prisma.employee.update({
      where: { id },
      data: standardFields
    });

    // Sync with User table
    if (employee.userId) {
      const userUpdates: any = {};
      if (standardFields.firstName) userUpdates.firstName = standardFields.firstName;
      if (standardFields.lastName) userUpdates.lastName = standardFields.lastName;
      if (standardFields.photoUrl !== undefined) (userUpdates as any).photoUrl = standardFields.photoUrl;

      if (Object.keys(userUpdates).length > 0) {
        // Use raw SQL to bypass stale Prisma client issues
        const sets: string[] = [];
        const params: any[] = [];
        
        if (userUpdates.firstName) {
          sets.push("firstName = ?");
          params.push(userUpdates.firstName);
        }
        if (userUpdates.lastName) {
          sets.push("lastName = ?");
          params.push(userUpdates.lastName);
        }
        if ((userUpdates as any).photoUrl !== undefined) {
          sets.push("photoUrl = ?");
          params.push((userUpdates as any).photoUrl);
        }
        
        if (sets.length > 0) {
          params.push(employee.userId);
          const query = `UPDATE User SET ${sets.join(", ")}, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`;
          await (prisma as any).$executeRawUnsafe(query, ...params);
        }
      }
    }

    // Handle Custom Fields
    const tenantId = employee.tenantId;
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

      await prisma.customFieldValue.upsert({
        where: {
          id: (await prisma.customFieldValue.findFirst({
            where: { employeeId: id, definitionId: definition.id }
          }))?.id || "new-id"
        },
        update: { value: String(value) },
        create: {
          employeeId: id,
          definitionId: definition.id,
          value: String(value)
        }
      });
    }

    await logActivity({
      tenantId: employee.tenantId,
      userId: session.user.id,
      type: "EMPLOYEE_UPDATED",
      content: `${updatedEmployee.firstName} ${updatedEmployee.lastName} isimli personelin bilgileri güncellendi.`,
      metadata: { id: updatedEmployee.id }
    });

    return NextResponse.json({ success: true, employee: updatedEmployee });
  } catch (error: any) {
    console.error("Employee PATCH error:", error);
    return NextResponse.json({ error: "Güncelleme sırasında hata oluştu: " + error.message }, { status: 500 });
  }
}
