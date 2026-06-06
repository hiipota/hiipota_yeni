import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Helper to normalize and guess gender
function guessGender(firstName: string, currentGender?: string | null): "MALE" | "FEMALE" {
  if (currentGender === "MALE" || currentGender === "FEMALE") return currentGender as "MALE" | "FEMALE";
  
  const normalized = firstName.trim().split(" ")[0].toLowerCase()
    .replace(/i/g, "i").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ş/g, "s").replace(/ç/g, "c").replace(/ğ/g, "g");
  
  const femaleNames = [
    "melis", "ayse", "fatma", "zeynep", "elif", "merve", "selin", "pelin", "irem", "gamze", "burcu", 
    "ozge", "cansu", "gizem", "ece", "derya", "asli", "buse", "ceren", "nilay", "seda", "ceyda", 
    "yesim", "nalan", "nil", "tugba", "lale", "zuhal", "busra", "ruya", "jale", "demet", "esra", 
    "aylin", "deniz", "ebru", "dilek", "pinar", "tugce", "didem", "bahar", "hande", "dilan", 
    "ipek", "melisa", "yasemin", "hilal", "sena", "simge", "basak", "kubra", "sude", "gozde", 
    "funda", "sinem", "asmin", "dicle", "leyla", "melek", "rabia", "suna", "sennur", "nihal", 
    "binnur", "gulten", "gul", "sevil", "ayla", "nuran", "filiz", "sevgi", "nur", "canan", "arzu"
  ];
  
  if (femaleNames.includes(normalized)) {
    return "FEMALE";
  }
  return "MALE"; // default to MALE for others or guess
}

// Helper to generate a random Turkish phone number
function generatePhone(): string {
  const providers = ["532", "533", "535", "542", "543", "544", "505", "506", "552"];
  const prov = providers[Math.floor(Math.random() * providers.length)];
  const num = Math.floor(1000000 + Math.random() * 9000000);
  return `+90 ${prov} ${num.toString().slice(0, 3)} ${num.toString().slice(3, 5)} ${num.toString().slice(5, 7)}`;
}

// Helper to generate a random 11-digit TC Kimlik No
function generateTCKN(): string {
  const firstDigit = Math.floor(1 + Math.random() * 9).toString();
  let tckn = firstDigit;
  for (let i = 0; i < 10; i++) {
    tckn += Math.floor(Math.random() * 10).toString();
  }
  return tckn;
}

// Helper to generate a random IBAN
function generateIBAN(): string {
  let iban = "TR";
  // 2 digit control code
  iban += Math.floor(10 + Math.random() * 90).toString();
  // 5 digit bank code (e.g. 00062 for Garanti)
  iban += "00062";
  // 17 digit account code
  for (let i = 0; i < 17; i++) {
    iban += Math.floor(Math.random() * 10).toString();
  }
  return iban;
}

// Helper to generate random emergency contact name
function generateEmergencyName(lastName: string, gender: "MALE" | "FEMALE"): string {
  const fNames = ["Ayşe", "Fatma", "Zeynep", "Elif", "Emine", "Hatice", "Merve", "Selin"];
  const mNames = ["Ahmet", "Mehmet", "Mustafa", "Ali", "Hüseyin", "Hasan", "İbrahim", "Murat"];
  const firstName = gender === "FEMALE" ? mNames[Math.floor(Math.random() * mNames.length)] : fNames[Math.floor(Math.random() * fNames.length)];
  return `${firstName} ${lastName}`;
}

