# Hiipota PostgreSQL Geçiş Rehberi

Mevcut sistemin performansını ve çoklu şirket yapısını ölçeklendirmek için SQLite'tan PostgreSQL'e geçiş altyapısı hazırlanmıştır.

## Geçiş Adımları

1. **.env Dosyasını Düzenleyin**
   Aşağıdaki satırı `.env` dosyanıza ekleyin veya güncelleyin:
   ```env
   DATABASE_URL="postgresql://kullanici:sifre@localhost:5432/hiipota?schema=public"
   ```

2. **Prisma Şemasını Güncelleyin**
   `prisma/schema.prisma` dosyasını açın ve `provider` değerini `postgresql` yapın:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```

3. **Veritabanını Oluşturun**
   Terminalde aşağıdaki komutları çalıştırın:
   ```bash
   npx prisma generate
   npx prisma db push
   ```

4. **Veri Aktarımı (Opsiyonel)**
   Eski SQLite verilerinizi korumak istiyorsanız, "pgloader" veya "DBeaver" gibi araçlarla `dev.db` içindeki verileri yeni PostgreSQL sunucunuza kopyalayabilirsiniz.
