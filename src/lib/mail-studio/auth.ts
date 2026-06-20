import { Session } from "next-auth";
import {
  canManageLeave,
  isSuperAdmin,
  resolveScopedTenantId,
} from "@/lib/tenant-auth";

export { isSuperAdmin, resolveScopedTenantId };

export function canManageMailStudio(session: Session | null): boolean {
  return canManageLeave(session);
}

export function resolveEffectiveTenantForTest(
  session: Session,
  scopeTenantId: string
): string {
  if (scopeTenantId === "SYSTEM") {
    return session.user.tenantId ?? scopeTenantId;
  }
  return scopeTenantId;
}
