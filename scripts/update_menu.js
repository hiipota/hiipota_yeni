const fs = require('fs');
const path = require('path');

const filePath = 'c:/Users/SAO/.gemini/antigravity/playground/hidden-event/src/lib/menu-definitions.ts';

let content = fs.readFileSync(filePath, 'utf8');

if (!content.includes('training_needs:')) {
  // surveys tanımının hemen ardına ekleyelim
  const target = 'surveys: { name: "alYan Memnuniyeti Anketi", href: "/panel/surveys", icon: Brain, isCore: false },';
  const replacement = 'surveys: { name: "alYan Memnuniyeti Anketi", href: "/panel/surveys", icon: Brain, isCore: false },\n  training_needs: { name: "Eğitim İhtiyaç Analizi", href: "/panel/training-needs", icon: BrainCircuit, isCore: false },';
  
  if (content.includes(target)) {
    content = content.replace(target, replacement);
    console.log('Added training_needs menu definition after surveys.');
  } else {
    // Alternatif olarak objenin sonuna ekleyelim
    const lastMenu = 'procedures: { name: "ProsedǬr ModǬlǬ", href: "/panel/procedures", icon: FileText, isCore: true }';
    const replacementLast = 'procedures: { name: "ProsedǬr ModǬlǬ", href: "/panel/procedures", icon: FileText, isCore: true },\n  training_needs: { name: "Eğitim İhtiyaç Analizi", href: "/panel/training-needs", icon: BrainCircuit, isCore: false }';
    content = content.replace(lastMenu, replacementLast);
    console.log('Added training_needs menu definition to the end.');
  }
} else {
  console.log('training_needs menu already defined.');
}

fs.writeFileSync(filePath, content, 'utf8');
console.log('menu-definitions.ts successfully updated!');
