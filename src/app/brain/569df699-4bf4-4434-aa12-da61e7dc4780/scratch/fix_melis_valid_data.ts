import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const melisEmail = "melis.yilmaz@teknopark.com";
  
  // Geçerli bir TCKN ve IBAN
  const validTCKN = "10000000146"; 
  const validIBAN = "TR560006200000012990034212"; // Örnek geçerli formatta IBAN

  await prisma.employee.update({
    where: { email: melisEmail },
    data: {
      nationalId: validTCKN,
      iban: validIBAN
    }
  });

  console.log("Melis Yılmaz'ın verileri geçerli (valid) TCKN ve IBAN ile güncellendi.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
