
const DICTIONARY = {
  "gsm": "phone",
  "mobile": "phone",
  "cep": "phone",
  "telefon": "phone",
  "tel": "phone",
  "t ": "phone",
  "m ": "phone",
  "p ": "phone",
  "mail": "email",
  "eposta": "email",
  "e-posta": "email",
  "email": "email",
  "e ": "email",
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
  taxNo: /\b\d{10}\b/ 
};

const COMPANY_KEYWORDS = [
  "optik", "market", "holding", "a.ş.", "ltd", "şti", "grup", 
  "eczanesi", "restoran", "kafe", "teknoloji", "sanayi", "ticaret"
];

function parseOCRText(lines) {
  const results = {};
  const rawText = lines.map(l => l.trim()).filter(Boolean);
  const fullText = rawText.join(" ");
  
  const emailMatch = fullText.match(REGEX_PATTERNS.email);
  if (emailMatch) results.email = { value: emailMatch[0], confidence: 99, key: "email", label: "E-Posta" };

  const phoneMatches = Array.from(fullText.matchAll(REGEX_PATTERNS.phone));
  if (phoneMatches.length > 0) {
    results.phone = { value: phoneMatches[0][0], confidence: 90, key: "phone", label: "Cep Telefonu" };
  }

  const addressLines = [];
  rawText.forEach((line, index) => {
    const lowerLine = line.toLowerCase();
    const isAddressKeyword = lowerLine.includes("mah.") || lowerLine.includes("sok.") || 
                             lowerLine.includes("cad.") || lowerLine.includes("no:") || 
                             lowerLine.includes("mahallesi") || lowerLine.includes("cadde") || lowerLine.includes("sokak") ||
                             (/\bistanbul\b/i.test(lowerLine));
    
    const isEmailOrPhone = REGEX_PATTERNS.email.test(line) || REGEX_PATTERNS.phone.test(line);

    if (isAddressKeyword && !isEmailOrPhone) addressLines.push(line);

    for (const [alias, key] of Object.entries(DICTIONARY)) {
      if (lowerLine.startsWith(alias) || (alias.length > 2 && lowerLine.includes(alias))) {
        let value = line.split(/[:\- ]/).slice(1).join(" ").trim();
        if (value && !results[key]) results[key] = { value, confidence: 80, key, label: key };
      }
    }
  });

  if (addressLines.length > 0) results.address = { value: addressLines.join(", "), confidence: 85, key: "address", label: "Adres" };

  const nameCandidate = rawText.find(line => {
    const lower = line.toLowerCase();
    const isEmail = REGEX_PATTERNS.email.test(line);
    const isPhone = REGEX_PATTERNS.phone.test(line);
    const isAddress = lower.includes("mah.") || lower.includes("sok.") || lower.includes("cad.") || lower.includes("no:") || 
                      lower.includes("istanbul") || lower.includes("cadde") || lower.includes("sokak") || lower.includes("mahallesi");
    const isCompany = COMPANY_KEYWORDS.some(kw => lower.includes(kw));
    const wordCount = line.split(" ").length;
    return !isEmail && !isPhone && !isAddress && !isCompany && wordCount >= 2 && wordCount <= 4 && !/\d/.test(line);
  });

  results.fullName = nameCandidate ? { value: nameCandidate, confidence: 75, key: "fullName", label: "Ad Soyad" } : { value: "", confidence: 0, key: "fullName", label: "Ad Soyad" };

  if (!results.company) {
    const companyMatch = rawText.find(l => COMPANY_KEYWORDS.some(kw => l.toLowerCase().includes(kw)));
    results.company = companyMatch ? { value: companyMatch, confidence: 85, key: "company", label: "Firma" } : { value: rawText[0], confidence: 40, key: "company", label: "Firma" };
  }

  return results;
}

const testLines = [
  "Atasun Optik",
  "Şaşkınbakkal Cadde",
  "Atasun Optik",
  "Bağdat Cad. No: 379/C",
  "Şaşkınbakkal - Kadıköy / İSTANBUL",
  "T +90 216 355 74 10",
  "E istanbulsaskinbakkal@atasunoptik.com.tr"
];

console.log(JSON.stringify(parseOCRText(testLines), null, 2));
