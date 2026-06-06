const fs = require('fs');
let content = fs.readFileSync('prisma/schema.prisma', 'utf8');

if (!content.includes('model EmploymentHistory')) {
  content = content.replace(/(\s+)(createdAt\s+DateTime\s+@default\(now\(\)\))/, `$1workMode               String?$1hrNotes                String?$1employmentHistories    EmploymentHistory[]$1$2`);

  const newModel = `
model EmploymentHistory {
  id          String   @id @default(cuid())
  employeeId  String
  companyName String
  startDate   DateTime
  endDate     DateTime?
  sector      String?
  position    String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  Employee    Employee @relation(fields: [employeeId], references: [id], onDelete: Cascade)

  @@index([employeeId])
}
`;
  content += newModel;
  fs.writeFileSync('prisma/schema.prisma', content);
  console.log('Schema updated successfully.');
} else {
  console.log('Schema already has EmploymentHistory.');
}
