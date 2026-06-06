const fs = require('fs');

const path = 'src/app/panel/employees/page.tsx';
let content = fs.readFileSync(path, 'utf8');

// Remove import of AddEmployeeModal
content = content.replace(/import\s+AddEmployeeModal\s+from\s+["']\.\/AddEmployeeModal["'];?\r?\n/, '');

// Replace state for modal
content = content.replace(/const\s+\[showAddModal,\s+setShowAddModal\]\s*=\s*useState\(false\);?\r?\n/, '');

// Replace button onClick from `() => setShowAddModal(true)` to `() => router.push('/panel/employees/new')`
content = content.replace(/onClick=\{?\s*\(\)\s*=>\s*setShowAddModal\(true\)\s*\}?/g, "onClick={() => router.push('/panel/employees/new')}");

// Remove the modal render block
content = content.replace(/\{showAddModal\s*&&\s*\([\s\S]*?<\/AddEmployeeModal>\s*\)\s*\}/, '');

fs.writeFileSync(path, content);
console.log('Employees page updated successfully.');
