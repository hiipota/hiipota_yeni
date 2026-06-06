import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const customDocs = await (prisma as any).customOnboardingDocument.findMany();
    
    for (const doc of customDocs) {
      let changed = false;
      let newName = doc.name;
      let newDesc = doc.description;

      // Dummy seed verilerinde Türkçe bozulmalar olmuş olabilir:
      if (newName.includes('Maa') && newName.includes('Bordrosu')) {
         newName = "Maaş Bordrosu (Önceki)";
         changed = true;
      }
      if (newName.includes('Sa') && newName.includes('Raporu')) {
         newName = "Sağlık Raporu (Ek)";
         changed = true;
      }
      if (newName.includes('G') && newName.includes('venlik Formu')) {
         newName = "Güvenlik Formu";
         changed = true;
      }

      if (newDesc) {
         if (newDesc.includes('al') && newDesc.includes('t')) {
            newDesc = "Önceki iş yerinden alınmış.";
            changed = true;
         }
         if (newDesc.includes('al') && newDesc.includes('d')) {
            // ek saglik raporu
            newDesc = "Ek sağlık raporu.";
            changed = true;
         }
      }

      if (changed) {
        await (prisma as any).customOnboardingDocument.update({
          where: { id: doc.id },
          data: { name: newName, description: newDesc }
        });
      }
    }

    return NextResponse.json({ success: true, message: "Custom Turkish descriptions fixed" });
  } catch (error) {
    console.error("Fix error", error);
    return NextResponse.json({ error: "Fix Error" }, { status: 500 });
  }
}
