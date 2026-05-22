import { prisma } from "./prisma";

/**
 * 6 haneli güvenli OTP kodu üretir
 */
export function generateOtpCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Kullanıcı için OTP oluşturur (önceki aktif kodları iptal eder)
 * @param userId Kullanıcı ID
 * @param method EMAIL | SMS
 * @param ttlSeconds Geçerlilik süresi (default 600 = 10dk)
 */
export async function createOtp(
  userId: string,
  method: "EMAIL" | "SMS" = "EMAIL",
  ttlSeconds: number = 600
): Promise<string> {
  // Mevcut aktif kodları iptal et
  await prisma.twoFactorOtp.updateMany({
    where: { userId, used: false },
    data: { used: true },
  });

  const code = generateOtpCode();
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

  await prisma.twoFactorOtp.create({
    data: { userId, code, method, expiresAt },
  });

  return code;
}

/**
 * OTP kodunu doğrular
 * @returns { valid: boolean, otp?: object }
 */
export async function verifyOtp(
  userId: string,
  code: string
): Promise<{ valid: boolean; error?: string }> {
  const otp = await prisma.twoFactorOtp.findFirst({
    where: {
      userId,
      code,
      used: false,
      expiresAt: { gt: new Date() },
    },
  });

  if (!otp) {
    return { valid: false, error: "Geçersiz veya süresi dolmuş kod." };
  }

  await prisma.twoFactorOtp.update({
    where: { id: otp.id },
    data: { used: true },
  });

  return { valid: true };
}
