
const fs = require("fs");
const path = require("path");

const schemaPath = path.join(__dirname, "../prisma/schema.prisma");
let content = fs.readFileSync(schemaPath, "utf8");

const startPattern = "model Procedure {";
const endPattern = "model TrainingCategory {";

const startIndex = content.indexOf(startPattern);
const endIndex = content.indexOf(endPattern);

if (startIndex === -1 || endIndex === -1) {
  console.error("Error: Could not find model blocks in schema!");
  process.exit(1);
}

const replacement = `model Procedure {
  id                                   String                @id @default(cuid())
  tenantId                             String
  categoryId                           String
  authorId                             String
  title                                String
  slug                                 String
  content                              String?
  fileUrl                              String?
  department                           String?
  roleRestriction                      String?
  status                               String                @default("DRAFT")
  version                              Int                   @default(1)
  isMandatory                          Boolean               @default(false)
  mandatoryDeadline                    DateTime?
  expiresAt                            DateTime?
  readTimeEstimate                     Int                   @default(0)
  createdAt                            DateTime              @default(now())
  updatedAt                            DateTime              @updatedAt
  author                               User                  @relation(fields: [authorId], references: [id], onDelete: Cascade)
  category                             ProcedureCategory     @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  tenant                               Tenant                @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  logs                                 ProcedureLog[]
  permissions                          ProcedurePermission[]
  reads                                ProcedureRead[]
  relationsFrom                        ProcedureRelation[]   @relation("ProcedureRelation_fromProcedureIdToProcedure")
  relationsTo                          ProcedureRelation[]   @relation("ProcedureRelation_toProcedureIdToProcedure")
  versions                             ProcedureVersion[]

  @@unique([tenantId, slug])
  @@index([authorId])
  @@index([categoryId])
  @@index([tenantId])
}

model ProcedureCategory {
  id        String      @id @default(cuid())
  tenantId  String
  name      String
  slug      String
  createdAt DateTime    @default(now())
  updatedAt DateTime    @updatedAt
  procedures Procedure[]
  tenant    Tenant      @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([tenantId, slug])
  @@index([tenantId])
}

model ProcedureLog {
  id          String     @id @default(cuid())
  tenantId    String
  procedureId String?
  userId      String
  action      String
  details     String
  createdAt   DateTime   @default(now())
  user        User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  procedure   Procedure? @relation(fields: [procedureId], references: [id], onDelete: SetNull)
  tenant      Tenant     @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([procedureId])
  @@index([tenantId])
}

model ProcedurePermission {
  id          String    @id @default(cuid())
  procedureId String
  type        String
  targetId    String
  createdAt   DateTime  @default(now())
  procedure   Procedure @relation(fields: [procedureId], references: [id], onDelete: Cascade)

  @@index([procedureId])
}

model ProcedureRead {
  id           String    @id @default(cuid())
  procedureId  String
  userId       String
  openedAt     DateTime  @default(now())
  readDuration Int       @default(0)
  isConfirmed  Boolean   @default(false)
  confirmedAt  DateTime?
  user         User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  procedure    Procedure @relation(fields: [procedureId], references: [id], onDelete: Cascade)

  @@unique([procedureId, userId])
  @@index([userId])
  @@index([procedureId])
}

model ProcedureRelation {
  id            String    @id @default(cuid())
  fromProcedureId String
  toProcedureId   String
  toProcedure   Procedure @relation("ProcedureRelation_toProcedureIdToProcedure", fields: [toProcedureId], references: [id], onDelete: Cascade)
  fromProcedure Procedure @relation("ProcedureRelation_fromProcedureIdToProcedure", fields: [fromProcedureId], references: [id], onDelete: Cascade)

  @@unique([fromProcedureId, toProcedureId])
  @@index([toProcedureId])
  @@index([fromProcedureId])
}

model ProcedureTemplate {
  id        String   @id @default(cuid())
  name      String
  category  String
  content   String
  createdAt DateTime @default(now())
}

model ProcedureVersion {
  id          String    @id @default(cuid())
  procedureId String
  version     Int
  title       String
  content     String?
  fileUrl     String?
  changeLog   String?
  updatedById String
  createdAt   DateTime  @default(now())
  updatedBy   User      @relation(fields: [updatedById], references: [id], onDelete: Cascade)
  procedure   Procedure @relation(fields: [procedureId], references: [id], onDelete: Cascade)

  @@index([updatedById])
  @@index([procedureId])
}

`;

const newContent = content.substring(0, startIndex) + replacement + content.substring(endIndex);
fs.writeFileSync(schemaPath, newContent, "utf8");
console.log("Schema successfully updated!");

