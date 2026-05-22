const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const DEFAULT_EMPLOYEE_FIELDS = [
  {
    key: "firstName",
    label: "Ad",
    type: "text",
    required: "REQUIRED",
    showOnEntry: true,
    description: "Personelin resmi kayıtlardaki adı.",
    order: 1
  },
  {
    key: "lastName",
    label: "Soyad",
    type: "text",
    required: "REQUIRED",
    showOnEntry: true,
    description: "Personelin resmi kayıtlardaki soyadı.",
    order: 2
  },
  {
    key: "email",
    label: "E-Posta",
    type: "text",
    required: "REQUIRED",
    showOnEntry: true,
    description: "Personelin kurumsal e-posta adresi.",
    order: 3
  },
  {
    key: "phone",
    label: "Telefon",
    type: "tel",
    required: "OPTIONAL",
    showOnEntry: true,
    description: "Personelin iletişim telefonu.",
    order: 4
  },
  {
    key: "extensionPhone",
    label: "Dahili Telefon",
    type: "text",
    required: "OPTIONAL",
    showOnEntry: true,
    description: "Personelin ofis içi dahili telefon numarası.",
    order: 21
  },
  {
    key: "leaveApprover1Id",
    label: "İzin Onaylayacak Yönetici 1",
    type: "user-select",
    required: "OPTIONAL",
    showOnEntry: true,
    description: "Personelin izin taleplerini birinci aşamada onaylayacak yönetici.",
    order: 24
  },
  {
    key: "leaveApprover2Id",
    label: "İzin Onaylayacak Yönetici 2",
    type: "user-select",
    required: "OPTIONAL",
    showOnEntry: true,
    description: "Alternatif izin onaylayıcı yönetici.",
    order: 25
  }
];

async function syncConfigs() {
  const tenants = await prisma.tenant.findMany();
  console.log(`Found ${tenants.length} tenants.`);

  for (const tenant of tenants) {
    let currentConfig = [];
    try {
      currentConfig = JSON.parse(tenant.employeeFieldsConfig || "[]");
    } catch (e) {
      console.error(`Error parsing config for tenant ${tenant.name}`);
      continue;
    }

    if (currentConfig.length === 0) {
      console.log(`Tenant ${tenant.name} has no config, skipped or will use default.`);
      continue;
    }

    let updated = false;

    // Check for missing fields and update labels
    for (const defField of DEFAULT_EMPLOYEE_FIELDS) {
      const existing = currentConfig.find(f => f.key === defField.key);
      if (!existing) {
        console.log(`Adding field ${defField.key} to tenant ${tenant.name}`);
        currentConfig.push(defField);
        updated = true;
      } else {
        // Update label if it changed for leave approvers
        if (["leaveApprover1Id", "leaveApprover2Id", "extensionPhone"].includes(defField.key)) {
           if (existing.label !== defField.label) {
             console.log(`Updating label for ${defField.key} in tenant ${tenant.name}: ${existing.label} -> ${defField.label}`);
             existing.label = defField.label;
             updated = true;
           }
           if (existing.showOnEntry !== true) {
             existing.showOnEntry = true;
             updated = true;
           }
        }
      }
    }

    if (updated) {
      // Re-sort by order
      currentConfig.sort((a, b) => (a.order || 99) - (b.order || 99));
      
      await prisma.tenant.update({
        where: { id: tenant.id },
        data: { employeeFieldsConfig: JSON.stringify(currentConfig) }
      });
      console.log(`Updated config for tenant ${tenant.name}`);
    }
  }
}

syncConfigs()
  .then(() => console.log("Done."))
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
