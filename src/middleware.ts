import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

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

    // Şifre değişim kontrolü devre dışı bırakıldı.

    // Feature Toggle Check
    if (token && isPanel && token.role !== "SUPER_ADMIN") {
      let activeModules: string[] = [];
      try {
        activeModules = JSON.parse((token.activeModules as string) || "[]");
      } catch(e) {}
      
      const path = req.nextUrl.pathname;
      if (path.startsWith("/panel/announcements") && !activeModules.includes("announcements")) {
        return NextResponse.redirect(new URL("/panel", req.url));
      }
      if (path.startsWith("/panel/assets") && !activeModules.includes("assets")) {
        return NextResponse.redirect(new URL("/panel", req.url));
      }
      if (path.startsWith("/panel/performance") && !activeModules.includes("performance")) {
        return NextResponse.redirect(new URL("/panel", req.url));
      }
      if (path.startsWith("/panel/marketplace") && !activeModules.includes("marketplace")) {
        return NextResponse.redirect(new URL("/panel", req.url));
      }
      if (path.startsWith("/panel/crm") && !activeModules.includes("crm")) {
        return NextResponse.redirect(new URL("/panel", req.url));
      }
      if (path.startsWith("/panel/exams") && !activeModules.includes("exams")) {
        return NextResponse.redirect(new URL("/panel", req.url));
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
