
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const logoMapping: Record<string, string> = {
  "teknopark": "/assets/logos/teknopark.png",
  "global-lojistik": "/assets/logos/global-lojistik.png",
  "netcozum": "/assets/logos/netcozum.png",
  "vadi-insaat": "/assets/logos/vadi-insaat.png",
  "mavi-marmara": "/assets/logos/mavi-marmara.png",
  "anadolu-enerji": "/assets/logos/anadolu-enerji.png",
  "zirve-oto": "/assets/logos/zirve-oto.png",
  "pinar-tekstil": "/assets/logos/pinar-tekstil.png",
  "ege-turizm": "/assets/logos/ege-turizm.png",
  "gunes-medya": "/assets/logos/gunes-medya.png",
  "siber-guv": "/assets/logos/siber-guv.png",
  "hedef-ik": "/assets/logos/hedef-ik.png",
};

async function main() {
  for (const [slug, logoUrl] of Object.entries(logoMapping)) {
    await prisma.tenant.updateMany({
      where: { slug },
      data: { logoUrl }
    });
    console.log(`Updated logo for ${slug}: ${logoUrl}`);
  }
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
