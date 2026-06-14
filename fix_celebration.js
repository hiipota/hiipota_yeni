const fs = require('fs');
const file = 'src/app/panel/dashboard/components/CelebrationList.tsx';
let d = fs.readFileSync(file, 'utf8');

// Revert all 🎉 back to x (since we accidentally replaced all x's with it)
d = d.replace(/🎉/g, 'x');

// Now accurately replace only the target string pieces
d = d.replace(/x`/g, '🎉');
d = d.replace(/Köxesi/g, 'Köşesi');
d = d.replace(/x  Doxum Günü/g, '🎂 Doğum Günü');
d = d.replace(/x ️/g, '⭐');
d = d.replace(/x \{c\.tenantName\}/g, '🏢 {c.tenantName}');

fs.writeFileSync(file, d);