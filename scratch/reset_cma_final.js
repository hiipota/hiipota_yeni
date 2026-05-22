const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    console.log("Full Reconstruction of CMA Tables...");
    
    const tables = [
      'cma_ai_rapor',
      'cma_hatirlatma_log',
      'cma_yanit_durum',
      'cma_cevap',
      'cma_soru',
      'cma_konu',
      'cma_anket',
      'cma_sirket_ayar',
      'cma_kontrol_soru'
    ];

    for (const table of tables) {
      await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS ${table};`);
    }

    console.log("Creating tables...");

    await prisma.$executeRawUnsafe(`
      CREATE TABLE cma_sirket_ayar (
        sirket_id TEXT PRIMARY KEY,
        karsilastirma_izni BOOLEAN DEFAULT 0
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE cma_anket (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sirket_id TEXT NOT NULL,
        adi TEXT NOT NULL,
        donem TEXT NOT NULL,
        baslangic_tarihi TEXT NOT NULL,
        bitis_tarihi TEXT NOT NULL,
        durum TEXT DEFAULT 'taslak',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE cma_konu (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        anket_id INTEGER NOT NULL,
        sira INTEGER NOT NULL,
        konu_adi TEXT NOT NULL,
        sistem_konu BOOLEAN DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE cma_soru (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        konu_id INTEGER NOT NULL,
        soru_metni TEXT NOT NULL,
        likert_skala BOOLEAN DEFAULT 1,
        zorunlu BOOLEAN DEFAULT 1,
        check_soru_mu BOOLEAN DEFAULT 0,
        yedek_soru_mu BOOLEAN DEFAULT 0,
        aktif BOOLEAN DEFAULT 1
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE cma_cevap (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        uuid_hash TEXT NOT NULL,
        anket_id INTEGER NOT NULL,
        soru_id INTEGER NOT NULL,
        cevap INTEGER,
        free_text TEXT,
        is_draft BOOLEAN DEFAULT 0,
        timestamp TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE cma_ai_rapor (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        anket_id INTEGER NOT NULL,
        prompt_gonderilen TEXT,
        ai_cevap_ham TEXT,
        ai_rapor_json TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log("All CMA Tables recreated.");

    const tenant = await prisma.tenant.findFirst({ where: { name: { contains: "Tekno" } } });
    const realTenantId = tenant ? tenant.id : "cmoj1b8nu0001raypcz9ziggx";

    console.log(`Seeding for tenant: ${realTenantId}`);

    await prisma.$executeRawUnsafe(`
      INSERT INTO cma_anket (sirket_id, adi, donem, baslangic_tarihi, bitis_tarihi, durum)
      VALUES ('${realTenantId}', '2024 Genel Memnuniyet Anketi', '2024 - 1', '2024-01-01', '2024-12-31', 'yayinda');
    `);

    console.log("Seed finished.");

  } catch (error) {
    console.error("Critical Failure:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
