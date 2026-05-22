import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("--- Global Search for User Melis ---");
  const users = await prisma.user.findMany({
    where: { 
      OR: [
        { firstName: { contains: "Melis" } },
        { lastName: { contains: "Melis" } },
        { username: { contains: "Melis" } },
        { email: { contains: "Melis" } }
      ]
    },
    include: { tenant: true }
  });
  
  if (users.length > 0) {
    console.log(`Found ${users.length} Users named Melis:`);
    users.forEach(u => {
      console.log(`- ${u.firstName} ${u.lastName} (Role: ${u.role}, Company: ${u.tenant?.name}, Email: ${u.email})`);
    });
  } else {
    console.log("No user named Melis found in any company.");
  }
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
