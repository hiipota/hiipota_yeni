
const { execSync } = require('child_process');
try {
  execSync('npx ts-node --compiler-options "{\\\"module\\\":\\\"CommonJS\\\"}" prisma/seed-approvals.ts', { stdio: 'inherit' });
} catch (e) {
  process.exit(1);
}
