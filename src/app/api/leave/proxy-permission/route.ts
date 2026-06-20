import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { resolveScopedTenantId } from "@/lib/tenant-auth";
import { canCreateProxyLeave } from "@/lib/leave-proxy";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const url = new URL(req.url);
  const tenantScope = resolveScopedTenantId(session, url.searchParams.get("tenantId"));
  if (!tenantScope.ok) {
    return NextResponse.json({ error: tenantScope.error }, { status: tenantScope.status });
  }

  const canProxy = await canCreateProxyLeave(session, tenantScope.tenantId);
  return NextResponse.json({ canProxy, tenantId: tenantScope.tenantId });
}
