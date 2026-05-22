/**
 * Kartvizit OCR Metin Analiz Motoru (Rule Engine)
 * Yapay zeka kullanmadan, Regex ve Sözlük tabanlı analiz yapar.
 */

export interface OCRFieldResult {
  value: string;
  confidence: number; // 0-100
  key: string;
  label: string;
}

export interface OCRResult {
  fields: Record<string, OCRFieldResult>;
  rawText: string[];
  layoutInfo?: any[];
}

const DICTIONARY: Record<string, string> = {
  "gsm": "phone",
  "mobile": "phone",
  "cep": "phone",
  "telefon": "phone",
  "tel": "phone",
  "t ": "phone", // "T +90..."
  "m ": "phone", // "M +90..."
  "p ": "phone", // "P +90..."
  "mail": "email",
  "eposta": "email",
  "e-posta": "email",
  "email": "email",
  "e ": "email", // "E test@test.com"
  "web": "website",
  "www": "website",
  "w ": "website",
  "adres": "address",
  "address": "address",
  "adr": "address",
  "fax": "fax",
  "faks": "fax",
  "f ": "fax",
  "v.n": "taxNo",
  "vn": "taxNo",
  "vergi": "taxNo",
  "linkedin": "linkedin",
  "unvan": "title",
  "title": "title",
  "firma": "company",
  "company": "company"
};

const REGEX_PATTERNS = {
  email: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i,
  phone: /(?:\+90|0)?\s?\(?\d{3}\)?[\s\.-]?\d{3}[\s\.-]?\d{2}[\s\.-]?\d{2}/g,
  website: /(?:https?:\/\/)?(?:www\.)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(?:\/[a-zA-Z0-9-_.~!$&'()*+,;=:@%]*)*/i,
  linkedin: /linkedin\.com\/in\/[a-zA-Z0-9-]+/i,
  taxNo: /\b\d{10}\b/ // Genelde 10 haneli
};

const COMPANY_KEYWORDS = [
  "optik", "market", "holding", "a.ş.", "ltd", "şti", "grup", 
  "eczanesi", "restoran", "kafe", "teknoloji", "sanayi", "ticaret",
  "limited", "anonim", "şirketi", "merkezi", "bankası", "lojistik",
  "insaat", "inşaat", "mimarlık", "mühendislik"
];

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) return "90" + digits.slice(1);
  if (digits.startsWith("90")) return digits;
  if (digits.length === 10) return "90" + digits;
  return digits;
}

