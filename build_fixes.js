const fs = require('fs');
let content = fs.readFileSync('src/app/panel/assets/new/page.tsx', 'utf8');
content = content.replace('AdıdAssetModal', 'AddAssetModal');
fs.writeFileSync('src/app/panel/assets/new/page.tsx', content, 'utf8');

let dContent = fs.readFileSync('src/app/panel/discipline/components/DisciplineFormModal.tsx', 'utf8');
if (!dContent.includes('"use client"')) {
    dContent = '"use client";\n' + dContent;
    fs.writeFileSync('src/app/panel/discipline/components/DisciplineFormModal.tsx', dContent, 'utf8');
}
console.log('BUILD_FIXES_DONE');
