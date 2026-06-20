import { NextRequest } from "next/server";
import { Session } from "next-auth";
import { isAllTenantsFilter } from "@/lib/tenant-filter";

export const MANAGE_ROLES = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"] as const;

export function isSuperAdmin(session: Session | null): boolean {
  return session?.user?.role === "SUPER_ADMIN";
}

export function isTenantAdmin(session: Session | null): boolean {
  if (!session?.user?.role) return false;
  return (
    session.user.role === "SUPER_ADMIN" ||
    session.user.role === "COMPANY_ADMIN" ||
    session.user.role === "HR_ADMIN" ||
    session.user.role === "ADMIN"
  );
}

export function resolveTenantId(session: Session | null, req: NextRequest): string | null {
  if (!session?.user) return null;
  if (isSuperAdmin(session)) {
    const tenantIdParam = new URL(req.url).searchParams.get("tenantId");
    if (tenantIdParam && !isAllTenantsFilter(tenantIdParam)) return tenantIdParam;
  }
  return session.user.tenantId || null;
}

export function resolveScopedTenantId(
  session: Session | null,
  requestedTenantId?: string | null
): { ok: true; tenantId: string } | { ok: false; status: number; error: string } {
  if (!session?.user) {
    return { ok: false, status: 401, error: "Yetkisiz erişim" };
  }

  if (isSuperAdmin(session)) {
    const tid =
      requestedTenantId && !isAllTenantsFilter(requestedTenantId)
        ? requestedTenantId
        : session.user.tenantId ?? "SYSTEM";
    if (!tid) {
      return { ok: false, status: 400, error: "Tenant ID gerekli" };
    }
    return { ok: true, tenantId: tid };
  }

  const sessionTenantId = session.user.tenantId;
  if (!sessionTenantId) {
    return { ok: false, status: 400, error: "Tenant ID gerekli" };
  }

  if (
    requestedTenantId &&
    !isAllTenantsFilter(requestedTenantId) &&
    requestedTenantId !== sessionTenantId
  ) {
    return { ok: false, status: 403, error: "Yetkisiz erişim" };
  }

  return { ok: true, tenantId: sessionTenantId };
}

export function assertResourceTenant(session: Session | null, resourceTenantId: string): boolean {
  if (!session?.user) return false;
  if (isSuperAdmin(session)) return true;
  return session.user.tenantId === resourceTenantId;
}

export function canManageLeave(session: Session | null): boolean {
  if (!session?.user) return false;
  return MANAGE_ROLES.includes(session.user.role as (typeof MANAGE_ROLES)[number]);
}

export function isCompanyLevelAdmin(session: Session | null): boolean {
  if (!session?.user?.role) return false;
  const role = session.user.role;
  return role === "COMPANY_ADMIN" || role === "HR_ADMIN" || role === "ADMIN";
}

export async function resolveManagedTenantId(
  session: Session | null,
  requestedTenantId?: string | null,
  loadFirstTenant?: () => Promise<string | null>
): Promise<{ ok: true; tenantId: string } | { ok: false; status: number; error: string }> {
  if (!session?.user) {
    return { ok: false, status: 401, error: "Yetkisiz erişim" };
  }

  if (isSuperAdmin(session)) {
    if (requestedTenantId && !isAllTenantsFilter(requestedTenantId)) {
      return { ok: true, tenantId: requestedTenantId };
    }
    if (loadFirstTenant) {
      const fallback = await loadFirstTenant();
      if (fallback) return { ok: true, tenantId: fallback };
    }
    if (session.user.tenantId) {
      return { ok: true, tenantId: session.user.tenantId };
    }
    return { ok: false, status: 400, error: "Tenant ID gerekli" };
  }

  return resolveScopedTenantId(session, requestedTenantId);
}

export function verifyCronAuth(req: NextRequest | Request): boolean {
  const authHeader = req.headers.get("authorization");
  const secret = process.env.CRON_SECRET || process.env.CRON_SEÇCRET;
  if (!secret) return false;
  return authHeader === `Bearer ${secret}`;
}
