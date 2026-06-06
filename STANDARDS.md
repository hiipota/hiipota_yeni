# Hiipota Yazılım Geliştirme Standartları

Bu döküman, projenin performansı ve kullanıcı deneyimi (UX) için kritik olan teknik standartları içerir.

## 🚀 Navigasyon ve Çift Tıklama Standartları

### 1. Global Click Dinleyicileri
Global `window` veya `document` düzeyinde `click` event listener eklenirken mutlaka `e.defaultPrevented` kontrolü yapılmalıdır. Bu, Next.js Router gibi diğer mekanizmaların işlemi iptal edip etmediğini anlamamızı sağlar.
```javascript
window.addEventListener("click", (e) => {
  if (e.defaultPrevented) return;
  // ... mantık ...
});
```

### 2. Yükleme Ekranları (Loaders)
Navigasyonu tetikleyen tıklamalarda, yükleme ekranı veya DOM manipülasyonu yapan işlemler en az **100-150ms gecikme (setTimeout)** ile başlatılmalıdır.
- **Neden:** Bu gecikme, tarayıcının linke gitme (navigation) işlemini kesinleştirmesi için gereken süreyi tanır. Çok hızlı (örn. 10ms) devreye giren overlay'ler navigasyonu iptal edebilir.

### 3. Body Stil Değişiklikleri
Tıklama anında `document.body.style.userSelect = "none"` veya `pointer-events: none` gibi tarayıcı etkileşimini kökten değiştiren stiller **kesinlikle uygulanmamalıdır.**
- **Neden:** Bu tür değişiklikler, devam eden tıklama sekansının (mousedown -> mouseup -> click) tarayıcı tarafından geçersiz sayılmasına yol açar.

### 4. Aktivite Takibi (Activity Tracking)
Hareketsizlik takibi veya süre sıfırlama gibi işlemler için `click` event'i yerine `mousedown` veya `touchstart` kullanılmalıdır.
- **Neden:** `mousedown` navigasyondan önce tetiklenir ve link tıklama işlemiyle çakışma riski taşımaz.

---

*Bu standartlara uyulması, projedeki "çift tıklama" sorunlarının kalıcı olarak önlenmesini sağlar.*


## 🤖 Yapay Zeka (AI) Geliştirici Kuralları ve Güvenlik Standartları
Bu projede çalışan yapay zeka geliştirici asistanların uyması gereken sistem kararlılığı, görsel ve işlevsel koruma kuralları ile hata bildirim yönergeleri [AGENT_RULES.md](file:///c:/Users/SAO/.gemini/antigravity/playground/hidden-event/AGENT_RULES.md) dosyasında tanımlanmıştır. Herhangi bir kod değişikliği veya yeni modül ekleme talebi öncesinde bu kurallar mutlaka incelenmeli ve doğrulanmalıdır.