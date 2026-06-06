const fs = require('fs');

const path = 'src/app/api/employees/route.ts';
let content = fs.readFileSync(path, 'utf8');

const newPostMethod = `export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    const body = await req.json();
    
    const tenantId = isSuperAdmin ? (body.tenantId || session.user.tenantId) : session.user.tenantId;

    if (!tenantId || !body.firstName || !body.lastName || !body.email) {
      return NextResponse.json({ error: "Eksik bilgiler" }, { status: 400 });
    }

    const existingEmail = await prisma.employee.findFirst({ where: { tenantId, email: body.email } });
    if (existingEmail) return NextResponse.json({ error: "Bu E-posta adresi ile þirketinizde zaten kayýtlý bir personel var." }, { status: 400 });
    
    if (body.nationalId) {
      const existingTC = await prisma.employee.findFirst({ where: { tenantId, nationalId: body.nationalId } });
      if (existingTC) return NextResponse.json({ error: "Bu TCKN ile þirketinizde zaten kayýtlý bir personel var." }, { status: 400 });
    }

    const standardFields = {};
    const customFields = {};
    const previousExperiences = body.previousExperiences || [];
    
    Object.keys(body).forEach(key => {
      if (key.startsWith("custom_")) {
        customFields[key] = body[key];
      } else if (key !== "tenantId" && key !== "previousExperiences") {
        standardFields[key] = body[key];
      }
    });

    let user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user) {
      const passwordHash = await bcrypt.hash("123456", 10);
      user = await prisma.user.create({
        data: {
          tenantId,
          username: body.email.split("@")[0] + "_" + Math.floor(Math.random() * 10000),
          email: body.email,
          firstName: body.firstName,
          lastName: body.lastName,
          passwordHash,
          role: "EMPLOYEE",
          isAlsoEmployee: true
        }
      });
      if (body.photoUrl) {
        await prisma.$executeRawUnsafe(
          "UPDATE User SET photoUrl = ? WHERE id = ?",
          body.photoUrl,
          user.id
        );
      }
    } else {
      await prisma.$executeRawUnsafe(
        "UPDATE User SET firstName = ?, lastName = ?, photoUrl = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?",
        body.firstName,
        body.lastName,
        body.photoUrl || user.photoUrl,
        user.id
      );
    }

    const employee = await prisma.employee.create({
      data: {
        ...standardFields,
        tenantId,
        userId: user.id,
        birthDate: body.birthDate ? new Date(body.birthDate) : null,
        hireDate: body.hireDate ? new Date(body.hireDate) : null,
        seniorityDate: body.seniorityDate ? new Date(body.seniorityDate) : null,
        terminationDate: body.terminationDate ? new Date(body.terminationDate) : null,
        salary: body.salary ? parseFloat(body.salary) : null,
        employmentHistories: previousExperiences.length > 0 ? {
          create: previousExperiences.map((exp) => ({
            companyName: exp.companyName,
            startDate: new Date(exp.startDate),
            endDate: exp.endDate ? new Date(exp.endDate) : null,
            sector: exp.sector || null,
            position: exp.position || null
          }))
        } : undefined
      }
    });

    for (const [key, value] of Object.entries(customFields)) {
      const fieldName = key.replace("custom_", "").replace(/_/g, " ");
      let definition = await prisma.customFieldDefinition.findFirst({
        where: { tenantId, name: { equals: fieldName } }
      });
      if (!definition) {
        definition = await prisma.customFieldDefinition.create({
          data: { tenantId, name: fieldName, type: "TEXT" }
        });
      }
      await prisma.customFieldValue.create({
        data: { employeeId: employee.id, definitionId: definition.id, value: String(value) }
      });
    }

    await logActivity({
      userId: session.user.id,
      tenantId,
      action: "CREATE_EMPLOYEE",
      details: "Yeni personel eklendi: " + body.firstName + " " + body.lastName
    });

    return NextResponse.json({ success: true, id: employee.id });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}`;

content = content.replace(/export async function POST\(req: NextRequest\) \{[\s\S]*\}\s*$/m, newPostMethod);
fs.writeFileSync(path, content);
console.log('Employee API updated successfully.');
