const fs = require('fs');
const path = 'src/app/panel/training-needs/components/FillNeedsModal.tsx';

let content = fs.readFileSync(path, 'utf8');

const replacement = `    // Gerekçe doğrulaması
    if (!isDraft) {
      for (let i = 0; i < selectedTrainings.length; i++) {
        const sel = selectedTrainings[i];
        if (!sel.reason || sel.reason.trim().length < 15) {
          setErrorMessage(\`"\${sel.name}" eğitimi için lütfen en az 15 karakterlik detaylı bir gerekçe yazınız.\`);
          setTimeout(() => setErrorMessage(""), 5000);
          return;
        }
      }
    }`;

const regex = /\/\/ Gerek[\s\S]*?if\s*\(!isDraft\)\s*\{[\s\S]*?for\s*\([\s\S]*?\}\s*\}\s*"\s*e[\s\S]*?\}\s*\}\s*\}/g;

content = content.replace(regex, replacement);

fs.writeFileSync(path, content, 'utf8');
console.log('FillNeedsModal.tsx fixed successfully.');
