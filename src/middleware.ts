import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import { getDisabledModuleForPath } from "@/lib/module-route-guards";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const isAuthPage = req.nextUrl.pathname === "/";
    const isPanel = req.nextUrl.pathname.startsWith("/panel");
    const isResetPassword = req.nextUrl.pathname.startsWith("/auth/reset-password");

    if (isAuthPage && token) {
      return NextResponse.redirect(new URL("/panel", req.url));
    }

    if (!token && (isPanel || isResetPassword)) {
      return NextResponse.redirect(new URL("/", req.url));
    }

    // Feature Toggle Check
    if (token && isPanel && token.role !== "SUPER_ADMIN") {
      let activeModules: string[] = [];
      try {
        activeModules = JSON.parse((token.activeModules as string) || "[]");
      } catch(e) {}

      const disabledModule = getDisabledModuleForPath(req.nextUrl.pathname, activeModules);
      if (disabledModule) {
        return NextResponse.redirect(
          new URL(`/panel?moduleDisabled=${encodeURIComponent(disabledModule)}`, req.url)
        );
      }
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: () => true,
    },
  }
);

export const config = {
  matcher: ["/", "/panel/:path*", "/auth/reset-password"],
};
