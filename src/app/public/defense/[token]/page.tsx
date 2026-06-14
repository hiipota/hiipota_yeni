import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import DefenseClient from "./DefenseClient";

export const metadata = {
  title: "Savunma Talebi Formu",
};

export default async function DefensePage({ params }: { params: { token: string } }) {
  const request = await prisma.defenseRequest.findUnique({
    where: { magicToken: params.token },
    include: {
      employee: { select: { firstName: true, lastName: true, title: true } },
      disciplineRecord: { 
        select: { 
          incidentDate: true, 
          description: true, 
          category: { select: { name: true } },
          tenant: { select: { name: true, logoUrl: true } }
        } 
      }
    }
  });

  if (!request) {
    notFound();
  }

  // Güvenlik: ŞŞirket adını vs client'a pasla
  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-3xl">
        <div className="mb-8 text-center">
          {request.disciplineRecord.tenant.logoUrl ? (
            <img src={request.disciplineRecord.tenant.logoUrl} alt="ŞŞirket Logosu" className="h-16 mx-auto mb-4" />
          ) : (
            <div className="w-16 h-16 bg-slate-800 rounded-2xl mx-auto mb-4 flex items-center justify-center text-white font-black text-2xl">
              {request.disciplineRecord.tenant.name.charAt(0)}
            </div>
          )}
          <h1 className="text-3xl font-black text-white">{request.disciplineRecord.tenant.name}</h1>
          <p className="text-slate-400 mt-2">Savunma Talep Formu</p>
        </div>

        <DefenseClient request={request} />
      </div>
    </div>
  );
}
