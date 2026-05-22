import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import LogViewer from "./LogViewer";

export default async function LogsPage() {
  const session = await getServerSession(authOptions);
  
  if (!session) return null;

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isCompanyAdmin = session.user.role === "COMPANY_ADMIN" || session.user.role === "HR_ADMIN";
  
  const logFilter = isSuperAdmin ? {} 
                  : isCompanyAdmin ? { tenantId: session.user.tenantId! }
                  : { userId: session.user.id };

  const logs = await prisma.activity.findMany({
    where: logFilter,
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      user: { select: { username: true } },
      tenant: { select: { name: true } }
    }
  });

  const tenants = isSuperAdmin ? await prisma.tenant.findMany({ select: { id: true, name: true, logRetentionDays: true } }) : undefined;

  return (
    <LogViewer initialLogs={logs} isSuperAdmin={isSuperAdmin} tenants={tenants} />
  );
}
