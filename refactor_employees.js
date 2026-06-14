const fs = require('fs');
const path = require('path');

// Yeni Personel Ekle Sayfasý
const newEmployeeDir = path.join(__dirname, 'src/app/panel/employees/new');
if (!fs.existsSync(newEmployeeDir)) fs.mkdirSync(newEmployeeDir, { recursive: true });

const newEmployeeContent = `
import React from 'react';
import AddEmployeeModal from '../AddEmployeeModal';

export default function NewEmployeePage() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-black mb-6 uppercase italic">Yeni Personel Ekle</h1>
      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-6 shadow-xl border border-slate-100 dark:border-white/5 relative min-h-[600px]">
        <AddEmployeeModal 
          isOpen={true} 
          onClose={() => { window.location.href = '/panel/employees'; }} 
          onSuccess={() => { window.location.href = '/panel/employees'; }} 
        />
      </div>
    </div>
  );
}
`;
fs.writeFileSync(path.join(newEmployeeDir, 'page.tsx'), newEmployeeContent);

// Edit Personel Sayfasý (zaten [id]/page.tsx var mýdýr?)
// The user already has [id]/page.tsx which is a massive profile page for the employee.
// The "EditEmployeeModal" might be triggered from the list or from the profile page.
// Let's create an edit route.
const editEmployeeDir = path.join(__dirname, 'src/app/panel/employees/[id]/edit');
if (!fs.existsSync(editEmployeeDir)) fs.mkdirSync(editEmployeeDir, { recursive: true });

const editEmployeeContent = `
"use client";
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import EditEmployeeModal from '../../EditEmployeeModal';

export default function EditEmployeePage() {
  const { id } = useParams();
  const router = useRouter();
  const [employee, setEmployee] = useState<any>(null);

  useEffect(() => {
    fetch(\`/api/employees/\${id}\`)
      .then(res => res.json())
      .then(data => {
        if(data.employee) setEmployee(data.employee);
      });
  }, [id]);

  if (!employee) return <div className="p-12 text-center">Yükleniyor...</div>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-black mb-6 uppercase italic">Personel Düzenle</h1>
      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-6 shadow-xl border border-slate-100 dark:border-white/5 relative min-h-[600px]">
        <EditEmployeeModal 
          employee={employee} 
          onClose={() => router.push('/panel/employees')} 
          onSuccess={() => router.push('/panel/employees')}
        />
      </div>
    </div>
  );
}
`;
fs.writeFileSync(path.join(editEmployeeDir, 'page.tsx'), editEmployeeContent);

let content = fs.readFileSync('src/app/panel/employees/page.tsx', 'utf8');

content = content.replace('onClick={() => setShowAddModal(true)}', 'onClick={() => window.location.href="/panel/employees/new"}');
content = content.replace('onEdit={isSuperAdmin || isCompanyAdmin ? (row) => setShowEditModal(row) : undefined}', 'onEdit={isSuperAdmin || isCompanyAdmin ? (row) => window.location.href=`/panel/employees/${row.id}/edit` : undefined}');
content = content.replace('onEdit={(row) => setShowEditModal(row)}', 'onEdit={(row) => window.location.href=`/panel/employees/${row.id}/edit`}');

content = content.replace('{showAddModal && <AddEmployeeModal', '{/*showAddModal && <AddEmployeeModal');
content = content.replace('{showEditModal && <EditEmployeeModal', '{/*showEditModal && <EditEmployeeModal');

fs.writeFileSync('src/app/panel/employees/page.tsx', content);

console.log("Employees UI routing done!");
