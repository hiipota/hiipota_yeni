const fs = require('fs');
const path = require('path');

const filePath = 'c:/Users/SAO/.gemini/antigravity/playground/hidden-event/src/lib/menu-definitions.ts';

let content = fs.readFileSync(filePath, 'utf8');

if (!content.includes('training_needs')) {
  // 'procedures: {' kısmını arayalım
  const target = 'procedures: {';
  const replacement = 'training_needs: { name: "Eğitim İhtiyaç Analizi", href: "/panel/training-needs", icon: BrainCircuit, isCore: true },\n  procedures: {';
  
  if (content.includes(target)) {
    content = content.replace(target, replacement);
    console.log('Added training_needs before procedures.');
  } else {
    console.log('Target procedures: { not found!');
  }
} else {
  // Zaten varsa isCore değerini true yapalım
  content = content.replace(/training_needs:\s*\{[\s\S]*?isCore:\s*(true|false)/, (match) => {
    return match.replace(/isCore:\s*(true|false)/, 'isCore: true');
  });
  console.log('Updated existing training_needs isCore to true.');
}

fs.writeFileSync(filePath, content, 'utf8');
console.log('menu-definitions.ts updated successfully!');
