const fs = require('fs');
const path = require('path');

const schemaPath = 'c:/Users/SAO/.gemini/antigravity/playground/hidden-event/prisma/schema.prisma';

let content = fs.readFileSync(schemaPath, 'utf8');

// 1. Tenant modeline ilişkileri ekleme
const tenantMatch = content.match(/model Tenant \{([\s\S]*?)\n\}/);
if (tenantMatch) {
  const tenantBody = tenantMatch[1];
  if (!tenantBody.includes('trainingNeedsMailTemplates')) {
    const updatedTenantBody = tenantBody + '\n  trainingNeedsMailTemplates TrainingNeedsMailTemplate[]';
    content = content.replace(tenantBody, updatedTenantBody);
    console.log('Tenant model updated with mail template relation.');
  }
}

// 2. Yeni modeli sona ekleme
const mailTemplateModel = `
model TrainingNeedsMailTemplate {
  id        String   @id @default(cuid())
  tenantId  String?  // null ise global varsayılan
  type      String   // INVITATION, REMINDER, APPROVAL
  subject   String
  body      String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  tenant    Tenant?  @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([tenantId, type])
  @@index([tenantId])
}
`;

if (!content.includes('model TrainingNeedsMailTemplate')) {
  content += '\n' + mailTemplateModel;
  console.log('TrainingNeedsMailTemplate model added to schema.');
}

fs.writeFileSync(schemaPath, content, 'utf8');
console.log('schema.prisma successfully updated!');
