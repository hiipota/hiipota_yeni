
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  console.log('Cleaning up orphaned records...');

  // 1. Find PerformanceReviews with missing employees
  const reviews = await prisma.performanceReview.findMany({
    select: { id: true, employeeId: true, reviewerId: true }
  });
  
  const employeeIds = (await prisma.employee.findMany({ select: { id: true } })).map(e => e.id);
  
  const orphanedReviews = reviews.filter(r => !employeeIds.includes(r.employeeId) || !employeeIds.includes(r.reviewerId));
  
  if (orphanedReviews.length > 0) {
    console.log(`Deleting ${orphanedReviews.length} orphaned performance reviews...`);
    await prisma.performanceReview.deleteMany({
      where: { id: { in: orphanedReviews.map(r => r.id) } }
    });
  }

  // 2. Do the same for other relations if necessary (e.g. LeaveRequest, Expense)
  // Check LeaveRequest
  const leaveRequests = await prisma.leaveRequest.findMany({ select: { id: true, employeeId: true } });
  const orphanedLeaves = leaveRequests.filter(l => !employeeIds.includes(l.employeeId));
  if (orphanedLeaves.length > 0) {
    console.log(`Deleting ${orphanedLeaves.length} orphaned leave requests...`);
    await prisma.leaveRequest.deleteMany({ where: { id: { in: orphanedLeaves.map(l => l.id) } } });
  }

  // Check Expense
  const expenses = await prisma.expense.findMany({ select: { id: true, employeeId: true } });
  const orphanedExpenses = expenses.filter(e => !employeeIds.includes(e.employeeId));
  if (orphanedExpenses.length > 0) {
    console.log(`Deleting ${orphanedExpenses.length} orphaned expenses...`);
    await prisma.expense.deleteMany({ where: { id: { in: orphanedExpenses.map(e => e.id) } } });
  }

  console.log('Cleanup complete.');
}

main().catch(console.error).finally(() => prisma.$disconnect());
