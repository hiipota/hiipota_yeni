const fs = require('fs');
let content = fs.readFileSync('src/app/panel/settings/page.tsx', 'utf8');

const importStr = "import Link from 'next/link';\nimport { CreditCard } from 'lucide-react';\n";
if (!content.includes('CreditCard')) {
  content = content.replace('import { useSession }', importStr + 'import { useSession }');
}

const checkStr = 
  // Abonelik Yetkisi Kontrolu
  let isBillingVisible = false;
  if (tenantData?.settingsJson) {
    try {
      const settings = JSON.parse(tenantData.settingsJson);
      if (settings.billingVisibleUntil && new Date(settings.billingVisibleUntil) > new Date()) {
        isBillingVisible = true;
      }
    } catch(e) {}
  }
;

if (!content.includes('let isBillingVisible = false;')) {
  content = content.replace('if (role === "EMPLOYEE")', checkStr + '\n  if (role === "EMPLOYEE")');
}

const boxStr = 
      {/* Abonelik ve Odeme */}
      {(isSuperAdmin || isBillingVisible) && (
        <div className="mt-12 p-6 rounded-2xl bg-gradient-to-br from-indigo-900 via-slate-800 to-indigo-950 border border-white/10 shadow-2xl relative overflow-hidden group">
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-14 h-14 rounded-xl bg-white/10 flex items-center justify-center border border-white/10 shadow-inner">
                <CreditCard className="w-7 h-7 text-indigo-300" />
              </div>
              <div>
                <h3 className="text-xl font-black text-white mb-1">Abonelik ve Ödeme</h3>
                <p className="text-indigo-200/80 text-sm font-medium">Size özel fiyat teklifini ve abonelik detaylarını inceleyin.</p>
              </div>
            </div>
            
            <Link 
              href="/panel/billing"
              className="px-6 py-3 bg-white hover:bg-indigo-50 text-indigo-900 rounded-xl font-black text-sm uppercase tracking-wider transition-all shadow-lg whitespace-nowrap"
            >
              İncele ve Başvur
            </Link>
          </div>
        </div>
      )}
;

if (!content.includes('Abonelik ve Ödeme')) {
  const idx = content.lastIndexOf('</div>');
  content = content.substring(0, idx) + boxStr + '\n    </div>' + content.substring(idx + 6);
}

fs.writeFileSync('src/app/panel/settings/page.tsx', content, 'utf8');
