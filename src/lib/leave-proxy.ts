import { Session } from "next-auth";
import { prisma } from "@/lib/prisma";
import { MANAGE_ROLES } from "@/lib/tenant-auth";
import { resolveAuthorizedModules } from "@/lib/session-auth";

/** Başkası adına izin talebi oluşturma yetkisi */
export async function canCreateProxyLeave(
  session: Session | null,
  tenantId: string
): Promise<boolean> {
  if (!session?.user) return false;

  const role = session.user.role;
  if (MANAGE_ROLES.includes(role as (typeof MANAGE_ROLES)[number])) return true;

  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { moduleManagers: true },
  });
  if (!tenant) return false;

  const actorEmployee = await prisma.employee.findFirst({
    where: { email: session.user.email ?? "", tenantId },
    select: { id: true },
  });

  const modules = resolveAuthorizedModules(
    tenant.moduleManagers,
    session.user.id,
    actorEmployee?.id
  );
  return modules.includes("leave");
}

export function getSubmitterDisplayName(session: Session | null): string {
  if (!session?.user) return "Yetkili kullanıcı";
  const first = session.user.firstName ?? session.user.name?.split(" ")[0] ?? "";
  const last = session.user.lastName ?? session.user.name?.split(" ").slice(1).join(" ") ?? "";
  const full = `${first} ${last}`.trim();
  return full || session.user.email || "Yetkili kullanıcı";
}
