import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { employees, tenantId: bodyTenantId } = await req.json();
    const tenantId = bodyTenantId || session.user.tenantId;

    if (!tenantId || !Array.isArray(employees)) {
      return NextResponse.json({ error: "Invalid data" }, { status: 400 });
    }

    const results = {
      success: 0,
      failed: 0,
      errors: [] as any[]
    };

    for (const empData of employees) {
      try {
        // Simple validation
        if (!empData.firstName || !empData.lastName || !empData.email) {
          throw new Error("Missing required fields (First Name, Last Name, Email)");
        }

        const standardFields: any = {
          tenantId,
          firstName: empData.firstName,
          lastName: empData.lastName,
          email: empData.email,
          phone: empData.phone,
          department: empData.department,
          title: empData.title,
          nationalId: empData.nationalId,
          employmentStatus: empData.employmentStatus || "ACTIVE",
          hireDate: empData.hireDate ? new Date(empData.hireDate) : null,
          seniorityDate: empData.seniorityDate ? new Date(empData.seniorityDate) : (empData.hireDate ? new Date(empData.hireDate) : null),
          salary: empData.salary ? parseFloat(empData.salary) : null,
          iban: empData.iban,
        };

        const employee = await prisma.employee.upsert({
          where: { email: empData.email },
          update: standardFields,
          create: standardFields
        });

        results.success++;
      } catch (err: any) {
        results.failed++;
        results.errors.push({ email: empData.email, error: err.message });
      }
    }

    await logActivity({
      tenantId,
      userId: session.user.id,
      type: "BULK_IMPORT",
      content: `${results.success} personel toplu olarak içe aktarıldı/güncellendi. ${results.failed} hata oluştu.`,
    });

    return NextResponse.json({ success: true, results });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
