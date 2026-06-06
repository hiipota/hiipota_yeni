const { chromium } = require('playwright');

async function main() {
  console.log("Playwright browser başlatılıyor...");
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.log(`[BROWSER ERROR] ${msg.text()}`);
    } else {
      console.log(`[BROWSER LOG] ${msg.text()}`);
    }
  });

  page.on('pageerror', err => {
    console.log(`[BROWSER UNCAUGHT ERROR] ${err.toString()}`);
  });

  try {
    console.log("Root sayfasına gidiliyor...");
    await page.goto('http://localhost:3001/');
    await page.waitForTimeout(2000);
    
    console.log("Form dolduruluyor...");
    await page.fill('input[type="email"]', 'superadmin@hiipota.com');
    await page.fill('input[type="password"]', 'Demo123!');
    
    console.log("Giriş yapılıyor...");
    await page.click('button[type="submit"]');
    
    await page.waitForURL('**/panel**', { timeout: 15000 });
    console.log("Giriş başarılı, panele yönlendirildi.");

    console.log("Eğitim İhtiyaç Analizi sayfasına gidiliyor...");
    await page.goto('http://localhost:3001/panel/training-needs');
    await page.waitForTimeout(5000);

    console.log("Mail Ayarları butonuna tıklanıyor...");
    await page.click('text=Mail Ayarları');
    await page.waitForTimeout(5000);
    console.log("Modalın açılması beklendi.");
  } catch (err) {
    console.error("Test sırasında bir hata oluştu:", err);
  } finally {
    await browser.close();
    console.log("Browser kapatıldı.");
  }
}

main();

