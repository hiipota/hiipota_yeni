const fs = require('fs');

const path = 'src/lib/employee-fields.ts';
let content = fs.readFileSync(path, 'utf8');

const workModeField = `,
  {
    key: "workMode",
    label: "Çalýþma Modeli",
    type: "select",
    required: "REQUIRED",
    showOnEntry: true,
    description: "Personelin çalýþma düzeni (Ofis, Hibrit, Uzaktan).",
    order: 22
  }`;

// insert right before the end of the array
content = content.replace(/\]\s*;\s*$/, workModeField + '\n];\n');
fs.writeFileSync(path, content);
console.log('Employee fields updated.');
