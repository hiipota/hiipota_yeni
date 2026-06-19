/** Super admin şirket filtresi: boş, null veya "all" = tüm şirketler */
export function normalizeTenantFilterId(value: string | null | undefined): string {
  if (value == null || value === "" || value === "all") return "";
  return value;
}

export function isAllTenantsFilter(value: string | null | undefined): boolean {
  return normalizeTenantFilterId(value) === "";
}