export function parseOCRText(lines: string[], layoutInfo?: any[]): OCRResult {
  const results: Record<string, OCRFieldResult> = {};
  const rawText = lines.map(l => l.trim()).filter(Boolean);

  // 1. Regex ile kesin alanları yakala
  const fullText = rawText.join(" ");
  
  // Email
  const emailMatch = fullText.match(REGEX_PATTERNS.email);
  if (emailMatch) {
    results.email = { value: emailMatch[0], confidence: 99, key: "email", label: "E-Posta" };
  }

  // Website
  const webMatch = fullText.match(REGEX_PATTERNS.website);
  if (webMatch && !webMatch[0].includes("@")) {
    results.website = { value: webMatch[0], confidence: 95, key: "website", label: "Website" };
  }

  // LinkedIn
  const liMatch = fullText.match(REGEX_PATTERNS.linkedin);
  if (liMatch) {
    results.linkedin = { value: liMatch[0], confidence: 99, key: "linkedin", label: "LinkedIn" };
  }

  // Vergi No
  const taxMatch = fullText.match(REGEX_PATTERNS.taxNo);
  if (taxMatch) {
    results.taxNo = { value: taxMatch[0], confidence: 85, key: "taxNo", label: "Vergi No" };
  }

  // Telefonlar
  const phoneMatches = Array.from(fullText.matchAll(REGEX_PATTERNS.phone));
  if (phoneMatches.length > 0) {
    results.phone = { value: phoneMatches[0][0], confidence: 90, key: "phone", label: "Cep Telefonu" };
    if (phoneMatches.length > 1) {
      results.phone2 = { value: phoneMatches[1][0], confidence: 85, key: "phone2", label: "Sabit Telefon" };
    }
  }

  // 2. Satır Analizi ve Adres Tespiti
  const addressLines: string[] = [];

  rawText.forEach((line, index) => {
    const lowerLine = line.toLowerCase();
    
    // Adres tespiti (Etiket olmasa da anahtar kelimelerden yakala)
    const isAddressKeyword = lowerLine.includes("mah.") || lowerLine.includes("sok.") || 
                             lowerLine.includes("cad.") || lowerLine.includes("no:") || 
                             lowerLine.includes("bulvar") || lowerLine.includes("sitesi") ||
                             lowerLine.includes("kat:") || lowerLine.includes("daire:") ||
                             lowerLine.includes("mahallesi") || lowerLine.includes("cadde") || lowerLine.includes("sokak") ||
                             (/\bistanbul\b/i.test(lowerLine)) || (/\bankara\b/i.test(lowerLine)) || (/\bizmir\b/i.test(lowerLine));
    
    // Email veya Telefon satırıysa adres olarak alma
    const isEmailOrPhone = REGEX_PATTERNS.email.test(line) || REGEX_PATTERNS.phone.test(line);

    if (isAddressKeyword && !isEmailOrPhone && !results.address) {
      addressLines.push(line);
    }

    // Etiket bazlı eşleştirme (Örn: "GSM: 0532...")
    for (const [alias, key] of Object.entries(DICTIONARY)) {
      if (lowerLine.startsWith(alias) || (alias.length > 2 && lowerLine.includes(alias))) {
        let value = line.split(/[:\- ]/).slice(1).join(" ").trim();
        if (!value && rawText[index + 1] && rawText[index + 1].length < 50) {
           value = rawText[index + 1];
        }
        
        if (value && !results[key]) {
          const labels: any = {
            phone: "Cep Telefonu",
            email: "E-Posta",
            website: "Website",
            address: "Adres",
            fax: "Fax",
            taxNo: "Vergi No",
            linkedin: "LinkedIn",
            title: "Ünvan",
            company: "Firma",
            department: "Departman"
          };
          results[key] = { value, confidence: 80, key, label: labels[key] || key };
        }
      }
    }
  });

  if (addressLines.length > 0) {
    results.address = { value: addressLines.join(", "), confidence: 85, key: "address", label: "Adres" };
  }

  // 3. Layout Analizi (İsim, Ünvan ve Departman Tahmini)
  const nameCandidate = rawText.find(line => {
    const lower = line.toLowerCase();
    const isEmail = REGEX_PATTERNS.email.test(line);
    const isPhone = REGEX_PATTERNS.phone.test(line);
    const isWeb = REGEX_PATTERNS.website.test(line);
    const isAddress = lower.includes("mah.") || lower.includes("sok.") || lower.includes("cad.") || lower.includes("no:") || 
                      lower.includes("istanbul") || lower.includes("cadde") || lower.includes("sokak") || lower.includes("mahallesi") ||
                      lower.includes("daire") || lower.includes("kat:");
    const isCompany = COMPANY_KEYWORDS.some(kw => lower.includes(kw));
    
    const wordCount = line.split(" ").length;
    // İsim genelde 2-3 kelimedir, sayı içermez ve firma/adres anahtar kelimesi içermez
    return !isEmail && !isPhone && !isWeb && !isAddress && !isCompany && wordCount >= 2 && wordCount <= 4 && !/\d/.test(line);
  });

  if (nameCandidate) {
    results.fullName = { value: nameCandidate, confidence: 75, key: "fullName", label: "Ad Soyad" };
    
    const nameIndex = rawText.indexOf(nameCandidate);
    if (nameIndex !== -1) {
      // İsmin hemen altındaki satır genelde ünvandır
      if (rawText[nameIndex + 1] && !results.title) {
        const titleCandidate = rawText[nameIndex + 1];
        if (titleCandidate.length < 50 && titleCandidate.split(" ").length <= 5) {
          results.title = { value: titleCandidate, confidence: 65, key: "title", label: "Ünvan" };
        }
      }
    }
  } else {
    // İsim bulunamadıysa (Örn: Sadece firma kartı), en azından alanı boş bırak ama güveni düşük tut
    results.fullName = { value: "", confidence: 0, key: "fullName", label: "Ad Soyad" };
  }

  // Şirket ismi tespiti
  if (!results.company) {
    // Firma anahtar kelimesi içeren satır varsa onu al
    const companyMatch = rawText.find(l => COMPANY_KEYWORDS.some(kw => l.toLowerCase().includes(kw)));
    if (companyMatch) {
      results.company = { value: companyMatch, confidence: 85, key: "company", label: "Firma" };
    } else {
      const companyCandidate = rawText.find(l => l.length > 5 && l.toUpperCase() === l && !l.includes("@") && !/\d/.test(l));
      if (companyCandidate) {
        results.company = { value: companyCandidate, confidence: 70, key: "company", label: "Firma" };
      } else {
        results.company = { value: rawText[0], confidence: 40, key: "company", label: "Firma" };
      }
    }
  }

  return { fields: results, rawText };
}

/**
 * Duplicate Score Hesaplama
 */
export function calculateDuplicateScore(newVisitor: any, existingVisitor: any): number {
  let score = 0;
  if (!newVisitor.fullName || !existingVisitor.fullName) return 0;
  
  // İsim benzerliği
  if (newVisitor.fullName.toLowerCase() === existingVisitor.fullName.toLowerCase()) {
    score += 20;
  }

  // Telefon benzerliği (Normalize edilmiş)
  const newPhone = normalizePhone(newVisitor.phone || "");
  const oldPhone = normalizePhone(existingVisitor.phone || "");
  if (newPhone && oldPhone && newPhone === oldPhone) {
    score += 70;
  }

  // Firma benzerliği
  if (newVisitor.company && existingVisitor.company && 
      newVisitor.company.toLowerCase() === existingVisitor.company.toLowerCase()) {
    score += 10;
  }

  return score;
}

