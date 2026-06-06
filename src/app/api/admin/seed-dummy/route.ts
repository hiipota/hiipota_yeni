import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    console.log("Seeding custom documents and employee files...");

    const tenants = await (prisma as any).tenant.findMany({ take: 2 });
    if (tenants.length < 1) {
       return NextResponse.json({ error: "Not enough tenants" });
    }

    const tenant1 = tenants[0];
    const tenant2 = tenants.length > 1 ? tenants[1] : tenants[0];

    // 1. Create Custom Documents
    let doc1 = await (prisma as any).customOnboardingDocument.findFirst({ where: { tenantId: tenant1.id, name: "Baret Zimmet Formu" } });
    if (!doc1) {
      doc1 = await (prisma as any).customOnboardingDocument.create({
        data: {
          tenantId: tenant1.id,
          name: "Baret Zimmet Formu",
          description: "Sahaya cikacak tum personel icin zorunlu baret teslim formu.",
          status: "MANDATORY",
          order: 10,
          hasExpiry: false,
          expiryWarningDays: 15
        }
      });
    }

    let doc2 = await (prisma as any).customOnboardingDocument.findFirst({ where: { tenantId: tenant2.id, name: "Psikoteknik Belgesi" } });
    if (!doc2) {
      doc2 = await (prisma as any).customOnboardingDocument.create({
        data: {
          tenantId: tenant2.id,
          name: "Psikoteknik Belgesi",
          description: "Surucu personellerin her 5 yilda bir almasi gereken saglik raporu.",
          status: "MANDATORY",
          order: 15,
          hasExpiry: true,
          expiryWarningDays: 30
        }
      });
    }

    // 2. Fetch employees for these tenants
    const emp1 = await (prisma as any).employee.findMany({ where: { tenantId: tenant1.id }, take: 4 });
    const emp2 = await (prisma as any).employee.findMany({ where: { tenantId: tenant2.id }, take: 4 });

    // 3. Assign files to employees
    // Tenant 1
    if (emp1[0]) {
       const exists = await (prisma as any).employeeOnboardingFile.findFirst({ where: { employeeId: emp1[0].id, customDocumentId: doc1.id } });
       if (!exists) {
          await (prisma as any).employeeOnboardingFile.create({
            data: {
              employeeId: emp1[0].id,
              customDocumentId: doc1.id,
              status: "APPROVED",
              fileUrl: "/assets/dummy-baret.pdf",
              receivedAt: new Date()
            }
          });
       }
    }
    
    if (emp1[1]) {
       const exists = await (prisma as any).employeeOnboardingFile.findFirst({ where: { employeeId: emp1[1].id, customDocumentId: doc1.id } });
       if (!exists) {
          await (prisma as any).employeeOnboardingFile.create({
            data: {
              employeeId: emp1[1].id,
              customDocumentId: doc1.id,
              status: "REJECTED", 
              fileUrl: "/assets/dummy-wrong.pdf",
              receivedAt: new Date(),
              note: "Imza eksik, yeniden yukleyin."
            }
          });
       }
    }

    if (emp1[2]) {
       const exists = await (prisma as any).employeeOnboardingFile.findFirst({ where: { employeeId: emp1[2].id, customDocumentId: doc1.id } });
       if (!exists) {
          await (prisma as any).employeeOnboardingFile.create({
            data: {
              employeeId: emp1[2].id,
              customDocumentId: doc1.id,
              status: "PENDING", 
              fileUrl: "/assets/dummy-waiting.pdf",
              receivedAt: new Date()
            }
          });
       }
    }

    // Tenant 2
    if (emp2[0]) {
       const exists = await (prisma as any).employeeOnboardingFile.findFirst({ where: { employeeId: emp2[0].id, customDocumentId: doc2.id } });
       if (!exists) {
          await (prisma as any).employeeOnboardingFile.create({
            data: {
              employeeId: emp2[0].id,
              customDocumentId: doc2.id,
              status: "APPROVED",
              fileUrl: "/assets/dummy-psikoteknik.pdf",
              receivedAt: new Date()
            }
          });
       }
    }

    return NextResponse.json({ success: true, message: "Seed ok" });
  } catch (error) {
    console.error("Seed error", error);
    return NextResponse.json({ error: "Seed Error" }, { status: 500 });
  }
}
