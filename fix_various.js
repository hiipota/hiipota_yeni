const fs = require('fs');

function fixCircle(file) {
  try {
    let content = fs.readFileSync(file, 'utf8');
    if (content.includes('ŞCircle')) {
      content = content.replace(/ŞCircle/g, 'XCircle');
      fs.writeFileSync(file, content, 'utf8');
      console.log('Fixed ' + file);
    }
  } catch (e) {}
}

fixCircle('src/app/panel/game/vs-computer/page.tsx');
fixCircle('src/app/panel/game/vs-player/[id]/page.tsx');

function fixBankModals(file) {
  try {
    let content = fs.readFileSync(file, 'utf8');
    if (content.includes('import BankModals from')) {
      content = content.replace(/import BankModals from/g, 'import { BankModals } from');
      fs.writeFileSync(file, content, 'utf8');
      console.log('Fixed BankModals ' + file);
    }
  } catch (e) {}
}

fixBankModals('src/app/panel/bank/new/page.tsx');
fixBankModals('src/app/panel/bank/[id]/edit/page.tsx');

function fixEditAssetModal(file) {
  try {
    let content = fs.readFileSync(file, 'utf8');
    if (content.includes('import EditAssetModal from')) {
      content = content.replace(/import EditAssetModal from/g, 'import { EditAssetModal } from');
      fs.writeFileSync(file, content, 'utf8');
      console.log('Fixed EditAssetModal ' + file);
    }
  } catch (e) {}
}
fixEditAssetModal('src/app/panel/assets/[id]/edit/page.tsx');

