const fs = require('fs');
const path = require('path');

const apiPath = path.join(__dirname, '../src/app/api/announcements/route.ts');
let content = fs.readFileSync(apiPath, 'utf8');

// Normalizing newlines
content = content.replace(/\r\n/g, '\n');

// GET function target replacement
const oldGetStart = `    const { searchParams } = new URL(request.url);
    const tenantId = session.user.tenantId;
    const category = searchParams.get('category');
    const status = searchParams.get('status') || 'PUBLISHED';

    if (!tenantId) {
      return NextResponse.json({ error: 'Tenant ID required' }, { status: 400 });
    }

    const where: any = {
      tenantId,
      isDeleted: false,
    };`;

const newGetStart = `    const { searchParams } = new URL(request.url);
    const isSuperAdmin = session.user.role === 'SUPER_ADMIN';
    const queryTenantId = searchParams.get('tenantId');
    const targetTenantId = isSuperAdmin ? (queryTenantId || undefined) : session.user.tenantId;
    const category = searchParams.get('category');
    const status = searchParams.get('status') || 'PUBLISHED';
    const unread = searchParams.get('unread') === 'true';

    if (!isSuperAdmin && !session.user.tenantId) {
      return NextResponse.json({ error: 'Tenant ID required' }, { status: 400 });
    }

    const where: any = {
      isDeleted: false,
    };

    if (targetTenantId) {
      where.tenantId = targetTenantId;
    }

    if (unread) {
      where.logs = {
        none: {
          userId: session.user.id
        }
      };
    }`;

// Replace findMany include target
const oldInclude = `      include: {
        _count: {
          select: {
            likes: true,
            comments: true,
            logs: true,
          }
        },`;

const newInclude = `      include: {
        tenant: {
          select: {
            name: true
          }
        },
        _count: {
          select: {
            likes: true,
            comments: true,
            logs: true,
          }
        },`;

// Replace enriched map return
const oldMapReturn = `      return {
         ...acc,
         isRead,
         isLiked,
         isConfirmed
      };`;

const newMapReturn = `      return {
         ...acc,
         isRead,
         isLiked,
         isConfirmed,
         company: acc.tenant?.name || 'Süper Admin / Genel'
      };`;

if (content.includes(oldGetStart)) {
  content = content.replace(oldGetStart, newGetStart);
  console.log('GET start updated.');
} else {
  console.error('Error: GET start pattern not found.');
}

if (content.includes(oldInclude)) {
  content = content.replace(oldInclude, newInclude);
  console.log('Include updated.');
} else {
  console.error('Error: Include pattern not found.');
}

if (content.includes(oldMapReturn)) {
  content = content.replace(oldMapReturn, newMapReturn);
  console.log('Map return updated.');
} else {
  console.error('Error: Map return pattern not found.');
}

fs.writeFileSync(apiPath, content, 'utf8');
