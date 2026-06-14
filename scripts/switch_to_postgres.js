
require('dotenv').config();
const fs = require('fs');
const path = require('path');

const envPath = path.join(process.cwd(), '.env');
const prismaPath = path.join(process.cwd(), 'prisma', 'schema.prisma');

// Env guncelleme
let envContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
if (!envContent.includes('DATABASE_URL=')) {
    envContent += '\nDATABASE_URL="postgresql://kullanici:sifre@localhost:5432/hiipota?schema=public"\n';
    fs.writeFileSync(envPath, envContent);
    console.log('.env dosyasi guncellendi.');
}

// Prisma provider guncelleme
if (fs.existsSync(prismaPath)) {
    let schema = fs.readFileSync(prismaPath, 'utf8');
    schema = schema.replace(/provider\s*=\s*"sqlite"/, 'provider = "postgresql"');
    fs.writeFileSync(prismaPath, schema);
    console.log('prisma/schema.prisma guncellendi (provider: postgresql).');
}

console.log('PostgreSQL gecisi icin dosyalar hazir. Lutfen "npx prisma db push" calistirin.');
