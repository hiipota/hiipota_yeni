$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupDir = "backups\backup_$timestamp"
New-Item -ItemType Directory -Force -Path $backupDir

Write-Host "Yedekleme basliyor..." -ForegroundColor Cyan

# Kaynak kodlar ve onemli dosyalar
Copy-Item -Path "src", "prisma", "public", "scripts", "*.json", "*.js", "*.ts", ".env" -Destination $backupDir -Recurse -ErrorAction SilentlyContinue

# Veritabanı
if (Test-Path "prisma\dev.db") {
    Copy-Item -Path "prisma\dev.db" -Destination "$backupDir\database_backup.db"
    Write-Host "Veritabani yedeklendi." -ForegroundColor Green
}

Write-Host "Sistem tam yedegi basariyla olusturuldu: $backupDir" -ForegroundColor White
