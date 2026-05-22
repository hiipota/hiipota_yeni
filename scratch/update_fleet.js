const fs = require('fs');
const path = 'src/app/panel/fleet/page.tsx';
let content = fs.readFileSync(path, 'utf8');

const timelineSection = `
         </div>
      </div>

      {/* Timeline Section */}
      <div className="bg-slate-900 rounded-[3rem] p-10 text-white relative overflow-hidden shadow-2xl">
         <div className="absolute top-0 left-0 w-64 h-64 bg-indigo-600/10 rounded-full blur-3xl -ml-32 -mt-32"></div>
         <h3 className="text-xl font-black italic uppercase tracking-tighter mb-8 flex items-center gap-3">
            <Calendar className="w-6 h-6 text-indigo-400" /> Operasyonel Zaman Tüneli
         </h3>
         <div className="flex gap-6 overflow-x-auto pb-4 scrollbar-hide">
            {timeline.map((event, i) => (
              <div key={i} className="min-w-[250px] bg-white/5 backdrop-blur-md p-6 rounded-3xl border border-white/10 relative group hover:bg-white/10 transition-all">
                 <div className={clsx(
                    "absolute top-0 left-6 w-1 h-8 rounded-b-full",
                    event.color === "indigo" ? "bg-indigo-500" :
                    event.color === "amber" ? "bg-amber-500" :
                    event.color === "rose" ? "bg-rose-500" : "bg-blue-500"
                 )}></div>
                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 italic">{new Date(event.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                 <h4 className="text-sm font-black text-white italic uppercase">{event.type} Vadesi</h4>
                 <div className="mt-4 flex items-center justify-between">
                    <span className="text-[10px] font-bold text-indigo-300 uppercase">{event.plate}</span>
                    <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-white group-hover:bg-indigo-600 transition-all">
                       <ChevronRight className="w-4 h-4" />
                    </div>
                 </div>
              </div>
            ))}
            {timeline.length === 0 && (
               <p className="text-xs font-bold text-slate-500 italic py-8">Yakın zamanda planlanmış operasyonel vade bulunmuyor.</p>
            )}
         </div>
      </div>
`;

// Replace the end of the risk report section
content = content.replace(/         <\/div>\s+<\/div>\s+{ \/\* Role-Based Quick Stats/, (match) => {
    return timelineSection + '\n\n      { /* Role-Based Quick Stats';
});

// Wait, I should find a better anchor.
// Let's replace line 161 exactly as seen in view_file.
// Line 161:         </div>
// Line 162:       </div>

content = content.replace(/         <\/div>\n      <\/div>\n\n      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">/, (match) => {
    return timelineSection + '\n\n      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">';
});

fs.writeFileSync(path, content);
console.log('Updated fleet dashboard');
