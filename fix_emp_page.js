const fs = require('fs');

const path = 'src/app/panel/employees/page.tsx';
let content = fs.readFileSync(path, 'utf8');

// The regex matches any line that contains '{showAddModal' completely.
content = content.split('\n').filter(line => !line.includes('{showAddModal')).join('\n');

fs.writeFileSync(path, content);
console.log('Fixed showAddModal error in page.tsx');
