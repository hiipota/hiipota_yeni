const fs = require('fs');
const path = 'src/app/panel/training-needs/components/ManagerReviewModal.tsx';

let content = fs.readFileSync(path, 'utf8');

// 1. İkonları import listesine ekleyelim
content = content.replace(
  /import\s*\{\s*X,\s*Check,\s*AlertTriangle,\s*MessageSquare,\s*Loader2\s*\}\s*from\s*"lucide-react";/g,
  `import { X, Check, AlertTriangle, MessageSquare, Loader2, ChevronUp, ChevronDown } from "lucide-react";`
);

// 2. selections state'ini ekleyelim
content = content.replace(
  /const\s*\[trainingsList,\s*setTrainingsList\]\s*=\s*useState<any\[]>\(\[\]\);/g,
  `const [trainingsList, setTrainingsList] = useState<any[]>([]);
  const [selections, setSelections] = useState<any[]>([]);`
);

// 3. useEffect içinde selections state'ini dolduralım
content = content.replace(
  /setDecisions\(initialDecisions\);\s*\},/g,
  `setDecisions(initialDecisions);
    setSelections(response.selections || []);
  },`
);

// 4. moveUp ve moveDown fonksiyonlarını handleSubmit üstüne ekleyelim
content = content.replace(
  /const\s*handleSubmit\s*=\s*async\s*\(\s*\)\s*=>\s*\{/g,
  `const moveUp = (index: number) => {
    if (index === 0) return;
    setSelections(prev => {
      const updated = [...prev];
      const temp = updated[index];
      updated[index] = updated[index - 1];
      updated[index - 1] = temp;
      return updated;
    });
  };

  const moveDown = (index: number) => {
    setSelections(prev => {
      if (index === prev.length - 1) return prev;
      const updated = [...prev];
      const temp = updated[index];
      updated[index] = updated[index + 1];
      updated[index + 1] = temp;
      return updated;
    });
  };

  const handleSubmit = async () => {`
);

// 5. handleSubmit payload'ını selections.map ile oluşturalım
content = content.replace(
  /const\s*payload\s*=\s*Object\.keys\(decisions\)\.map\(selId\s*=>\s*\(\{[\s\S]*?selectionId:\s*selId,[\s\S]*?\.\.\.decisions\[selId\][\s\S]*?\}\)\);/g,
  `const payload = selections.map((sel, idx) => ({
        selectionId: sel.id,
        ...decisions[sel.id],
        order: idx
      }));`
);

// 6. Render kısmında response.selections.map yerine selections.map kullanalım
content = content.replace(
  /\{response\.selections\.map\(\(sel:\s*any\)\s*=>\s*\{/g,
  `{selections.map((sel: any, idx: number) => {`
);

// 7. Seçim kartının yanına ok butonları yerleştirelim
content = content.replace(
  /<div\s*className="space-y-1">\s*<span\s*className="px-2\.5\s*py-0\.5\s*bg-indigo-50\s*text-indigo-600\s*rounded\s*text-\[9px\]\s*font-black\s*uppercase\s*inline-block">([\s\S]*?)\{sel\.trainingItem\.level\}[\s\S]*?<\/div>/,
  `<div className="flex items-center gap-3">
                  {!isViewOnly && (
                    <div className="flex flex-col gap-0.5 shrink-0 bg-white p-1 rounded-lg border border-slate-100 shadow-sm">
                      <button
                        type="button"
                        onClick={() => moveUp(idx)}
                        disabled={idx === 0}
                        className="p-1 hover:bg-slate-100 rounded text-slate-500 disabled:opacity-30 disabled:hover:bg-transparent"
                        title="Yukarı Taşı"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveDown(idx)}
                        disabled={idx === selections.length - 1}
                        className="p-1 hover:bg-slate-100 rounded text-slate-500 disabled:opacity-30 disabled:hover:bg-transparent"
                        title="Aşağı Taşı"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <div className="space-y-1">
                    <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-600 rounded text-[9px] font-black uppercase inline-block">
                      {sel.trainingItem.level} / {sel.trainingItem.duration}
                    </span>
                    <h3 className="text-xs font-bold text-slate-800">{sel.trainingItem.name}</h3>
                    <p className="text-slate-500 text-[11px] leading-relaxed italic">Personel Gerekçesi: "{sel.reason}"</p>
                  </div>
                </div>`
);

fs.writeFileSync(path, content, 'utf8');
console.log('ManagerReviewModal.tsx updated successfully.');
