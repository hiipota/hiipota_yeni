import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

const imagePaths = [
  'C:\\Users\\SAO\\.gemini\\antigravity\\brain\\d75d7c5d-8c5c-46b1-b004-aa7e0e9e372f\\turkish_man_office_portrait_1778013863142.png',
  'C:\\Users\\SAO\\.gemini\\antigravity\\brain\\d75d7c5d-8c5c-46b1-b004-aa7e0e9e372f\\turkish_woman_office_portrait_1778013878414.png',
  'C:\\Users\\SAO\\.gemini\\antigravity\\brain\\d75d7c5d-8c5c-46b1-b004-aa7e0e9e372f\\senior_man_office_portrait_1778013891699.png',
  'C:\\Users\\SAO\\.gemini\\antigravity\\brain\\d75d7c5d-8c5c-46b1-b004-aa7e0e9e372f\\professional_woman_40s_portrait_1778013906984.png'
];

async function main() {
  console.log('Converting images to base64...');
  const base64Images = imagePaths.map(p => {
    const buffer = fs.readFileSync(p);
    return `data:image/png;base64,${buffer.toString('base64')}`;
  });

  console.log('Fetching employees...');
  const employees = await prisma.employee.findMany({
    select: { id: true, firstName: true }
  });

  console.log(`Updating ${employees.length} employees...`);
  for (let i = 0; i < employees.length; i++) {
    const employee = employees[i];
    const photoUrl = base64Images[i % base64Images.length];
    
    await prisma.employee.update({
      where: { id: employee.id },
      data: { photoUrl }
    });

    if ((i + 1) % 10 === 0) {
      console.log(`Updated ${i + 1}/${employees.length}...`);
    }
  }

  console.log('Done!');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
