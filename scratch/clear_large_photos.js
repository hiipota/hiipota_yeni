const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Find all users with very long photoUrl strings
  const users = await prisma.user.findMany({
    select: { id: true, email: true, photoUrl: true }
  });

  console.log('Checking user photoUrls...');
  for (const u of users) {
    if (u.photoUrl && u.photoUrl.length > 1000) {
      console.log(`User ${u.email || u.id} has a large photoUrl (length: ${u.photoUrl.length}). Cleaning...`);
      await prisma.user.update({
        where: { id: u.id },
        data: {
          photoUrl: u.email && u.email.includes('superadmin') 
            ? 'https://i.pravatar.cc/150?u=superadmin' 
            : null
        }
      });
      console.log(`User ${u.email || u.id} photoUrl has been successfully cleaned.`);
    }
  }
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
