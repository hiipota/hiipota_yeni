/** Platform geneli yükleyici ayarları için SYSTEM tenant kaydı */
export const SYSTEM_LOADER_TENANT_ID = "SYSTEM";

export function resolveLoaderTenantId(
  role: string | undefined,
  sessionTenantId: string | null | undefined
): string | null {
  if (role === "SUPER_ADMIN") {
    return sessionTenantId || SYSTEM_LOADER_TENANT_ID;
  }
  return sessionTenantId ?? null;
}
