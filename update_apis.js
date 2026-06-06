const fs = require('fs');

const deptPath = 'src/app/api/admin/departments/route.ts';
let deptContent = fs.readFileSync(deptPath, 'utf8');

// Replace GET method
const newDeptGet = `export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = req.nextUrl;
    const tenantId = searchParams.get("tenantId") || session.user.tenantId;

    if (!tenantId) return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });

    let departments = await prisma.department.findMany({
      where: { tenantId, isActive: true },
      orderBy: { name: "asc" },
    });

    if (departments.length === 0) {
      // Fallback to GLOBAL defaults
      departments = await prisma.department.findMany({
        where: { tenantId: "GLOBAL", isActive: true },
        orderBy: { name: "asc" },
      });
      // If still empty, return some hardcoded defaults so UI doesn't break
      if (departments.length === 0) {
        const defaultDepts = ["Ýnsan Kaynaklarý", "Bilgi Teknolojileri", "Pazarlama", "Finans", "Satýþ", "Operasyon"];
        departments = defaultDepts.map(d => ({ id: d, name: d, tenantId }));
      }
    }

    return NextResponse.json({ departments });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}`;
deptContent = deptContent.replace(/export async function GET\(req: NextRequest\) \{[\s\S]*?catch \(error\) \{\s*return NextResponse.json\(\{ error: "Internal Server Error" \}, \{ status: 500 \}\);\s*\}\s*\}/, newDeptGet);
fs.writeFileSync(deptPath, deptContent);

const posPath = 'src/app/api/admin/positions/route.ts';
let posContent = fs.readFileSync(posPath, 'utf8');
const newPosGet = `export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = req.nextUrl;
    const tenantId = searchParams.get("tenantId") || session.user.tenantId;

    if (!tenantId) return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });

    let positions = await prisma.position.findMany({
      where: { tenantId, isActive: true },
      orderBy: { name: "asc" },
    });

    if (positions.length === 0) {
      // Fallback to GLOBAL defaults
      positions = await prisma.position.findMany({
        where: { tenantId: "GLOBAL", isActive: true },
        orderBy: { name: "asc" },
      });
      if (positions.length === 0) {
        const defaultPos = ["Uzman", "Müdür", "Direktör", "Stajyer", "Genel Müdür", "Asistan"];
        positions = defaultPos.map(p => ({ id: p, name: p, tenantId }));
      }
    }

    return NextResponse.json({ positions });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}`;
posContent = posContent.replace(/export async function GET\(req: NextRequest\) \{[\s\S]*?catch \(error\) \{\s*return NextResponse.json\(\{ error: "Internal Server Error" \}, \{ status: 500 \}\);\s*\}\s*\}/, newPosGet);
fs.writeFileSync(posPath, posContent);

console.log('APIs updated successfully');
