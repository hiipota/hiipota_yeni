# Link Tıklama ve Geçikme Sorunu Çözüm Rehberi

Bu dosya, uygulamadaki yönlendirme (link tıklama) problemlerinin kök nedenini ve gelecekte yeni modüller eklenirken bu sorunun tekrarlanmaması için uyulması gereken yazılım standartlarını içerir.

## 1. Tespit Edilen Hata ve Kök Neden
Uygulama genelinde menülerdeki veya kartlardaki linklere tıklandığında yaşanan **"ilk tıklamada yönlenmeme, ikinci tıklamada yönlenme"** sorunu, yapay ve doğrudan DOM manipülasyonu yapan global event listener'lardan kaynaklanmaktaydı.

- `src/context/LoadingContext.tsx` dosyasında bir global `click` listener'ı bulunuyordu. Bu listener, bir linke tıklandığında 300ms sonra `#global-premium-loader` elementinin CSS sınıflarını doğrudan JavaScript ile (`classList`) değiştiriyordu.
- Next.js 15 ve React 19, sayfa geçişlerini **React Transitions** ile yönetir. Geçiş asenkron olarak sürerken, Next.js'in kontrolü dışında yapılan bu anlık DOM manipülasyonları, tarayıcıda event target'ın kaybolmasına ve tıklama olayının Next.js Router tarafından yutulmasına sebep oluyordu.
- İkinci tıklamada loader zaten görünür olduğu için DOM manipülasyonu tetiklenmiyor ve geçiş yapılıyordu.

## 2. Kalıcı Çözüm Uygulaması
1. **Yapay Listener'ların Kaldırılması**: `LoadingContext.tsx` dosyasındaki tüm global event listener'lar ve doğrudan DOM manipülasyonu yapan kodlar kaldırılmıştır.
2. **Geriye Dönük Uyumluluk**: `useLoading` kancasını ve context yapısını kullanan diğer eski/yeni modüllerin hata vermemesi için boş fonksiyon (no-op) desteği sürdürülmüştür.
3. **Doğal Yükleme Göstergeleri**: Sayfa yönlendirme göstergeleri için Next.js'in tamamen doğal ve kararlı çalışan iki yapısı devrededir:
   - **nextjs-toploader**: Sayfa üstündeki mavi yükleme barı, çakışma yaratmadan native olarak yönlendirmeleri gösterir.
   - **loading.tsx**: Next.js App Router standartlarındaki iskelet (skeleton) loading yapıları (`src/app/panel/loading.tsx` gibi) asenkron sayfalar yüklenirken otomatik render edilir.

## 3. Gelecekte Yeni Modül/Link Eklerken Dikkat Edilecekler
Yazılıma ek modül veya özellikler getirildiğinde eski veya yeni linklerin bozulmaması için şu 4 kurala kesinlikle uyunuz:

* **Kural 1:** Global event listener'larda (`click`, `mousedown` vb.) asla doğrudan elementlerin stil veya sınıflarını (`classList`) değiştiren DOM güncellemeleri yapmayınız.
* **Kural 2:** Sayfa yönlendirmeleri için her zaman `next/link` modülünden gelen `<Link>` bileşenini kullanınız.
* **Kural 3:** Yeni bir sayfa/modül oluşturduğunuzda, sayfa yüklenirken gösterilecek skeleton yapısını o modülün klasörüne bir `loading.tsx` dosyası ekleyerek tanımlayınız.
* **Kural 4:** Buton veya kart içi linklerde event'lerin birbirini kesmemesi için `e.stopPropagation()` kullanmayı unutmayınız.
