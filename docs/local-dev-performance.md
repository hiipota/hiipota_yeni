# Yerel Geliştirme Performansı

Sunucu/deploy öncesi panelde link tıklayınca yavaşlık hissi genelde **geliştirme modundan** kaynaklanır.

## Neden yavaş hissedilir?

1. **Next.js dev modu** — Her yeni route ilk ziyarette derlenir (10–30 sn olabilir).
2. **Yükleyici animasyonu** — Ayarlar → Yükleyici süresi algıyı uzatır; test için "Hızlı" preset kullanın.
3. **Büyük modül sayfaları** — Sınav, personel, izin sayfaları çok bileşen içerir.

## Projede yapılan optimizasyonlar

- `next.config.ts` → `optimizePackageImports` (lucide, recharts, date-fns, heroicons)
- Route grupları lazy yüklenir (Next App Router varsayılan)

## Önerilen yerel ayarlar

| Ayar | Öneri |
|------|--------|
| Yükleyici preset | **Hızlı** veya **Minimal** |
| İlk test | Aynı sayfayı ikinci kez açın — derleme sonrası hızlanır |
| Production test | `npm run build && npm start` — gerçek hızı gösterir |

## Production (sunucu kurulunca)

- Node 20 LTS
- `NODE_ENV=production`
- Postgres + connection pooling
- Reverse proxy (nginx) + gzip/brotli

Bu adımlar sunucu hazır olduğunda uygulanacak; şimdilik sadece altyapı dosyaları mevcuttur.
