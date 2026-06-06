const fs = require('fs');
const path = require('path');

const authPath = path.join(__dirname, '..', 'src', 'lib', 'auth.ts');
if (fs.existsSync(authPath)) {
  let content = fs.readFileSync(authPath, 'utf8');
  
  if (!content.includes('token.hasExamsPermission')) {
    // JWT kısmına ekleme
    const jwtSearch = 'token.twoFactorMode = dbUser.tenant?.twoFactorMode || "NONE";';
    const jwtInsert = '\n                const examsPermission = await prisma.modulePermission.findFirst({\n                  where: { userId: u.id as string, module: "EXAMS" }\n                });\n                token.hasExamsPermission = !!examsPermission;';
    content = content.replace(jwtSearch, jwtSearch + jwtInsert);

    // Session kısmına ekleme
    const sessionSearch = 'sUser.twoFactorMode = token.twoFactorMode || "NONE";';
    const sessionInsert = '\n      sUser.hasExamsPermission = token.hasExamsPermission;';
    content = content.replace(sessionSearch, sessionSearch + sessionInsert);

    fs.writeFileSync(authPath, content, 'utf8');
    console.log('auth.ts updated successfully with exams permission mappings.');
  } else {
    console.log('auth.ts already contains exams permission mappings.');
  }
} else {
  console.log('auth.ts not found!');
}
