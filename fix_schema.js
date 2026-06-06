const fs = require('fs');
let content = fs.readFileSync('prisma/schema.prisma', 'utf8');

// Remove wrongly inserted fields
content = content.replace(/(\s+)workMode\s+String\?(\s+)hrNotes\s+String\?(\s+)employmentHistories\s+EmploymentHistory\[\]/, '');

// Now explicitly find the Employee model and insert it
// Find 'model Employee {' and then the first 'createdAt DateTime @default(now())' inside it.
let empIndex = content.indexOf('model Employee {');
if (empIndex !== -1) {
  let subContent = content.substring(empIndex);
  let createdAtIndex = subContent.indexOf('createdAt');
  if (createdAtIndex !== -1) {
    let before = content.substring(0, empIndex + createdAtIndex);
    let after = content.substring(empIndex + createdAtIndex);
    content = before + `workMode               String?
  hrNotes                String?
  employmentHistories    EmploymentHistory[]
  ` + after;
  }
}

fs.writeFileSync('prisma/schema.prisma', content);
console.log('Schema fixed successfully.');
