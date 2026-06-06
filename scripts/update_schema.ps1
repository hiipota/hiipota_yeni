$path = Resolve-Path "prisma/schema.prisma"
$content = [System.IO.File]::ReadAllText($path)

# Tenant guncellemesi
$oldTenant = "(?ms)marketplaceLogs\s+MarketplaceLog\[\]\s*\r?\n\s*\r?\n\s*@@index\(\[slug\]\)\r?\n}"
$newTenant = "marketplaceLogs          MarketplaceLog[]`r`n  exams                    Exam[]`r`n  examLinks                ExamLink[]`r`n  examResults              ExamResult[]`r`n  modulePermissions        ModulePermission[]`r`n`r`n  @@index([slug])`r`n}"
$content = [System.Text.RegularExpressions.Regex]::Replace($content, $oldTenant, $newTenant)

# User guncellemesi
$oldUser = "(?ms)marketplaceLogs\s+MarketplaceLog\[\]\s+@relation\(\`"MarketplaceLogUser\`"\)\s*\r?\n\s*\r?\n\s*@@index\(\[tenantId\]\)\r?\n}"
$newUser = "marketplaceLogs          MarketplaceLog[]          @relation(\`"MarketplaceLogUser\`")`r`n  modulePermissions        ModulePermission[]`r`n`r`n  @@index([tenantId])`r`n}"
$content = [System.Text.RegularExpressions.Regex]::Replace($content, $oldUser, $newUser)

# Yeni modelleri ekleme
$newModels = @"

// ==========================================
// EXAMS MODULE MODELS
// ==========================================

model Exam {
  id          String         @id @default(cuid())
  tenantId    String
  title       String
  type        String         // ENGLISH, GERMAN, GENERAL_KNOWLEDGE, GENERAL_ABILITY
  maxDuration Int            @default(50)
  maxScore    Int            @default(100)
  isActive    Boolean        @default(true)
  createdAt   DateTime       @default(now())
  updatedAt   DateTime       @updatedAt
  
  tenant      Tenant         @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  questions   ExamQuestion[]
  links       ExamLink[]
  results     ExamResult[]

  @@index([tenantId])
}

model ExamQuestion {
  id             String       @id @default(cuid())
  examId         String
  questionText   String
  paragraphText  String?
  optionA        String
  optionB        String
  optionC        String
  optionD        String
  optionE        String
  correctOption  String       // A, B, C, D, E
  difficulty     String       // EASY, MEDIUM, HARD
  orderNo        Int
  createdAt      DateTime     @default(now())
  updatedAt      DateTime     @updatedAt

  exam           Exam         @relation(fields: [examId], references: [id], onDelete: Cascade)
  answers        ExamAnswer[]

  @@index([examId])
}

model ExamLink {
  id             String      @id @default(cuid())
  tenantId       String
  examId         String
  token          String      @unique
  candidateName  String
  candidateEmail String
  purpose        String      // RECRUITMENT, INTERNAL_ASSESSMENT, ELECTIVE_TEST
  isUsed         Boolean     @default(false)
  expiresAt      DateTime
  createdAt      DateTime    @default(now())
  usedAt         DateTime?
  ipAddress      String?
  userAgent      String?

  tenant         Tenant      @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  exam           Exam        @relation(fields: [examId], references: [id], onDelete: Cascade)
  result         ExamResult?

  @@index([tenantId])
  @@index([examId])
}

model ExamResult {
  id              String            @id @default(cuid())
  tenantId        String
  examId          String
  linkId          String            @unique
  candidateName   String
  candidateEmail  String
  correctCount    Int
  wrongCount      Int
  emptyCount      Int
  score           Float
  durationMinutes Float
  trustScore      Float             @default(100.0)
  aiAnalysis      String?
  createdAt       DateTime          @default(now())

  tenant          Tenant            @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  exam            Exam              @relation(fields: [examId], references: [id], onDelete: Cascade)
  link            ExamLink          @relation(fields: [linkId], references: [id], onDelete: Cascade)
  answers         ExamAnswer[]
  logs            ExamLog[]
  securityLogs    ExamSecurityLog[]

  @@index([tenantId])
  @@index([examId])
}

model ExamAnswer {
  id                String       @id @default(cuid())
  resultId          String
  questionId        String
  selectedOption    String?      // A, B, C, D, E veya null
  isCorrect         Boolean
  timeSpentSeconds  Int          @default(0)

  result            ExamResult   @relation(fields: [resultId], references: [id], onDelete: Cascade)
  question          ExamQuestion @relation(fields: [questionId], references: [id], onDelete: Cascade)

  @@index([resultId])
  @@index([questionId])
}

model ExamLog {
  id        String     @id @default(cuid())
  resultId  String
  logType   String     // MOUSE_MOVE, IDLE, FAST_ANSWER, BENCHMARK_ANOMALY
  details   String
  createdAt DateTime   @default(now())

  result    ExamResult @relation(fields: [resultId], references: [id], onDelete: Cascade)

  @@index([resultId])
}

model ExamSecurityLog {
  id            String     @id @default(cuid())
  resultId      String
  violationType String     // TAB_CHANGE, FULLSCREEN_EXIT, COPY, PASTE, RIGHT_CLICK, DEV_TOOLS, PRINT_SCREEN
  warningNumber Int?
  details       String
  createdAt     DateTime   @default(now())

  result        ExamResult @relation(fields: [resultId], references: [id], onDelete: Cascade)

  @@index([resultId])
}

model ModulePermission {
  id        String   @id @default(cuid())
  tenantId  String
  userId    String
  module    String   // EXAMS
  role      String   // MANAGER
  createdAt DateTime @default(now())

  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([tenantId, userId, module])
  @@index([tenantId])
  @@index([userId])
}
"@

$content = $content + "`r`n" + $newModels
[System.IO.File]::WriteAllText($path, $content, (New-Object System.Text.UTF8Encoding($false)))

