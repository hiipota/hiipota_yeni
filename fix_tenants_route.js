const fs = require('fs');
let content = fs.readFileSync('src/app/api/admin/tenants/route.ts', 'utf8');

// Add import
if (!content.includes('seedTenantDefaults')) {
  content = content.replace('import { backupTenant', 'import { seedTenantDefaults } from "@/lib/onboarding-seed";\nimport { backupTenant');
}

// Add call after employee creation
if (!content.includes('await seedTenantDefaults(tenant.id)')) {
  content = content.replace('return tenant;\n    });', 'await seedTenantDefaults(tenant.id);\n\n      return tenant;\n    });');
}

fs.writeFileSync('src/app/api/admin/tenants/route.ts', content);
