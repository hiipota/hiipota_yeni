"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { isAllTenantsFilter } from "@/lib/tenant-filter";

export const MAIL_STUDIO_SYSTEM_TENANT_ID = "SYSTEM";

export type MailStudioScopeMode = "system" | "company";

type TenantRow = { id: string; name: string };

type MailStudioScopeContextValue = {
  isSuperAdmin: boolean;
  scopeMode: MailStudioScopeMode;
  effectiveTenantId: string;
  isSystemScope: boolean;
  selectedCompanyId: string | null;
  selectedCompanyName: string | null;
  tenants: TenantRow[];
  setScopeMode: (mode: MailStudioScopeMode) => void;
  setCompanyId: (id: string | null) => void;
};

const MailStudioScopeContext = createContext<MailStudioScopeContextValue | null>(null);

export function useMailStudioScope() {
  return useContext(MailStudioScopeContext);
}

function parseScopeFromUrl(tenantIdParam: string | null): {
  mode: MailStudioScopeMode;
  companyId: string | null;
} {
  if (!tenantIdParam || tenantIdParam === MAIL_STUDIO_SYSTEM_TENANT_ID) {
    return { mode: "system", companyId: null };
  }
  if (isAllTenantsFilter(tenantIdParam)) {
    return { mode: "system", companyId: null };
  }
  return { mode: "company", companyId: tenantIdParam };
}

export function MailStudioScopeProvider({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";

  const [tenants, setTenants] = useState<TenantRow[]>([]);
  const tenantIdParam = searchParams.get("tenantId");
  const parsed = parseScopeFromUrl(tenantIdParam);
  const [scopeMode, setScopeModeState] = useState<MailStudioScopeMode>(parsed.mode);
  const [selectedCompanyId, setSelectedCompanyIdState] = useState<string | null>(parsed.companyId);

  useEffect(() => {
    const next = parseScopeFromUrl(searchParams.get("tenantId"));
    setScopeModeState(next.mode);
    setSelectedCompanyIdState(next.companyId);
  }, [searchParams]);

  useEffect(() => {
    if (!isSuperAdmin) return;
    fetch("/api/admin/tenants")
      .then((r) => r.json())
      .then((d) => setTenants(d.tenants ?? []))
      .catch(console.error);
  }, [isSuperAdmin]);

  const pushTenantToUrl = useCallback(
    (tenantId: string) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("tenantId", tenantId);
      const query = params.toString();
      router.push(query ? `${pathname}?${query}` : pathname);
    },
    [router, pathname, searchParams]
  );

  const setScopeMode = useCallback(
    (mode: MailStudioScopeMode) => {
      if (mode === "system") {
        pushTenantToUrl(MAIL_STUDIO_SYSTEM_TENANT_ID);
        return;
      }
      setScopeModeState("company");
      if (selectedCompanyId) {
        pushTenantToUrl(selectedCompanyId);
      } else if (tenants[0]?.id) {
        pushTenantToUrl(tenants[0].id);
      }
    },
    [pushTenantToUrl, selectedCompanyId, tenants]
  );

  const setCompanyId = useCallback(
    (id: string | null) => {
      if (!id) return;
      pushTenantToUrl(id);
    },
    [pushTenantToUrl]
  );

  const selectedCompanyName = useMemo(
    () => tenants.find((t) => t.id === selectedCompanyId)?.name ?? null,
    [tenants, selectedCompanyId]
  );

  const effectiveTenantId = useMemo(() => {
    if (!isSuperAdmin) return session?.user?.tenantId ?? "";
    if (scopeMode === "system") return MAIL_STUDIO_SYSTEM_TENANT_ID;
    return selectedCompanyId ?? "";
  }, [isSuperAdmin, scopeMode, selectedCompanyId, session?.user?.tenantId]);

  const value = useMemo<MailStudioScopeContextValue>(
    () => ({
      isSuperAdmin: !!isSuperAdmin,
      scopeMode,
      effectiveTenantId,
      isSystemScope: effectiveTenantId === MAIL_STUDIO_SYSTEM_TENANT_ID,
      selectedCompanyId,
      selectedCompanyName,
      tenants,
      setScopeMode,
      setCompanyId,
    }),
    [
      isSuperAdmin,
      scopeMode,
      effectiveTenantId,
      selectedCompanyId,
      selectedCompanyName,
      tenants,
      setScopeMode,
      setCompanyId,
    ]
  );

  return (
    <MailStudioScopeContext.Provider value={value}>{children}</MailStudioScopeContext.Provider>
  );
}

export function mailStudioHref(path: string, tenantId: string | null | undefined): string {
  if (!tenantId || tenantId === MAIL_STUDIO_SYSTEM_TENANT_ID) {
    return `${path}?tenantId=${MAIL_STUDIO_SYSTEM_TENANT_ID}`;
  }
  return `${path}?tenantId=${encodeURIComponent(tenantId)}`;
}
