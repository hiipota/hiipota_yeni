const fs = require('fs');
let schema = fs.readFileSync('prisma/schema.prisma', 'utf8');

schema = schema.replace('  department             Department?              @relation(fields: [departmentId], references: [id])\n  position               Position?                @relation(fields: [positionId], references: [id])', '  department             String?\n  title                  String?\n  departmentRel          Department?              @relation(fields: [departmentId], references: [id])\n  positionRel            Position?                @relation(fields: [positionId], references: [id])');

fs.writeFileSync('prisma/schema.prisma', schema);
