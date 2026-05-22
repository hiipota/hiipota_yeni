import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function run() { 
  const res = await prisma.$queryRawUnsafe('SELECT s.id, s.soru_metni, s.likert_skala, k.konu_adi FROM cma_soru s JOIN cma_konu k ON s.konu_id = k.id WHERE k.anket_id = 1 AND s.aktif = 1 ORDER BY k.sira, s.id'); 
  console.log('anket_id=1:', res); 
  
  const all1 = await prisma.$queryRawUnsafe('SELECT * FROM cma_soru s JOIN cma_konu k ON s.konu_id = k.id WHERE k.anket_id = 1'); 
  console.log('anket_id=1 all:', all1); 
} 
run();
