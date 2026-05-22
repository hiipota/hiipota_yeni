-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_LeaveRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tenantId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "leaveTypeId" TEXT NOT NULL,
    "leaveTypeCode" TEXT NOT NULL,
    "startDate" DATETIME NOT NULL,
    "endDate" DATETIME NOT NULL,
    "workingDays" REAL NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "reason" TEXT,
    "rejectionReason" TEXT,
    "overrideReason" TEXT,
    "overrideById" TEXT,
    "isOverride" BOOLEAN NOT NULL DEFAULT false,
    "backupEmployeeId" TEXT,
    "isHalfDay" BOOLEAN NOT NULL DEFAULT false,
    "halfDaySlot" TEXT,
    "isHourly" BOOLEAN NOT NULL DEFAULT false,
    "startTime" TEXT,
    "endTime" TEXT,
    "emergencyContact" TEXT,
    "emergencyPhone" TEXT,
    "smartSuggestion" TEXT,
    "conflictInfo" TEXT,
    "isSignedFormReceived" BOOLEAN NOT NULL DEFAULT false,
    "signedFormUrl" TEXT,
    "signedFormReceivedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "cancellation_reason" TEXT,
    "cancelled_at" DATETIME,
    "cancelled_by" TEXT,
    "is_cancel_form_received" BOOLEAN NOT NULL DEFAULT false,
    "cancel_form_received_at" DATETIME,
    CONSTRAINT "LeaveRequest_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "LeaveRequest_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "LeaveRequest_leaveTypeId_fkey" FOREIGN KEY ("leaveTypeId") REFERENCES "LeaveType" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "LeaveRequest_cancelled_by_fkey" FOREIGN KEY ("cancelled_by") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_LeaveRequest" ("backupEmployeeId", "cancellation_reason", "cancelled_at", "cancelled_by", "conflictInfo", "createdAt", "emergencyContact", "emergencyPhone", "employeeId", "endDate", "endTime", "halfDaySlot", "id", "isHalfDay", "isHourly", "isOverride", "isSignedFormReceived", "leaveTypeCode", "leaveTypeId", "overrideById", "overrideReason", "reason", "rejectionReason", "signedFormReceivedAt", "signedFormUrl", "smartSuggestion", "startDate", "startTime", "status", "tenantId", "updatedAt", "workingDays") SELECT "backupEmployeeId", "cancellation_reason", "cancelled_at", "cancelled_by", "conflictInfo", "createdAt", "emergencyContact", "emergencyPhone", "employeeId", "endDate", "endTime", "halfDaySlot", "id", "isHalfDay", "isHourly", "isOverride", "isSignedFormReceived", "leaveTypeCode", "leaveTypeId", "overrideById", "overrideReason", "reason", "rejectionReason", "signedFormReceivedAt", "signedFormUrl", "smartSuggestion", "startDate", "startTime", "status", "tenantId", "updatedAt", "workingDays" FROM "LeaveRequest";
DROP TABLE "LeaveRequest";
ALTER TABLE "new_LeaveRequest" RENAME TO "LeaveRequest";
CREATE INDEX "LeaveRequest_tenantId_idx" ON "LeaveRequest"("tenantId");
CREATE INDEX "LeaveRequest_employeeId_idx" ON "LeaveRequest"("employeeId");
CREATE INDEX "LeaveRequest_status_idx" ON "LeaveRequest"("status");
CREATE INDEX "LeaveRequest_startDate_endDate_idx" ON "LeaveRequest"("startDate", "endDate");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
