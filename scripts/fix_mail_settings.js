const fs = require('fs');
const path = require('path');

const filePath = 'c:/Users/SAO/.gemini/antigravity/playground/hidden-event/src/app/panel/training-needs/components/MailSettingsModal.tsx';

let content = fs.readFileSync(filePath, 'utf8');

// regex ile tüm {{...}} yapılarını JSX uyumlu string sarmalına alalım (zaten sarmalanmış olanları sarmalamayacak şekilde)
content = content.replace(/(?<!")\{\{([^}]+)\}\}(?!")/g, '{"{{$1}}"}');

fs.writeFileSync(filePath, content, 'utf8');
console.log('MailSettingsModal.tsx fixed with generic regex successfully!');
