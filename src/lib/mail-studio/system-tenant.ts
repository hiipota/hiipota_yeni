import { prisma } from "@/lib/prisma";
import { SYSTEM_MAIL_TENANT_ID } from "@/lib/mail-catalog";

/** Mail Stüdyosu sistem şablonları için zorunlu pseudo-tenant */
export async function ensureSystemMailTenant() {
  const existing = await prisma.tenant.findUnique({
    where: { id: SYSTEM_MAIL_TENANT_ID },
    select: { id: true },
  });
  if (existing) return existing;

  return prisma.tenant.create({
    data: {
      id: SYSTEM_MAIL_TENANT_ID,
      slug: "system-mail-defaults",
      name: "Sistem Varsayılanları",
      isActive: true,
      activeModules: "[]",
      settingsJson: "{}",
    },
  });
}
