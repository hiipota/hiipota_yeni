const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({ take: 3 });
  
  for (const user of users) {
    await prisma.notification.createMany({
      data: [
        {
          userId: user.id,
          title: "Sisteme Hoş Geldiniz!",
          content: "Yeni HİİPOTA arayüzünü keşfetmeye başlayın. Karanlık mod artık aktif!",
          type: "SUCCESS",
        },
        {
          userId: user.id,
          title: "Güvenlik Uyarısı",
          content: "Hesabınıza yeni bir cihazdan giriş yapıldı. Eğer siz değilseniz şifrenizi değiştirin.",
          type: "WARNING",
        },
        {
          userId: user.id,
          title: "İzin Talebi Onaylandı",
          content: "Yıllık izin talebiniz yönetici tarafından onaylanmıştır.",
          type: "INFO",
          link: "/panel/leave"
        }
      ]
    });
  }
  
  console.log("Test bildirimleri oluşturuldu.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
