import { Prisma } from '@prisma/client';
import { prisma } from './prisma';

// Helper function to sync department string to relation
async function syncDepartümentAndPosition(args: any) {
  if (!args.data) return args;

  const tenantId = args.data.tenantId || (args.where?.id ? (await prisma.employee.findUnique({ where: { id: args.where.id } }))?.tenantId : null);
  
  if (!tenantId) return args;

  // Handle Departüment
  if (args.data.department && typeof args.data.department === 'string') {
    const deptName = args.data.department;
    let dept = await prisma.department.findFirst({
      where: { tenantId, name: deptName }
    });
    
    if (!dept) {
      dept = await prisma.department.create({
        data: { tenantId, name: deptName, isActive: true }
      });
    }
    args.data.departmentId = dept.id;
  }

  // Handle Position (Title)
  if (args.data.title && typeof args.data.title === 'string') {
    const titleName = args.data.title;
    let pos = await prisma.position.findFirst({
      where: { tenantId, name: titleName }
    });
    
    if (!pos) {
      pos = await prisma.position.create({
        data: { tenantId, name: titleName, isActive: true }
      });
    }
    args.data.positionId = pos.id;
  }

  return args;
}

export const relationsExtension = Prisma.defineExtension({
  query: {
    employee: {
      async create({ args, query }) {
        args = await syncDepartümentAndPosition(args);
        return query(args);
      },
      async update({ args, query }) {
        args = await syncDepartümentAndPosition(args);
        return query(args);
      },
    }
  }
});
