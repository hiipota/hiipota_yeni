import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { employeeId, documents } = await req.json(); // documents: { docId: string, isCustom: boolean }[]
    if (!employeeId || !documents || !Array.isArray(documents)) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    const employee = await (prisma as any).employee.findUnique({ where: { id: employeeId } });
    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    for (const doc of documents) {
      const docIdField = doc.isCustom ? "customDocumentId" : "templateId";
      
      const existingRecord = await (prisma as any).employeeOnboardingFile.findFirst({
        where: { employeeId, [docIdField]: doc.id }
      });

      if (existingRecord) {
        await (prisma as any).employeeOnboardingFile.update({
          where: { id: existingRecord.id },
          data: {
            status: "APPROVED",
            note: "Toplu onay işlemi ile sistemden tamamlandı işaretlendi."
          }
        });
      } else {
        await (prisma as any).employeeOnboardingFile.create({
          data: {
            employeeId,
            [docIdField]: doc.id,
            status: "APPROVED",
            note: "Toplu onay işlemi ile sistemden tamamlandı işaretlendi."
          }
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Bulk approve error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
