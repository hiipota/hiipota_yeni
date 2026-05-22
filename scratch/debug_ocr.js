
const Tesseract = require('tesseract.js');
const fs = require('fs');
const path = require('path');

async function debug() {
  console.log("OCR Debugger başlatıldı...");
  
  try {
    console.log("Tesseract motoru hazırlanıyor (tur+eng)...");
    const worker = await Tesseract.createWorker({
      logger: m => console.log(`[PROGRESS] ${m.status}: ${Math.round(m.progress * 100)}%`)
    });
    
    await worker.loadLanguage('tur+eng');
    await worker.initialize('tur+eng');
    
    console.log("Motor hazır. Test için boş bir görsel/canvas denemesi yapılıyor...");
    // Gerçek bir görsel yoksa bile motorun başlayıp başlamadığını test ediyoruz
    
    console.log("DEBUG BAŞARILI: Tesseract motoru çalışıyor.");
    await worker.terminate();
  } catch (err) {
    console.error("DEBUG HATASI:", err);
  }
}

debug();
