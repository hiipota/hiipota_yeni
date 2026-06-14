export const rateLimitMap = new Map<string, { count: number; expires: number }>();

export function checkRateLimit(ip: string, maxRequests: number = 50, windowMs: number = 60000): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record || record.expires < now) {
    rateLimitMap.set(ip, { count: 1, expires: now + windowMs });
    return true; // Allowed
  }

  if (record.count >= maxRequests) {
    return false; // Rate limited
  }

  record.count += 1;
  return true; // Allowed
}
