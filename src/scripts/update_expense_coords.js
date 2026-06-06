const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const locs = [
  { lat: 41.1127, lng: 29.0224 }, // Maslak
  { lat: 41.0422, lng: 29.0073 }, // Besiktas
  { lat: 40.9910, lng: 29.0270 }, // Kadikoy
  { lat: 41.0606, lng: 28.9877 }, // Sisli
  { lat: 41.0267, lng: 29.0150 }, // Uskudar
  { lat: 40.9780, lng: 28.8710 }, // Bakirkoy
  { lat: 40.9847, lng: 29.1067 }, // Atasehir
  { lat: 41.1667, lng: 29.0500 }, // Sariyer
  { lat: 40.9000, lng: 29.2833 }  // Pendik / Sabiha Gokcen
];

async function main() {
  const expenses = await prisma.expense.findMany({
    where: {
      OR: [
        { latitude: null },
        { longitude: null }
      ]
    }
  });
  
  console.log(`Found ${expenses.length} expenses with missing coordinates. Updating...`);
  
  for (let i = 0; i < expenses.length; i++) {
    const expense = expenses[i];
    const loc = locs[i % locs.length];
    await prisma.expense.update({
      where: { id: expense.id },
      data: {
        latitude: loc.lat,
        longitude: loc.lng
      }
    });
  }
  
  console.log("Update completed successfully!");
}

main().catch(console.error).finally(() => prisma.$disconnect());
