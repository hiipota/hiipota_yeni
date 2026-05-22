const fs = require('fs');
const path = 'src/app/panel/page.tsx';
let content = fs.readFileSync(path, 'utf8');

const recruitmentCard = `
          {hasModule("recruitment") && (
            <ExpandableSummaryCard 
              title="Adaylar" 
              value={candidateCount} 
              subtitle="Aktif Başvuru"
              icon={<Users className="w-6 h-6" />} 
              colorClass="bg-blue-600" 
              details={
                <div className="pt-2">
                   <p className="text-[10px] font-black text-blue-600 uppercase italic mb-2">Süreçteki Adaylar</p>
                   <Link href="/panel/recruitment" className="block p-3 bg-blue-50 text-blue-700 rounded-xl text-xs font-black text-center hover:bg-blue-100 transition-all">SÜRECİ YÖNET</Link>
                </div>
              }
            />
          )}
        </div>
`;

content = content.replace(/\s+<\/div>\s+<\/div>\s+<div className="grid grid-cols-1 lg:grid-cols-4 gap-6">/, (match) => {
    // Find the last card closing and the grid closing
    // This is tricky. Let's just append it after performance card.
    return recruitmentCard + '\n\n        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">';
});

// Wait, I need to make sure I don't break the structure.
// Let's replace the performance card's ending.

content = content.replace(/          \)\}\s+<\/div>/, (match) => {
    return '          )}\n' + recruitmentCard;
});

fs.writeFileSync(path, content);
console.log('Updated dashboard with recruitment card');
