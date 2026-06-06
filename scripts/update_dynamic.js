const fs = require('fs');
const path = require('path');

const files = [
  path.join(__dirname, '..', 'src', 'app', 'exam', 'start', '[token]', 'page.tsx'),
  path.join(__dirname, '..', 'src', 'app', 'exam', 'take', '[token]', 'page.tsx')
];

files.forEach(f => {
  if (fs.existsSync(f)) {
    let content = fs.readFileSync(f, 'utf8');
    if (!content.includes('export const dynamic')) {
      content = "export const dynamic = 'force-dynamic';\n" + content;
      fs.writeFileSync(f, content, 'utf8');
      console.log(`${path.basename(f)} dynamic export added.`);
    }
  }
});
