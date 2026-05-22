# ⚙️ Link Tıklama Sorunu - Kesin ve Kalıcı Çözüm Standartları

## Sorunun Kök Nedeni (Root Cause)
Uygulamada tüm sayfalardaki `<Link>` (veya yönlendirme butonlarına) tıklandığında yaşanan **"ilk tıklamada gitmeme, ikinci tıklamada gitme"** sorunu, asenkron ve global `click`/`mousedown` dinleyicilerinin Next.js 15 Router (ve React 19 Transitions) akışına doğrudan müdahale etmesinden kaynaklanıyordu.

1. `LoadingContext.tsx` dosyasında, tıklamaları yakalayıp 300ms sonra DOM'da `#global-premium-loader` elementinin sınıflarını (`classList.add/remove`) değiştiren bir global listener bulunuyordu.
2. Next.js 15, sayfa yönlendirmelerini **React Transition** kapsamında yönetir. Sayfa yönlendirmesi başlar başlamaz DOM'da Next.js kontrolü dışında yapılan bu doğrudan manipülasyonlar (reconciliation aşamaları), tarayıcının ve React'in olay hedefi (event target) bağını koparmasına ve tıklama olayının yutulmasına sebep oluyordu.
3. İkinci tıklamada loader zaten görünür/sabit olduğundan DOM manipülasyonu olmuyor ve yönlendirme tamamlanıyordu.

## Kalıcı Çözüm
- `LoadingContext.tsx` dosyasındaki tüm global event listener'lar ve DOM'u manipüle eden `#global-premium-loader` div'i tamamen kaldırılmıştır.
- Context yapısı (`startLoading` ve `stopLoading` no-op fonksiyonlarıyla) geriye dönük uyumluluk adına korunmuştur, böylece sistemin genel kararlılığı bozulmaz.
- Sayfa yüklenmeleri ve yönlendirme göstergeleri için Next.js'in yerleşik ve doğal mekanizmaları tercih edilmiştir:
  1. **Progress Bar**: `nextjs-toploader` ile sayfanın en üstünde mavi yükleme barı yönlendirmeler sırasında tamamen stabil ve çakışmasız çalışmaktadır.
  2. **Skeleton & Yükleniyor Ekranları**: Next.js App Router standartlarına uygun olarak `loading.tsx` dosyaları (`src/app/panel/loading.tsx` gibi) kullanılmıştır. Sayfa geçişlerinde asenkron veriler yüklenirken React tarafından güvenli geçiş şablonları otomatik render edilir.

---

## ⚠️ Gelecekte Yeni Modüller/Özellikler Eklerken Uymamız Gereken Altın Kurallar

Gelecekte yeni bir sayfa, link veya özellik eklediğimizde bu sorunu tekrar yaşamamak için aşağıdaki standartlara kesinlikle uyulmalıdır:

### 1. Global Event Listener'larda Doğrudan DOM Manipülasyonu Yapmayın
Bir tıklama veya hareket dinleyicisi (`window.addEventListener("click", ...)` gibi) içinde doğrudan HTML elementlerinin sınıflarını değiştirmek, Next.js'in VDOM yapısını bozabilir. Yükleme göstergeleri için her zaman Next.js'in yerleşik `loading.tsx` mekanizmalarıinı kullanın.

### 2. Next.js `<Link>` Bileşenini Tercih Edin
Programatik yönlendirmeler (`router.push`) yerine her zaman `next/link` modülünden gelen `<Link>` bileşenini kullanın. Next.js bu bileşenler üzerinde prefetch ve optimize yönlendirmeyi otomatik yönetir.

### 3. Tıklama Olaylarında `preventDefault()` Kullanımına Dikkat Edin
Bir buton veya kartın içinde link varsa, olayların çakışmaması ve Next.js navigasyonunun engellenmemesi için `e.stopPropagation()` kullanın fakat `e.preventDefault()` çağırırken dikkatli olun.

```tsx
// DOĞRU KULLANIM:
<div onClick={() => toggleCard()}>
  <Link href="/panel/details" onClick={(e) => e.stopPropagation()}>
    Detaylara Git
  </Link>
</div>
```

### 4. Sayfa Yükleniyor Animasyonları İçin `loading.tsx` Oluşturun
Yeni bir sayfa/modül klasörü (örn: `src/app/panel/my-module`) oluşturduğunuzda, bu modülün asenkron verileri çekilirken gösterilmesi gereken yükleme görselini/iskeletini o klasörün altında `loading.tsx` adında bir dosya oluşturarak tanımlayın. React bunu Native Transition ile mükemmel ve çakışmasız şekilde sunacaktır.

Bu standartlar uygulandığı sürece sistem genelinde herhangi bir tıklama yutulması veya yavaşlama yaşanmayacaktır.
