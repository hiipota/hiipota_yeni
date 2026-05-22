$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$workspaceDir = "c:\Users\SAO\.gemini\antigravity\playground\hidden-event"
$backupRoot = "c:\Users\SAO\.gemini\antigravity\playground\backups"

# Ensure backups directory exists
if (-not (Test-Path $backupRoot)) {
    New-Item -ItemType Directory -Path $backupRoot -Force | Out-Null
}

$tempDirName = "temp_backup_$timestamp"
$tempPath = Join-Path $backupRoot $tempDirName
New-Item -ItemType Directory -Path $tempPath -Force | Out-Null

Write-Host "Yedeklenecek dosyalar kopyalanıyor..." -ForegroundColor Cyan

# Copy all files and folders except node_modules, .next, backups, and large zip files
Get-ChildItem -Path $workspaceDir -Exclude "node_modules", ".next", "backups", "*.zip" | ForEach-Object {
    $dest = Join-Path $tempPath $_.Name
    Copy-Item -Path $_.FullName -Destination $dest -Recurse -Force -ErrorAction SilentlyContinue
}

# Also ensure we copy hidden/dot files (like .env, .gitignore, .eslintrc.json, etc.)
Get-ChildItem -Path $workspaceDir -Force | Where-Object { $_.Name -like ".*" -and $_.Name -ne "." -and $_.Name -ne ".." -and $_.Name -ne ".git" } | ForEach-Object {
    $dest = Join-Path $tempPath $_.Name
    Copy-Item -Path $_.FullName -Destination $dest -Force -ErrorAction SilentlyContinue
}

Write-Host "Arşiv oluşturuluyor..." -ForegroundColor Cyan
$zipPath = Join-Path $backupRoot "hidden_event_backup_$timestamp.zip"
Compress-Archive -Path "$tempPath\*" -DestinationPath $zipPath -Force

Write-Host "Geçici dosyalar temizleniyor..." -ForegroundColor Cyan
Remove-Item -Path $tempPath -Recurse -Force

Write-Host "`nYedekleme başarıyla tamamlandı!" -ForegroundColor Green
Write-Host "Yedek Dosyası Yolu: $zipPath" -ForegroundColor White
