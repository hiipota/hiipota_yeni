const fs = require('fs');
const file = 'src/components/DashboardWidgets.tsx';
let d = fs.readFileSync(file, 'utf8');

// Fix typos
d = d.replace(/Kuzeydoxudan/g, "Kuzeydoğudan");
d = d.replace(/Doxudan/g, "Doğudan");
d = d.replace(/Güneydoxudan/g, "Güneydoğudan");
d = d.replace(/Sürüx/g, "Sürüş");
d = d.replace(/Günex/g, "Güneş");

// Traffic Widget Premium Container
d = d.replace(
  'bg-slate-950 p-4 lg:p-5 rounded-[2rem] border-2 border-slate-800 flex flex-col h-full backface-hidden group-hover:shadow-2xl group-hover:border-slate-1000 transition-all',
  'bg-gradient-to-br from-slate-900 via-slate-950 to-black p-4 lg:p-5 rounded-[2rem] flex flex-col h-full backface-hidden border border-green-500/20 shadow-[0_0_30px_rgba(34,197,94,0.15)] backdrop-blur-xl transition-all duration-500 group-hover:shadow-[0_0_60px_rgba(34,197,94,0.4)] group-hover:border-green-500/50'
);

// Weather Widget Premium Container
d = d.replace(
  'bg-gradient-to-br from-blue-700 via-slate-800 to-slate-950 p-4 lg:p-5 rounded-[2rem] shadow-2xl text-white flex flex-col h-full backface-hidden border-2 border-white/10 transition-all',
  'bg-gradient-to-br from-sky-600/80 via-blue-900/90 to-slate-950 p-4 lg:p-5 rounded-[2rem] text-white flex flex-col h-full backface-hidden border border-white/20 shadow-[0_0_40px_rgba(14,165,233,0.3)] backdrop-blur-2xl transition-all duration-500 group-hover:shadow-[0_0_70px_rgba(14,165,233,0.6)] group-hover:border-sky-400/50'
);

// Weather Wind Box Fix (Make it dynamic and shrinkable)
d = d.replace(
  '<div className="flex items-center gap-3 bg-white/10 px-4 py-3 rounded-2xl border border-white/10 self-center hover:bg-white/20 transition-all backdrop-blur-md">',
  '<div className="flex items-center gap-[clamp(0.2rem,1.5cqi,0.75rem)] bg-white/10 px-[clamp(0.5rem,2.5cqi,1rem)] py-[clamp(0.5rem,2cqi,0.75rem)] rounded-2xl border border-white/10 self-center hover:bg-white/20 transition-all backdrop-blur-md shrink-0 min-w-0 shadow-lg">'
);
d = d.replace(
  '<Navigation \n                     className="w-7 h-7 text-green-400 drop-shadow-[0_0_12px_rgba(52,211,153,0.5)]"',
  '<Navigation \n                     className="w-[clamp(1.2rem,5cqi,1.75rem)] h-[clamp(1.2rem,5cqi,1.75rem)] text-green-400 drop-shadow-[0_0_12px_rgba(52,211,153,0.5)] shrink-0"'
);
d = d.replace(
  '<span className="text-[19px] font-black italic leading-none text-green-400">{getWindDirectionName(weather.windDegree || 0)}</span>',
  '<span className="text-[clamp(10px,3.5cqi,19px)] font-black italic leading-none text-green-400 truncate">{getWindDirectionName(weather.windDegree || 0)}</span>'
);
d = d.replace(
  '<span className="text-[17px] font-bold opacity-60 mt-1.5">{weather.windSpeed || "12km/s"}</span>',
  '<span className="text-[clamp(10px,3cqi,17px)] font-bold opacity-60 mt-1.5 truncate">{weather.windSpeed || "12km/s"}</span>'
);

// Weather main temperature fix
d = d.replace(
  '<span className="text-7xl font-black leading-none tracking-tighter italic drop-shadow-2xl">{weather.temp}°</span>',
  '<span className="text-[clamp(3rem,15cqi,4.5rem)] font-black leading-none tracking-tighter italic drop-shadow-2xl">{weather.temp}°</span>'
);

// Traffic main percentage fix
d = d.replace(
  '<span className="font-black italic tracking-tighter leading-none text-6xl text-green-500">%{data.percentage}</span>',
  '<span className="font-black italic tracking-tighter leading-none text-[clamp(2.5rem,12cqi,4rem)] text-green-500 drop-shadow-[0_0_15px_rgba(34,197,94,0.5)]">%{data.percentage}</span>'
);

// General dynamic typographies to prevent overflows
d = d.replace(/text-\[15px\]/g, "text-[clamp(10px,3.5cqi,15px)]");
d = d.replace(/text-\[24px\]/g, "text-[clamp(14px,5cqi,24px)]");
d = d.replace(/text-\[14px\]/g, "text-[clamp(9px,3.2cqi,14px)]");
d = d.replace(/text-\[16px\]/g, "text-[clamp(11px,3.8cqi,16px)]");
d = d.replace(/text-\[22px\]/g, "text-[clamp(12px,4.5cqi,22px)]");

// Improve the "gap-4" in weather to allow squeezing
d = d.replace(
  '<div className="flex items-center justify-between gap-4 -mt-2">',
  '<div className="flex items-center justify-between gap-[clamp(0.5rem,2cqi,1rem)] -mt-2 w-full min-w-0 overflow-hidden">'
);
// In traffic header
d = d.replace(
  '<div className="flex items-center justify-between">',
  '<div className="flex flex-wrap md:flex-nowrap items-center justify-between gap-2">'
);
// Traffic body details gap fix
d = d.replace(
  '<div className="flex gap-6 items-center mt-2">',
  '<div className="flex gap-[clamp(0.5rem,3cqi,1.5rem)] items-center mt-2 w-full">'
);

fs.writeFileSync(file, d);