const fs = require('fs');
const path = 'src/app/panel/training-needs/components/FillNeedsModal.tsx';

let content = fs.readFileSync(path, 'utf8');

// 1. Bilgilendirme kartına shrink-0 ekleyelim
content = content.replace(
  /className="bg-indigo-50\/50 rounded-3xl p-5 border border-indigo-100 text-slate-600 text-xs leading-relaxed space-y-3 relative overflow-hidden"/g,
  `className="bg-indigo-50/50 rounded-3xl p-5 border border-indigo-100 text-slate-600 text-xs leading-relaxed space-y-3 relative overflow-hidden shrink-0"`
);

// 2. selectedTrainings state'ini array olarak tanımlayalım
content = content.replace(
  /const\s*\[selectedTrainings,\s*setSelectedTrainings\]\s*=[\s\S]*?useState<Record<string,\s*\{\s*trainingItemId:\s*string,\s*reason:\s*string,\s*name:\s*string\s*\}>>\(\{\}\);/g,
  `const [selectedTrainings, setSelectedTrainings] = useState<any[]>([]);`
);

// 3. handleSelectTraining fonksiyonunu güncelleyelim
content = content.replace(
  /const\s*handleSelectTraining\s*=\s*\(training:\s*any\)\s*=>\s*\{[\s\S]*?setSelectedTrainings\(prev\s*=>\s*\{[\s\S]*?\}\);\s*\};/g,
  `const handleSelectTraining = (training: any) => {
    setSelectedTrainings(prev => {
      const exists = prev.find(t => t.id === training.id);
      if (exists) {
        return prev.filter(t => t.id !== training.id);
      } else {
        if (prev.length >= 5) {
          setErrorMessage("Maksimum 5 eğitim seçebilirsiniz.");
          setTimeout(() => setErrorMessage(""), 3000);
          return prev;
        }
        return [...prev, {
          id: training.id,
          trainingItemId: training.id,
          name: training.name,
          reason: ""
        }];
      }
    });
  };`
);

// 4. handleReasonChange fonksiyonunu güncelleyelim
content = content.replace(
  /const\s*handleReasonChange\s*=\s*\(trainingId:\s*string,\s*reason:\s*string\)\s*=>\s*\{[\s\S]*?setSelectedTrainings\(prev\s*=>\s*\(\{[\s\S]*?\}\)\);\s*\};/g,
  `const handleReasonChange = (trainingId: string, reason: string) => {
    setSelectedTrainings(prev => prev.map(t => 
      t.id === trainingId ? { ...t, reason } : t
    ));
  };

  const moveUp = (index: number) => {
    if (index === 0) return;
    setSelectedTrainings(prev => {
      const updated = [...prev];
      const temp = updated[index];
      updated[index] = updated[index - 1];
      updated[index - 1] = temp;
      return updated;
    });
  };

  const moveDown = (index: number) => {
    setSelectedTrainings(prev => {
      if (index === prev.length - 1) return prev;
      const updated = [...prev];
      const temp = updated[index];
      updated[index] = updated[index + 1];
      updated[index + 1] = temp;
      return updated;
    });
  };`
);

// 5. handleSubmit fonksiyonundaki checks ve API parameters güncelleyelim
// a) const selectedCount = Object.keys(selectedTrainings).length; -> const selectedCount = selectedTrainings.length;
content = content.replace(
  /const\s*selectedCount\s*=\s*Object\.keys\(selectedTrainings\)\.length;/g,
  `const selectedCount = selectedTrainings.length;`
);

// b) for (const key of Object.keys(selectedTrainings)) { ... }
content = content.replace(
  /for\s*\(\s*const\s*key\s*of\s*Object\.keys\(selectedTrainings\)\s*\)\s*\{[\s\S]*?const\s*sel\s*=\s*selectedTrainings\[key\];[\s\S]*?\}/g,
  `for (let i = 0; i < selectedTrainings.length; i++) {
      const sel = selectedTrainings[i];
      if (!sel.reason || sel.reason.trim().length < 15) {
        setErrorMessage(\`"\${sel.name}" eğitimi için lütfen en az 15 karakterlik detaylı bir gerekçe yazınız.\`);
        setTimeout(() => setErrorMessage(""), 5000);
        return;
      }
    }`
);

// c) selections: Object.values(selectedTrainings) -> selections: selectedTrainings
content = content.replace(
  /selections:\s*Object\.values\(selectedTrainings\)/g,
  `selections: selectedTrainings`
);

// 6. isSelected arama filtresini güncelleyelim
content = content.replace(
  /const\s*isSelected\s*=\s*!!selectedTrainings\[t\.id\];/g,
  `const isSelected = selectedTrainings.some(sel => sel.id === t.id);`
);

// 7. Sağ Kolon Başlığı ve Map döngüsü JSX'ini güncelleyelim
// a) Başlık
content = content.replace(
  /Se[çc]ti[ğg]iniz\s*E[ğg]itimler\s*\(\{Object\.keys\(selectedTrainings\)\.length\}\/5\)/g,
  `Seçtiğiniz Eğitimler ({selectedTrainings.length}/5)`
);

// b) Boş Liste & Map
content = content.replace(
  /\{Object\.keys\(selectedTrainings\)\.length\s*===\s*0\s*\?[\s\S]*?:\s*\([\s\S]*?Object\.keys\(selectedTrainings\)\.map\(id\s*=>\s*\{[\s\S]*?const\s*sel\s*=\s*selectedTrainings\[id\];[\s\S]*?\}\s*\)\s*\)\}/g,
  `{selectedTrainings.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-[2rem] border border-slate-100 text-slate-400 text-xs">
                  Sol taraftan eğitim seçerek başlayabilirsiniz.
                </div>
              ) : (
                selectedTrainings.map((sel, idx) => {
                  return (
                    <div key={sel.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="flex flex-col gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => moveUp(idx)}
                              disabled={idx === 0}
                              className="p-1 hover:bg-slate-200 rounded text-slate-500 disabled:opacity-30 disabled:hover:bg-transparent"
                              title="Yukarı Taşı"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveDown(idx)}
                              disabled={idx === selectedTrainings.length - 1}
                              className="p-1 hover:bg-slate-200 rounded text-slate-500 disabled:opacity-30 disabled:hover:bg-transparent"
                              title="Aşağı Taşı"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <strong className="text-xs text-slate-800 font-bold">{sel.name}</strong>
                        </div>
                        <button 
                          onClick={() => handleSelectTraining({ id: sel.id })}
                          className="text-slate-400 hover:text-rose-600 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-indigo-700 uppercase">Bu eğitime işinizde neden ihtiyaç duyuyorsunuz? *</label>
                        <textarea
                          rows={3}
                          value={sel.reason}
                          onChange={e => handleReasonChange(sel.id, e.target.value)}
                          placeholder="Bu eğitimin hangi iş süreçlerinde size katkı sağlayacağını detaylı şekilde açıklayın (Min 15 karakter)."
                          className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs outline-none focus:border-indigo-500 font-medium transition-all"
                        />
                        <span className="text-[9px] font-bold text-slate-400 float-right">{sel.reason.length} karakter</span>
                      </div>
                    </div>
                  );
                })
              )}`
);

fs.writeFileSync(path, content, 'utf8');
console.log('FillNeedsModal.tsx updated successfully.');
