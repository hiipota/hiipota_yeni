const fs = require('fs');
const content = fs.readFileSync('src/components/LinkProgressListener.tsx', 'utf8');
const newContent = content.replace('document.addEventListener("click", handleLinkClick);', 'document.addEventListener("click", handleLinkClick, { capture: true });').replace('document.removeEventListener("click", handleLinkClick);', 'document.removeEventListener("click", handleLinkClick, { capture: true });');
fs.writeFileSync('src/components/LinkProgressListener.tsx', newContent, 'utf8');
console.log('Fixed LinkProgressListener capture phase');
