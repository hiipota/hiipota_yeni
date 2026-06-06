const fs = require('fs');
let content = fs.readFileSync('src/app/exam/start/[token]/page.tsx', 'utf8');
content = content.replace('AlertTuruiangle', 'AlertTriangle');
fs.writeFileSync('src/app/exam/start/[token]/page.tsx', content, 'utf8');
