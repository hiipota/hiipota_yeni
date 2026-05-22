import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function run() { 
  const res = await prisma.$queryRawUnsafe('SELECT s.id, s.soru_metni, s.likert_skala, k.konu_adi, s.aktif FROM cma_soru s JOIN cma_konu k ON s.konu_id = k.id WHERE k.anket_id = 1012'); 
  console.log(res); 
} 
run();
