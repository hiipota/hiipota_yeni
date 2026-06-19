# Altyapı Notları (Sunucu Öncesi)

Bu klasör, ileride production ortamına geçiş için yerel hazırlık dokümanlarını içerir. **Henüz sunucuya taşıma yapılmamıştır.**

## Yerel geliştirme

```powershell
npm run dev
```

İlk sayfa açılışı yavaş hissedilebilir — Next.js development modunda her route ilk tıklamada derlenir. Bu normaldir.

## PostgreSQL (ileride)

- `docker-compose.yml` — yerel Postgres 15 tanımı
- `postgresql_gecis_rehberi.md` — SQLite → PostgreSQL geçiş rehberi (kök dizin)

Sunucu kurulduğunda sıra:

1. `.env` içinde `DATABASE_URL` PostgreSQL connection string
2. `npx prisma migrate deploy`
3. `npm run build` && `npm start`

## Performans ipuçları

Ayrıntılar: [local-dev-performance.md](../local-dev-performance.md)
