import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import PermissionsClient from "./PermissionsClient";

export default async function PermissionsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/auth/login");

  if (!["SUPER_ADMIN", "COMPANY_ADMIN"].includes(session.user.role)) {
    redirect("/panel/movements");
  }

  const whereClause = session.user.role === "SUPER_ADMIN" ? {} : { tenantId: session.user.tenantId };
  
  const users = await prisma.user.findMany({
    where: whereClause,
    select: { 
      id: true, 
      username: true, 
      email: true, 
      role: true, 
      tenant: { select: { name: true } } 
    },
    orderBy: { createdAt: "desc" }
  });

  return <PermissionsClient initialUsers={users as any} currentUserRole={session.user.role} />;
}
