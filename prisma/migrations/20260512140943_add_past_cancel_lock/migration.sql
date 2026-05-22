-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_LeaveConfig" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tenantId" TEXT NOT NULL,
    "workOnSaturday" BOOLEAN NOT NULL DEFAULT false,
    "maxTeamAbsencePercent" INTEGER NOT NULL DEFAULT 30,
    "backupRequired" BOOLEAN NOT NULL DEFAULT false,
    "allowEmployeeBackupSuggest" BOOLEAN NOT NULL DEFAULT true,
    "notifyBackupBeforeApproval" BOOLEAN NOT NULL DEFAULT true,
    "emailApprovalEnabled" BOOLEAN NOT NULL DEFAULT true,
    "approvalExpiryHours" INTEGER NOT NULL DEFAULT 48,
    "allowPastLeaveCancellation" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "LeaveConfig_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_LeaveConfig" ("allowEmployeeBackupSuggest", "approvalExpiryHours", "backupRequired", "createdAt", "emailApprovalEnabled", "id", "maxTeamAbsencePercent", "notifyBackupBeforeApproval", "tenantId", "updatedAt", "workOnSaturday") SELECT "allowEmployeeBackupSuggest", "approvalExpiryHours", "backupRequired", "createdAt", "emailApprovalEnabled", "id", "maxTeamAbsencePercent", "notifyBackupBeforeApproval", "tenantId", "updatedAt", "workOnSaturday" FROM "LeaveConfig";
DROP TABLE "LeaveConfig";
ALTER TABLE "new_LeaveConfig" RENAME TO "LeaveConfig";
CREATE UNIQUE INDEX "LeaveConfig_tenantId_key" ON "LeaveConfig"("tenantId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
