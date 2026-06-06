const fs = require('fs');
const path = 'src/app/api/training-needs/responses/route.ts';

let content = fs.readFileSync(path, 'utf8');

// GET selections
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

// POST selections
content = content.replace(
  /for\s*\(\s*const\s*sel\s*of\s*selections\s*\)\s*\{[\s\S]*?await\s*prisma\.trainingNeedsSelection\.create\([\s\S]*?\}\);\s*\}/g,
  `for (let i = 0; i < selections.length; i++) {
      const sel = selections[i];
      await prisma.trainingNeedsSelection.create({
        data: {
          responseId: response.id,
          trainingItemId: sel.trainingItemId,
          reason: sel.reason,
          order: i
        }
      });
    }`
);

fs.writeFileSync(path, content, 'utf8');
console.log('responses/route.ts updated successfully.');
