const fs = require('fs');
let content = fs.readFileSync('src/app/panel/employees/page.tsx', 'utf8');

// The block starts with {canEdit && ( followed by <div className="relative"> and then ÞÝRKET SEÇ button
const searchStr = `{canEdit && (
                   <div className="relative">
                      <button onClick={() => setShowTenantPicker(!showTenantPicker)}`;

const replaceStr = `{isSuperAdmin && (
                   <div className="relative">
                      <button onClick={() => setShowTenantPicker(!showTenantPicker)}`;

if (content.includes(searchStr)) {
    content = content.replace(searchStr, replaceStr);
    fs.writeFileSync('src/app/panel/employees/page.tsx', content);
    console.log("Updated page.tsx successfully");
} else {
    console.log("Could not find the exact string. Let's do a regex replacement.");
    // fallback regex if spacing is different
    content = content.replace(/\{canEdit && \(\s*<div className="relative">\s*<button onClick=\{\(\) => setShowTenantPicker/g, '{isSuperAdmin && (\n                   <div className="relative">\n                      <button onClick={() => setShowTenantPicker');
    fs.writeFileSync('src/app/panel/employees/page.tsx', content);
    console.log("Updated page.tsx via regex");
}
