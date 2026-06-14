const fs = require('fs');
let content = fs.readFileSync('src/app/panel/assets/page.tsx', 'utf8');

// Replace Add Modal click
content = content.replace('onClick={() => setShowAddModal(true)}', 'onClick={() => window.location.href="/panel/assets/new"}');

// Replace Edit Modal click
content = content.replace('onEdit={isAdmin ? (row) => setShowEditModal(row) : undefined}', 'onEdit={isAdmin ? (row) => window.location.href=`/panel/assets/${row.id}/edit` : undefined}');
content = content.replace('onEdit={(row) => setShowEditModal(row)}', 'onEdit={(row) => window.location.href=`/panel/assets/${row.id}/edit`}');

// Remove modals rendering
content = content.replace('{showAddModal && <AddAssetModal', '{/*showAddModal && <AddAssetModal');
content = content.replace('onSuccess={() => { setShowAddModal(false); setRefreshKey(k => k + 1); fetchStats(); }}', 'onSuccess={() => {}}');
content = content.replace('/>} ', '/>*/} ');

content = content.replace('{showEditModal && <EditAssetModal', '{/*showEditModal && <EditAssetModal');
content = content.replace('asset={showEditModal}', 'asset={showEditModal}');
content = content.replace('onClose={() => setShowEditModal(null)}', 'onClose={() => {}}');
content = content.replace('onUpdate={() => { setShowEditModal(null); setRefreshKey(k => k + 1); fetchStats(); }}', 'onUpdate={() => {}}');
content = content.replace('/>} ', '/>*/} ');

fs.writeFileSync('src/app/panel/assets/page.tsx', content);
