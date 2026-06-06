const fs = require('fs');
const path = 'src/app/api/training-needs/approvals/route.ts';

let content = fs.readFileSync(path, 'utf8');

// 1. GET selections include'una orderBy ekle
content = content.replace(
  /selections:\s*\{\s*include:\s*\{\s*trainingItem:\s*true,\s*managerAlternativeTraining:\s*true\s*\}\s*\}/g,
  `selections: {
          orderBy: { order: 'asc' },
          include: {
            trainingItem: true,
            managerAlternativeTraining: true
          }
        }`
);

// 2. POST update döngüsünde order alanını güncelle
content = content.replace(
  /await\s*prisma\.trainingNeedsSelection\.update\(\{\s*where:\s*\{\s*id:\s*app\.selectionId\s*\},[\s\S]*?data:\s*\{[\s\S]*?managerFreeText:\s*app\.managerFreeText\s*\|\|\s*null\s*\}[\s\S]*?\}\);/g,
  `await prisma.trainingNeedsSelection.update({
        where: { id: app.selectionId },
        data: {
          isApprovedByManager: app.isApprovedByManager,
          managerAlternativeTrainingId: app.managerAlternativeTrainingId || null,
          managerReasonDropdown: app.managerReasonDropdown || null,
          managerFreeText: app.managerFreeText || null,
          order: typeof app.order === 'number' ? app.order : 0
        }
      });`
);

fs.writeFileSync(path, content, 'utf8');
console.log('approvals/route.ts updated successfully.');
