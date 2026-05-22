$timestamp = Get-Date -Format "yyyyMMdd_HHmm"
$backupName = "project_backup_$timestamp.zip"
$backupPath = "backups\$backupName"
$tempDir = "backups\temp_backup_$timestamp"

# Geçici dizin oluştur
New-Item -ItemType Directory -Force -Path $tempDir | Out-Null

Write-Host "Dosyalar hazirlaniyor..." -ForegroundColor Cyan

# Gereksizleri dışlayarak dosyaları geçici dizine kopyala
$exclude = @("node_modules", ".next", ".git", "backups", "*.zip")
Get-ChildItem -Path . -Exclude $exclude | Copy-Item -Destination $tempDir -Recurse -ErrorAction SilentlyContinue

Write-Host "Sikistirma basliyor: $backupName ..." -ForegroundColor Cyan

# Geçici dizini ziple
Compress-Archive -Path "$tempDir\*" -DestinationPath $backupPath -Force

# Geçici dizini sil
Remove-Item -Path $tempDir -Recurse -Force

if (Test-Path $backupPath) {
    $fullPath = Resolve-Path $backupPath
    Write-Host "Yedek basariyla olusturuldu!" -ForegroundColor Green
    Write-Host "Dosya Yolu: $fullPath" -ForegroundColor White
} else {
    Write-Host "Yedekleme basarisiz oldu." -ForegroundColor Red
}
