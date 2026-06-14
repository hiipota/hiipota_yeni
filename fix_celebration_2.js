const fs = require('fs');
const file = 'src/app/panel/dashboard/components/CelebrationList.tsx';
let d = fs.readFileSync(file, 'utf8');

d = d.split("x  Doxum Günü").join("🎂 Doğum Günü");
d = d.split("x ️").join("⭐");
d = d.split("Köxesi").join("Köşesi");

fs.writeFileSync(file, d);