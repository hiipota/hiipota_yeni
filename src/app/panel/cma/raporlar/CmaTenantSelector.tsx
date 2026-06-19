"use client";

import TenantSelector from "@/components/TenantSelector";

interface Props {
  selectedTenantId: string | null;
}

export default function CmaTenantSelector({ selectedTenantId }: Props) {
  return <TenantSelector selectedTenantId={selectedTenantId} syncToUrl />;
}
