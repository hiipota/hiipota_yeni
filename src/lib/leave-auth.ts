import { NextRequest } from "next/server";
import { Session } from "next-auth";

export const MANAGE_ROLES = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"];

export function resolveTenantId(session: Session | null, req: NextRequest): string | null {
  if (!session?.user) return null;
  const user = session.user as any;
  if (user.role === "SUPER_ADMIN") {
    const url = new URL(req.url);
    const tenantIdParam = url.searchParams.get("tenantId");
    if (tenantIdParam) return tenantIdParam;
  }
  return user.tenantId || null;
}

export function canManageLeave(session: Session | null): boolean {
  if (!session?.user) return false;
  const user = session.user as any;
  return MANAGE_ROLES.includes(user.role);
}
