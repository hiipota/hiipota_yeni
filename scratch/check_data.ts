import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  const tenants = await prisma.tenant.findMany();
  console.log("Tenants:", tenants.map(t => ({ id: t.id, name: t.name })));
  for (const t of tenants) {
    const count = await prisma.employee.count({ where: { tenantId: t.id } });
    console.log(`Tenant ${t.name} (${t.id}) has ${count} employees.`);
    const reports = await prisma.leaveRequest.count({ where: { tenantId: t.id } });
    console.log(`Tenant ${t.name} has ${reports} leave requests.`);
  }
}
main();
