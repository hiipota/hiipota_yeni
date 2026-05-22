import { chromium } from 'playwright';

/**
 * Multi-User Test Script
 * 3 ayrı kullanıcı oturumunu yan yana açar.
 */

async function launchTestWindows() {
  const url = 'http://localhost:3000';
  const windowCount = 3;
  
  const screenWidth = 1920;
  const screenHeight = 1040; // Görev çubuğu payı
  const windowWidth = Math.floor(screenWidth / windowCount);

  console.log('3 izole pencere açılıyor...');

  for (let i = 0; i < windowCount; i++) {
    const x = i * windowWidth;
    const y = 0;

    const browser = await chromium.launch({
      headless: false,
      args: [
        `--window-position=${x},${y}`,
        `--window-size=${windowWidth},${screenHeight}`,
        '--no-first-run',
        '--no-default-browser-check'
      ]
    });

    const context = await browser.newContext({
      viewport: null // Pencere boyutunu tarayıcı argümanlarından alsın
    });

    const page = await context.newPage();
    await page.goto(url);
    console.log(`Pencere ${i + 1} (${x}, ${y}) konumunda açıldı.`);
  }

  console.log('\nTest ortamı hazır. Scripti kapatmak için Terminalden Ctrl+C yapın.');
}

launchTestWindows().catch(err => {
  console.error('Hata oluştu:', err);
});
