const fs = require('fs');
const path = require('path');

const apiPath = path.join(__dirname, '../src/app/api/employees/route.ts');
let content = fs.readFileSync(apiPath, 'utf8');

content = content.replace(/\r\n/g, '\n');

const targetStr = `    where.NOT = {
      user: {
        role: "SUPER_ADMIN"
      }
    };`;

const replacementStr = `    if (!isSuperAdmin) {
      where.NOT = {
        user: {
          role: "SUPER_ADMIN"
        }
      };
    }`;

if (content.includes(targetStr)) {
  content = content.replace(targetStr, replacementStr);
  console.log('employees/route.ts successfully updated.');
} else {
  console.error('Error: target string not found in employees/route.ts');
}

fs.writeFileSync(apiPath, content, 'utf8');
