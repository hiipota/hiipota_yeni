const fs = require('fs');
let schema = fs.readFileSync('prisma/schema.prisma', 'utf8');

if (!schema.includes('customDomain')) {
  schema = schema.replace('  slug              String   @unique', '  slug              String   @unique\n  customDomain      String?  @unique');
  fs.writeFileSync('prisma/schema.prisma', schema);
}
