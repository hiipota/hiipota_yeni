const fs = require('fs');
let schema = fs.readFileSync('prisma/schema.prisma', 'utf8');

// Replace in Employee
schema = schema.replace('  department             String?', '  departmentId           String?');
schema = schema.replace('  title                  String?', '  positionId             String?\n  department             Department?              @relation(fields: [departmentId], references: [id])\n  position               Position?                @relation(fields: [positionId], references: [id])');

// Add relation back to Department
schema = schema.replace('  overtimeBudgets OvertimeBudget[]', '  overtimeBudgets OvertimeBudget[]\n  employees       Employee[]');

// Add relation back to Position
schema = schema.replace('  tenant    Tenant   @relation(fields: [tenantId], references: [id])', '  tenant    Tenant   @relation(fields: [tenantId], references: [id])\n  employees Employee[]');

fs.writeFileSync('prisma/schema.prisma', schema);
