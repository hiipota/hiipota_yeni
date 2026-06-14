import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import WhistleblowingClient from "./WhistleblowingClient";

export const metadata = {
  title: "Etik ve İhbar Bildirimi",
};

export default async function WhistleblowingPage({ params }: { params: { companySlug: string } }) {
  const tenant = await prisma.tenant.findUnique({
    where: { slug: params.companySlug },
    select: { id: true, name: true, logoUrl: true }
  });

  if (!tenant) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-3xl">
        <div className="mb-8 text-center">
          {tenant.logoUrl ? (
            <img src={tenant.logoUrl} alt="ŞŞirket Logosu" className="h-16 mx-auto mb-4" />
          ) : (
            <div className="w-16 h-16 bg-slate-800 rounded-2xl mx-auto mb-4 flex items-center justify-center text-white font-black text-2xl">
              {tenant.name.charAt(0)}
            </div>
          )}
          <h1 className="text-3xl font-black text-white">{tenant.name}</h1>
          <p className="text-red-400 mt-2 font-bold uppercase tracking-widest text-sm">Etik ve İhbar Bildirim Kanalı</p>
        </div>

        <WhistleblowingClient tenantId={tenant.id} />
      </div>
    </div>
  );
}
