# Yapay Zeka Geliştirici Kuralları ve Talimatları (Agent Rules & Instructions)

Bu dosya, kullanıcı tarafından yapay zeka geliştirici asistana (agent) verilen kritik talimatları ve sistem kararlılığını koruma kurallarını içerir. Herhangi bir geliştirme veya değişiklik yapılmadan önce bu kurallar mutlaka kontrol edilmeli ve harfiyen uygulanmalıdır.

## 1. Temel Sistem ve Değişiklik Kuralları
- **Kapsam Dışı Değişiklik Yapılmaması:** Kullanıcının talep ettiği spesifik konu dışında sistemde başka hiçbir şey değiştirilmemelidir.
- **Görsel Tasarımın Korunması:** Renkler, yazı tipleri, tema ayarları ve diğer görsel bileşenler kesinlikle değiştirilmemelidir.
- **İşleyişin ve Fonksiyonelliğin Korunması:** Mevcut çalışan sistemin işleyişine müdahale edilmemeli, çalışan özellikler veya modüller kesinlikle bozulmamalı veya çalışmaz hale getirilmemelidir.
- **Kazara Silmelerin Önlenmesi:** Kod blokları, dosyalar, veritabanı şemaları veya konfigürasyonlar yanlışlıkla silinmemelidir.
- **Karakter ve Kodlama Uyumluluğu:** Türkçe karakterlerin (ş, ç, ğ, ı, ö, ü, Ş, Ç, Ğ, İ, Ö, Ü) bozulmaması, okunmaz hale gelmemesi (mojibake oluşmaması) için dosyalar her zaman **UTF-8** kodlaması ile okunup kaydedilmelidir.
- **Hata Bildirimi:** Sistemde, modüllerde veya yapılan değişiklik sırasında herhangi bir hata oluşursa, bu hata kullanıcıya hemen ve detaylıca bildirilmelidir.

## 2. Geliştirici Asistan İçin Ek Öneriler ve Kontrol Listesi
Sistem kararlılığını en üst düzeyde tutmak için aşağıdaki adımlar her görevde uygulanacaktır:
- **Git Diff Kontrolü:** Değişiklikler tamamlandıktan sonra ve teslim edilmeden önce mutlaka git diff kontrolü yapılarak sadece ilgili satırların değiştiği ve kazara bir şey silinmediği doğrulanmalıdır.
- **Kod Derleme/Çalışma Kontrolü:** Değişiklik yapıldıktan sonra yerel geliştirme sunucusunda (Next.js derlemesi vb.) hata olup olmadığı test edilmelidir.
- **Dosya Kodlaması Güvencesi:** Editör veya terminal komutları üzerinden dosya güncellenirken, dosyanın UTF-8 kodlama formatının korunduğundan emin olunmalıdır.