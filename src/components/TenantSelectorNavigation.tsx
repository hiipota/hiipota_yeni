"use client";

import TenantSelector from "./TenantSelector";

interface Props {
  tenants: { id: string; name: string }[];
  currentTenantId?: string | null;
}

/** @deprecated Doğrudan TenantSelector variant="banner" syncToUrl kullanın */
export default function TenantSelectorNavigation({ tenants, currentTenantId }: Props) {
  return (
    <TenantSelector
      variant="banner"
      tenants={tenants}
      selectedTenantId={currentTenantId ?? null}
      syncToUrl
    />
  );
}
