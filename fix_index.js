const fs = require('fs');
let schema = fs.readFileSync('prisma/schema.prisma', 'utf8');
schema = schema.replace('@@index([department])', '@@index([departmentId])');
fs.writeFileSync('prisma/schema.prisma', schema);
