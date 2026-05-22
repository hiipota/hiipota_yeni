const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    console.log("Cleaning up CMA tables...");
    
    // Drop in correct order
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
      try {
        await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS ${table};`);
        console.log(`Dropped ${table}`);
      } catch (e) {
        console.error(`Error dropping ${table}:`, e.message);
      }
    }

    console.log("Creating tables with clean schema...");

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
        baslangic_tarihi DATETIME NOT NULL,
        bitis_tarihi DATETIME NOT NULL,
        durum TEXT DEFAULT 'taslak',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE cma_konu (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        anket_id INTEGER NOT NULL,
        sira INTEGER NOT NULL,
        konu_adi TEXT NOT NULL,
        sistem_konu BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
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
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE cma_ai_rapor (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        anket_id INTEGER NOT NULL,
        prompt_gonderilen TEXT,
        ai_cevap_ham TEXT,
        ai_rapor_json TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log("CMA Tables recreated successfully.");

    // Seed sample for Teknopark
    const tenantId = "cm0p5gph8000411v8u4x5u889"; // Teknopark ID from previous logs if possible or just use a placeholder
    // I'll try to find the real tenantId first
    const tenant = await prisma.tenant.findFirst({ where: { name: { contains: "Tekno" } } });
    const realTenantId = tenant ? tenant.id : tenantId;

    console.log(`Seeding sample data for tenant: ${realTenantId}`);

    await prisma.$executeRawUnsafe(`
      INSERT INTO cma_anket (sirket_id, adi, donem, baslangic_tarihi, bitis_tarihi, durum)
      VALUES ('${realTenantId}', '2024 Yılı Memnuniyet Analizi', '2024 - 1. Dönem', '2024-01-01', '2024-12-31', 'yayinda');
    `);

    console.log("Seeding completed.");

  } catch (error) {
    console.error("Critical Failure:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
