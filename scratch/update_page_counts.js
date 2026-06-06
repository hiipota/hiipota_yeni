const fs = require('fs');
const path = require('path');

const pagePath = path.join(__dirname, '../src/app/panel/page.tsx');
let content = fs.readFileSync(pagePath, 'utf8');

content = content.replace(/\r\n/g, '\n');

// 1. empCount model count target
const oldEmpCount = `    prisma.employee.count({
      where: {
        ...tenantFilter,
        NOT: {
          user: {
            role: "SUPER_ADMIN"
          }
        }
      }
    }),`;

const newEmpCount = `    prisma.employee.count({
      where: {
        ...tenantFilter,
        ...(isSuperAdmin ? {} : {
          NOT: {
            user: {
              role: "SUPER_ADMIN"
            }
          }
        })
      }
    }),`;

// 2. activeCount model count target
const oldActiveCount = `    prisma.employee.count({
      where: {
        ...tenantFilter,
        employmentStatus: "ACTIVE",
        NOT: {
          user: {
            role: "SUPER_ADMIN"
          }
        }
      }
    }),`;

const newActiveCount = `    prisma.employee.count({
      where: {
        ...tenantFilter,
        employmentStatus: "ACTIVE",
        ...(isSuperAdmin ? {} : {
          NOT: {
            user: {
              role: "SUPER_ADMIN"
            }
          }
        })
      }
    }),`;

// 3. passiveCount model count target
const oldPassiveCount = `    prisma.employee.count({
      where: {
        ...tenantFilter,
        employmentStatus: "PASSIVE",
        NOT: {
          user: {
            role: "SUPER_ADMIN"
          }
        }
      }
    }),`;

const newPassiveCount = `    prisma.employee.count({
      where: {
        ...tenantFilter,
        employmentStatus: "PASSIVE",
        ...(isSuperAdmin ? {} : {
          NOT: {
            user: {
              role: "SUPER_ADMIN"
            }
          }
        })
      }
    }),`;

// 4. latestEmployees findMany target
const oldLatestEmployees = `    prisma.employee.findMany({
      where: {
        ...tenantFilter,
        NOT: {
          user: {
            role: "SUPER_ADMIN"
          }
        }
      },
      include: {
        tenant: {
          select: {
            name: true
          }
        }
      },`;

const newLatestEmployees = `    prisma.employee.findMany({
      where: {
        ...tenantFilter,
        ...(isSuperAdmin ? {} : {
          NOT: {
            user: {
              role: "SUPER_ADMIN"
            }
          }
        })
      },
      include: {
        tenant: {
          select: {
            name: true
          }
        }
      },`;

if (content.includes(oldEmpCount)) {
  content = content.replace(oldEmpCount, newEmpCount);
  console.log('empCount query updated.');
} else {
  console.error('Error: empCount query not found.');
}

if (content.includes(oldActiveCount)) {
  content = content.replace(oldActiveCount, newActiveCount);
  console.log('activeCount query updated.');
} else {
  console.error('Error: activeCount query not found.');
}

if (content.includes(oldPassiveCount)) {
  content = content.replace(oldPassiveCount, newPassiveCount);
  console.log('passiveCount query updated.');
} else {
  console.error('Error: passiveCount query not found.');
}

if (content.includes(oldLatestEmployees)) {
  content = content.replace(oldLatestEmployees, newLatestEmployees);
  console.log('latestEmployees query updated.');
} else {
  console.error('Error: latestEmployees query not found.');
}

fs.writeFileSync(pagePath, content, 'utf8');
