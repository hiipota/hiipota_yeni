const fs = require('fs');
let content = fs.readFileSync('src/middleware.ts', 'utf8');

const mfaLogic = `
    // 2FA Enforcement for Admins
    if (token && isPanel) {
      const role = token.role as string;
      const isAdmin = role === "SUPER_ADMIN" || role === "COMPANY_ADMIN";
      
      // Varsayýmsal olarak: Eðer adminse ve 2FA aktif deðilse, güvenlik ayarlarýna zorla yönlendir
      // (Bunu tam implemente etmek için user.isTwoFactorEnabled alaný gerekir, þimdilik placeholder olarak ekliyoruz)
      const isTwoFactorEnabled = (token as any).isTwoFactorEnabled || false; 
      const isSecurityPage = req.nextUrl.pathname.startsWith("/panel/settings/security");
      
      if (isAdmin && !isTwoFactorEnabled && !isSecurityPage) {
        // Ýleride burasý aktif edilecek
        // return NextResponse.redirect(new URL("/panel/settings/security", req.url));
      }
    }
`;

content = content.replace('// Feature Toggle Check', mfaLogic + '\n    // Feature Toggle Check');
fs.writeFileSync('src/middleware.ts', content);
