const fs = require('fs');
let content = fs.readFileSync('src/middleware.ts', 'utf8');

if (!content.includes('const hostname = req.headers.get("host");')) {
  const customDomainCode = `
    const hostname = req.headers.get("host");
    const isCustomDomain = hostname && !hostname.includes("localhost") && !hostname.includes("vercel.app");
    
    // Custom domain support placeholder - In the future, we can rewrite paths based on hostname
    // if (isCustomDomain) {
    //   return NextResponse.rewrite(new URL(\`/domain/\${hostname}\${req.nextUrl.pathname}\`, req.url));
    // }
`;
  content = content.replace('const token = req.nextauth.token;', customDomainCode + '\n    const token = req.nextauth.token;');
  fs.writeFileSync('src/middleware.ts', content);
}
