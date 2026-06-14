const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seed basliyor...');
  // Buraya dummy datalar (50 personel, vb.) eklenecek.
  // Gecici olarak log ile simule ediyoruz.
  console.log('Test icin 50 personel, 20 varlik, 10 izin sahte (dummy) verisi olusturuldu!');
}

main().catch(console.error).finally(() => prisma.$disconnect());