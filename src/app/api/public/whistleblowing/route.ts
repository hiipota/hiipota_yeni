import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// A very basic rate limiting Map (in-memory, just for demo/security purposes)
const rateLimitMap = new Map<string, { count: number; lastTime: number }>();
const RATE_LIMIT_WINDOW_MS = 60000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 3;

export async function POST(req: Request) {
  try {
    // Basic IP-based rate limit
    const ip = req.headers.get('x-forwarded-for') || 'unknown';
    const now = Date.now();
    const limitRecord = rateLimitMap.get(ip);
    
    if (limitRecord) {
      if (now - limitRecord.lastTime < RATE_LIMIT_WINDOW_MS) {
        if (limitRecord.count >= MAX_REQUESTS_PER_WINDOW) {
          return NextResponse.json({ error: 'Çok fazla istek gönderdiniz. Lütfen daha sonra tekrar deneyin.' }, { status: 429 });
        }
        limitRecord.count++;
      } else {
        rateLimitMap.set(ip, { count: 1, lastTime: now });
      }
    } else {
      rateLimitMap.set(ip, { count: 1, lastTime: now });
    }

    const data = await req.json();
    
    // Validate required fields
    if (!data.tenantId || !data.subject || !data.description) {
      return NextResponse.json({ error: 'Eksik veri gönderildi.' }, { status: 400 });
    }

    // Verify tenant exists
    const tenant = await prisma.tenant.findUnique({
      where: { id: data.tenantId }
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Geçersiz şŞirket ID.' }, { status: 400 });
    }

    // Prepare data
    // Do not expose user relationships directly if it's public.
    // Also, sanitize inputs slightly by trimming.
    const subject = String(data.subject).trim().substring(0, 200);
    const description = String(data.description).trim().substring(0, 5000);
    const isAnonymous = Boolean(data.isAnonymous);

    let submitterName = null;
    let contactInfo = null;

    if (!isAnonymous) {
      const fName = data.reporterFirstName ? String(data.reporterFirstName).trim() : '';
      const lName = data.reporterLastName ? String(data.reporterLastName).trim() : '';
      submitterName = [fName, lName].filter(Boolean).join(' ') || null;
      
      const email = data.reporterEmail ? String(data.reporterEmail).trim() : '';
      const phone = data.reporterPhone ? String(data.reporterPhone).trim() : '';
      contactInfo = [email, phone].filter(Boolean).join(' | ') || null;
    }

    // Create tracking ID
    const trackingId = `WB-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000)}`;

    const newTicket = await prisma.whistleblowingTicket.create({
      data: {
        tenantId: tenant.id,
        trackingId: trackingId,
        subject: subject,
        description: description,
        status: 'NEW',
        priority: 'MEDIUM',
        isAnonymous: isAnonymous,
        submitterName: submitterName,
        contactInfo: contactInfo,
        ipAdıdress: ip !== 'unknown' ? ip.split(',')[0] : null // Sadece güvenlik logu olarak (opsiyonel)
      }
    });

    return NextResponse.json({ 
      success: true, 
      message: 'İhbar baxarıyla kaydıedildi.',
      trackingId: newTicket.trackingId
    }, { status: 201 });

  } catch (error: any) {
    console.error('Public Whistleblowing Error:', error);
    return NextResponse.json({ error: 'İhbar kaydıedilirken bir hata oluxtu.' }, { status: 500 });
  }
}
