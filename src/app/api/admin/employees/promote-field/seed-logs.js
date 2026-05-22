const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seedLogs() {
  console.log('Seeding 50 sample logs...');
  
  const tenants = await prisma.tenant.findMany({ take: 2 });
  const users = await prisma.user.findMany({ take: 5 });
  
  const errorMessages = [
    "Unexpected end of JSON input at fetchAssets",
    "Failed to fetch employee list: Network timeout",
    "PrismaClientKnownRequestError: Unique constraint failed on the fields: (slug)",
    "Invalid token provided for 2FA verification",
    "SMTP Connection timeout: Failed to send onboarding email",
    "EPERM: operation not permitted, rename query_engine-windows.dll.node",
    "Missing required field: firstName in POST /api/employees",
    "Unauthorized access attempt to /api/admin/settings"
  ];

  const debugMessages = [
    "Fetching assets for tenant: teknopark",
    "User preferences updated: { viewMode: 'table' }",
    "Sidebar menu re-ordered for user: admin@teknopark.com",
    "CSV Report generated: 45 assets included",
    "Custom field configuration saved successfully",
    "User session validated: session-abc-123",
    "Middleware redirect: / -> /panel/dashboard"
  ];

  for (let i = 0; i < 50; i++) {
    const isError = Math.random() > 0.7;
    const tenant = tenants[Math.floor(Math.random() * tenants.length)];
    const user = users[Math.floor(Math.random() * users.length)];
    
    const type = isError ? "ERROR" : (Math.random() > 0.5 ? "DEBUG" : "AUDIT");
    const level = isError ? "error" : "BASIC";
    const data = isError 
      ? { message: errorMessages[Math.floor(Math.random() * errorMessages.length)], stack: "Error: ... at somefile.ts:123:45", url: "/api/test" }
      : { message: debugMessages[Math.floor(Math.random() * debugMessages.length)], timestamp: new Date().toISOString() };

    await prisma.systemLog.create({
      data: {
        tenantId: tenant?.id || "system",
        userId: user?.id || "system",
        type,
        level,
        data: JSON.stringify(data),
        sessionId: "session-" + Math.random().toString(36).substring(7),
        createdAt: new Date(Date.now() - Math.floor(Math.random() * 1000000000)) // Random past time
      }
    });
  }

  console.log('Successfully seeded 50 logs.');
}

seedLogs()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
