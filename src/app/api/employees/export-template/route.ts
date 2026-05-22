import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** GET /api/employees/export-template - Generates a CSV template with custom fields */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const customFields = await prisma.customFieldDefinition.findMany({
    where: { tenantId: session.user.tenantId }
  });

  const headers = [
    "firstName", "lastName", "email", "phone", "nationalId", "department", "title", "hireDate", "employmentStatus",
    ...customFields.map(cf => `custom_${cf.name.toLowerCase().replace(/\s+/g, "_")}`)
  ];

  const csvContent = headers.join(",") + "\n";
  
  return new NextResponse(csvContent, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": "attachment; filename=personel_sablon.csv"
    }
  });
}
