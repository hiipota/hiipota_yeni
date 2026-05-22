const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  await prisma.consentDocument.createMany({
    data: [
      {
        title: "KVKK Aydınlatma Metni",
        content: "6698 sayılı Kişisel Verilerin Korunması Kanunu uyarınca kişisel verilerinizin işlenmesine ilişkin aydınlatma metnidir...",
        version: "1.0",
        isRequired: true
      },
      {
        title: "Personel Gizlilik Sözleşmesi",
        content: "Şirket verilerinin ve projelerinin gizliliğine ilişkin taahhütname...",
        version: "2.1",
        isRequired: true
      }
    ]
  });
  console.log("Compliance seed data created!");
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