async function main() {
  console.log("Starting database update process...");
  
  const passwordHash = await bcrypt.hash("Demo123!", 10);
  console.log("Bcrypt hash for Demo123! generated:", passwordHash);
  
  const tenants = await prisma.tenant.findMany();
  console.log(`Found ${tenants.length} tenants in total.`);
  
  for (const tenant of tenants) {
    console.log(`\n--------------------------------------------------`);
    console.log(`Processing Tenant: ${tenant.name} (${tenant.slug})`);
    
    // 1. Fetch all employees for this tenant
    const employees = await prisma.employee.findMany({
      where: { tenantId: tenant.id },
      include: { user: true }
    });
    
    if (employees.length === 0) {
      console.log(`No employees found for tenant ${tenant.name}. Skipping.`);
      continue;
    }
    
    console.log(`Found ${employees.length} employees.`);
    
    // 2. Identify the CEO/Genel Müdür candidate
    // A) Title contains "Genel Müdür" or "CEO" (case-insensitive)
    let ceo = employees.find(e => {
      const t = (e.title || "").toLowerCase();
      return t.includes("genel müdür") || t.includes("ceo");
    });
    
    // B) User role is COMPANY_ADMIN
    if (!ceo) {
      ceo = employees.find(e => e.user?.role === "COMPANY_ADMIN");
    }
    
    // C) Fallback to the employee with the earliest hireDate
    if (!ceo) {
      ceo = [...employees].sort((a, b) => {
        const da = a.hireDate ? a.hireDate.getTime() : Infinity;
        const db = b.hireDate ? b.hireDate.getTime() : Infinity;
        return da - db;
      })[0];
    }
    
    console.log(`Designated CEO/Genel Müdür: ${ceo.firstName} ${ceo.lastName} (ID: ${ceo.id}, Title: ${ceo.title})`);
    
    // 3. Group employees by department and identify managers
    const departmentsMap: Record<string, typeof employees> = {};
    for (const emp of employees) {
      const deptName = emp.department || "Operasyon"; // fallback if null
      if (!departmentsMap[deptName]) {
        departmentsMap[deptName] = [];
      }
      departmentsMap[deptName].push(emp);
    }
    
    const departmentManagers: Record<string, string> = {}; // deptName -> employeeId
    
    for (const [deptName, deptEmployees] of Object.entries(departmentsMap)) {
      console.log(`  Dept: "${deptName}" has ${deptEmployees.length} employees.`);
      
      // Determine the manager for this department
      // A) Check if any employee has a manager-like title (Müdür, Direktör, Yönetici, Lider, Head, Manager, CFO, Executive, Supervisor)
      let deptManager = deptEmployees.find(e => {
        // Exclude CEO from being a department manager if there are other choices
        if (e.id === ceo.id && deptEmployees.length > 1) return false;
        const t = (e.title || "").toLowerCase();
        return t.includes("müdür") || t.includes("direktör") || t.includes("yönetici") || t.includes("lider") || 
               t.includes("head") || t.includes("manager") || t.includes("cfo") || t.includes("sorumlu");
      });
      
      // B) Fallback: Highest salary or earliest hireDate
      if (!deptManager) {
        deptManager = [...deptEmployees].sort((a, b) => {
          // highest salary first, if equal earliest hireDate first
          const sa = a.salary || 0;
          const sb = b.salary || 0;
          if (sb !== sa) return sb - sa;
          const da = a.hireDate ? a.hireDate.getTime() : Infinity;
          const db = b.hireDate ? b.hireDate.getTime() : Infinity;
          return da - db;
        })[0];
      }
      
      console.log(`    Designated Manager for "${deptName}": ${deptManager.firstName} ${deptManager.lastName} (ID: ${deptManager.id}, Title: ${deptManager.title})`);
      departmentManagers[deptName] = deptManager.id;
      
      // Make sure this department exists in the Department table
      const existingDept = await prisma.department.findUnique({
        where: {
          tenantId_name: {
            tenantId: tenant.id,
            name: deptName
          }
        }
      });
      
      if (!existingDept) {
        console.log(`    Creating Department record in Department table for: "${deptName}"`);
        await prisma.department.create({
          data: {
            tenantId: tenant.id,
            name: deptName,
            managerId: deptManager.id,
            isActive: true
          }
        });
      } else {
        console.log(`    Updating Department record in Department table for: "${deptName}" (Manager: ${deptManager.firstName} ${deptManager.lastName})`);
        await prisma.department.update({
          where: { id: existingDept.id },
          data: { managerId: deptManager.id }
        });
      }
    }
    
    // 4. Fill missing fields & Setup hierarchy for each employee
    for (const emp of employees) {
      const deptName = emp.department || "Operasyon";
      const deptManagerId = departmentManagers[deptName] || ceo.id;
      
      // Determine hierarchy variables
      let firstManagerId: string | null = null;
      let reportingManagerId: string | null = null;
      let leaveApprover1Id: string | null = null;
      let leaveApprover2Id: string | null = null;
      
      if (emp.id === ceo.id) {
        // CEO reports to nobody
        firstManagerId = null;
        reportingManagerId = null;
        leaveApprover1Id = null;
        leaveApprover2Id = null;
      } else if (emp.id === deptManagerId) {
        // Department managers report to the CEO
        firstManagerId = ceo.id;
        reportingManagerId = ceo.id;
        leaveApprover1Id = ceo.id;
        leaveApprover2Id = null;
      } else {
        // Regular employees report to the Department Manager
        firstManagerId = deptManagerId;
        reportingManagerId = deptManagerId;
        leaveApprover1Id = deptManagerId;
        leaveApprover2Id = ceo.id; // Second approver is CEO
      }
      
      // Fill missing personal and contract data
      const gender = guessGender(emp.firstName, emp.gender);
      
      const birthDate = emp.birthDate || new Date(
        1980 + Math.floor(Math.random() * 18), 
        Math.floor(Math.random() * 12), 
        Math.floor(1 + Math.random() * 28)
      );
      
      const hireDate = emp.hireDate || new Date(
        2020 + Math.floor(Math.random() * 5), 
        Math.floor(Math.random() * 12), 
        Math.floor(1 + Math.random() * 28)
      );
      
      const addressOptions = [
        "Kadıköy, İstanbul", "Çankaya, Ankara", "Konak, İzmir", "Nilüfer, Bursa", 
        "Muratpaşa, Antalya", "Beşiktaş, İstanbul", "Karşıyaka, İzmir", "Yenişehir, Mersin"
      ];
      const address = emp.address || addressOptions[Math.floor(Math.random() * addressOptions.length)];
      
      const bloodTypes = ["A Rh+", "A Rh-", "B Rh+", "B Rh-", "AB Rh+", "AB Rh-", "0 Rh+", "0 Rh-"];
      const bloodType = emp.bloodType || bloodTypes[Math.floor(Math.random() * bloodTypes.length)];
      
      const emergencyName = emp.emergencyName || generateEmergencyName(emp.lastName, gender);
      const emergencyPhone = emp.emergencyPhone || generatePhone();
      
      const educationLevels = ["Lisans", "Yüksek Lisans", "Önlisans"];
      const educationLevel = emp.educationLevel || educationLevels[Math.random() > 0.85 ? 1 : (Math.random() > 0.95 ? 2 : 0)];
      
      const salary = emp.salary || (45000 + Math.floor(Math.random() * 75) * 1000);
      
      const photoUrl = emp.photoUrl || `https://xsgames.co/randomusers/assets/avatars/${gender.toLowerCase()}/${Math.floor(Math.random() * 50)}.jpg`;
      
      // Update employee
      await prisma.employee.update({
        where: { id: emp.id },
        data: {
          phone: emp.phone || generatePhone(),
          nationalId: emp.nationalId || generateTCKN(),
          photoUrl: emp.photoUrl || photoUrl,
          gender: emp.gender || gender,
          birthDate: emp.birthDate || birthDate,
          address: emp.address || address,
          bloodType: emp.bloodType || bloodType,
          emergencyName: emp.emergencyName || emergencyName,
          emergencyPhone: emp.emergencyPhone || emergencyPhone,
          educationLevel: emp.educationLevel || educationLevel,
          hireDate: emp.hireDate || hireDate,
          seniorityDate: emp.seniorityDate || hireDate, // seniorityDate is hireDate if null
          contractType: emp.contractType || "FULL_TIME",
          salary: emp.salary || salary,
          iban: emp.iban || generateIBAN(),
          // Always overwrite hierarchy and leave approval IDs
          firstManagerId: firstManagerId,
          reportingManagerId: reportingManagerId,
          leaveApprover1Id: leaveApprover1Id,
          leaveApprover2Id: leaveApprover2Id
        }
      });
      
      // 5. Manage User account & Update Password
      let linkedUser = emp.user;
      
      if (!linkedUser) {
        // Check if there is an orphan user with the same email
        const existingUser = await prisma.user.findFirst({
          where: {
            OR: [
              { email: emp.email },
              { username: emp.email }
            ]
          }
        });
        
        if (existingUser) {
          console.log(`    Found existing user by email: ${emp.email}. Linking to employee.`);
          linkedUser = await prisma.user.update({
            where: { id: existingUser.id },
            data: {
              tenantId: tenant.id,
              isAlsoEmployee: true,
              passwordHash: passwordHash
            }
          });
          
          // Link Employee to this User
          await prisma.employee.update({
            where: { id: emp.id },
            data: { userId: linkedUser.id }
          });
        } else {
          console.log(`    Creating new User account for: ${emp.firstName} ${emp.lastName} (${emp.email})`);
          linkedUser = await prisma.user.create({
            data: {
              username: emp.email,
              email: emp.email,
              passwordHash: passwordHash,
              role: emp.id === ceo.id ? "COMPANY_ADMIN" : "EMPLOYEE",
              tenantId: tenant.id,
              firstName: emp.firstName,
              lastName: emp.lastName,
              isAlsoEmployee: true
            }
          });
          
          // Link Employee to this User
          await prisma.employee.update({
            where: { id: emp.id },
            data: { userId: linkedUser.id }
          });
        }
      } else {
        // User exists and is linked. Update password hash and other fields
        await prisma.user.update({
          where: { id: linkedUser.id },
          data: {
            passwordHash: passwordHash,
            tenantId: tenant.id,
            isAlsoEmployee: true
          }
        });
      }
    }
    
    console.log(`Tenant ${tenant.name} completed successfully.`);
  }
  
  // Make sure ALL users in the User table have their passwords set to Demo123!
  const allUsers = await prisma.user.findMany();
  console.log(`\nUpdating password for all ${allUsers.length} users in the database...`);
  await prisma.user.updateMany({
    data: { passwordHash: passwordHash }
  });
  
  console.log("All updates completed successfully!");
}

main()
  .catch(e => {
    console.error("Error during update:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
