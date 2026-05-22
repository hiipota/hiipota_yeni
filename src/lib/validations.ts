export function validateTCKN(tckn: string): boolean {
  if (!tckn || tckn.length !== 11 || !/^\d+$/.test(tckn)) return false;
  if (tckn[0] === '0') return false;

  const digits = tckn.split('').map(Number);
  
  // Rule 1: (1+3+5+7+9)*7 - (2+4+6+8) = 10th digit % 10
  const oddSum = digits[0] + digits[2] + digits[4] + digits[6] + digits[8];
  const evenSum = digits[1] + digits[3] + digits[5] + digits[7];
  const digit10 = (oddSum * 7 - evenSum) % 10;
  if (digit10 < 0 ? digit10 + 10 !== digits[9] : digit10 !== digits[9]) return false;

  // Rule 2: (1+2+3+4+5+6+7+8+9+10) = 11th digit % 10
  const totalSum = digits.slice(0, 10).reduce((a, b) => a + b, 0);
  if (totalSum % 10 !== digits[10]) return false;

  return true;
}

export function validateIBAN(iban: string): boolean {
  const cleaned = iban.replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{4,30}$/.test(cleaned)) return false;

  const rearranged = cleaned.slice(4) + cleaned.slice(0, 4);
  const numeric = rearranged.split('').map(char => {
    const code = char.charCodeAt(0);
    if (code >= 65 && code <= 90) return (code - 55).toString(); // A=10, B=11...
    return char;
  }).join('');

  // BigInt for MOD97
  try {
    return BigInt(numeric) % BigInt(97) === BigInt(1);
  } catch (e) {
    return false;
  }
}
