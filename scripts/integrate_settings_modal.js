const fs = require('fs');
const path = require('path');

const filePath = 'c:/Users/SAO/.gemini/antigravity/playground/hidden-event/src/app/panel/training-needs/page.tsx';

let content = fs.readFileSync(filePath, 'utf8');

// 1. Import ekle
if (!content.includes('MailSettingsModal')) {
  content = content.replace(
    'import AuditLogsTab from "./components/AuditLogsTab";',
    'import AuditLogsTab from "./components/AuditLogsTab";\nimport MailSettingsModal from "./components/MailSettingsModal";'
  );
}

// 2. State ekle
if (!content.includes('showMailSettings')) {
  content = content.replace(
    'const [showTrainingsMgmt, setShowTrainingsMgmt] = useState(false);',
    'const [showTrainingsMgmt, setShowTrainingsMgmt] = useState(false);\n  const [showMailSettings, setShowMailSettings] = useState(false);'
  );
}

// 3. Mail Ayarları Butonunu "Eğitim Tanımları" butonunun ardına ekle
if (!content.includes('setShowMailSettings(true)')) {
  const targetBtn = `<button 
                  onClick={() => setShowTrainingsMgmt(true)}
                  className="h-12 px-6 bg-white border border-slate-200 rounded-2xl flex items-center gap-3 hover:border-indigo-600 transition-all shadow-sm"
                >
                  <Settings2 className="w-4 h-4 text-slate-500" />
                  <span className="text-xs font-black text-slate-600 uppercase italic">Eğitim Tanımları</span>
                </button>`;
  
  const replacementBtn = `<button 
                  onClick={() => setShowTrainingsMgmt(true)}
                  className="h-12 px-6 bg-white border border-slate-200 rounded-2xl flex items-center gap-3 hover:border-indigo-600 transition-all shadow-sm"
                >
                  <Settings2 className="w-4 h-4 text-slate-500" />
                  <span className="text-xs font-black text-slate-600 uppercase italic">Eğitim Tanımları</span>
                </button>
                <button 
                  onClick={() => setShowMailSettings(true)}
                  className="h-12 px-6 bg-white border border-slate-200 rounded-2xl flex items-center gap-3 hover:border-indigo-600 transition-all shadow-sm"
                >
                  <Mail className="w-4 h-4 text-slate-500" />
                  <span className="text-xs font-black text-slate-600 uppercase italic">Mail Ayarları</span>
                </button>`;
  
  if (content.includes(targetBtn)) {
    content = content.replace(targetBtn, replacementBtn);
  } else {
    // Alternatif buton formatı
    content = content.replace(
      /setShowTrainingsMgmt\(true\)[\s\S]*?<\/button>/,
      (match) => {
        return match + `\n                <button \n                  onClick={() => setShowMailSettings(true)}\n                  className="h-12 px-6 bg-white border border-slate-200 rounded-2xl flex items-center gap-3 hover:border-indigo-600 transition-all shadow-sm"\n                >\n                  <Mail className="w-4 h-4 text-slate-500" />\n                  <span className="text-xs font-black text-slate-600 uppercase italic">Mail Ayarları</span>\n                </button>`;
      }
    );
  }
}

// 4. Modalı sayfa sonuna ekle
if (!content.includes('{showMailSettings &&')) {
  const targetModalPlace = `{showTrainingsMgmt && (
        <TrainingsManagement 
          onClose={() => setShowTrainingsMgmt(false)} 
        />
      )}`;

  const replacementModalPlace = `{showTrainingsMgmt && (
        <TrainingsManagement 
          onClose={() => setShowTrainingsMgmt(false)} 
        />
      )}

      {showMailSettings && (
        <MailSettingsModal 
          onClose={() => setShowMailSettings(false)}
          tenantId={activeTenantId}
          isSuperAdmin={session?.user?.role === "SUPER_ADMIN"}
        />
      )}`;
  
  if (content.includes(targetModalPlace)) {
    content = content.replace(targetModalPlace, replacementModalPlace);
  } else {
    content = content.replace(
      '</div>\n  );\n}',
      `{showMailSettings && (\n        <MailSettingsModal \n          onClose={() => setShowMailSettings(false)}\n          tenantId={activeTenantId}\n          isSuperAdmin={session?.user?.role === "SUPER_ADMIN"}\n        />\n      )}\n    </div>\n  );\n}`
    );
  }
}

fs.writeFileSync(filePath, content, 'utf8');
console.log('page.tsx successfully updated with Mail Settings integration!');
