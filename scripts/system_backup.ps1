$timestamp = Get-Date -Format "yyyyMMdd_HHmm"
$backupName = "Hiipota_Full_Backup_$timestamp.zip"
$backupDir = "backups"
$backupPath = "$backupDir\$backupName"
$tempDir = "$backupDir\temp_backup_$timestamp"

if (-not (Test-Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir | Out-Null
}

# Geçici çalışma dizini oluştur
New-Item -ItemType Directory -Force -Path $tempDir | Out-Null

Write-Host "--- Hiipota Sistem Yedekleme Baslatildi ---" -ForegroundColor Yellow
Write-Host "Dosyalar hazirlaniyor..." -ForegroundColor Cyan

# Kopyalanacak öğeler (Açıkça belirtiyoruz)
$includeItems = @(
    "src",
    "prisma",
    "public",
    "scripts",
    "uploads",
    "package.json",
    "package-lock.json",
    "next.config.ts",
    "tailwind.config.ts",
    "tsconfig.json",
    "postcss.config.mjs",
    ".env",
    ".gitignore",
    "README.md",
    "STANDARDS.md"
)

foreach ($item in $includeItems) {
    if (Test-Path $item) {
        Copy-Item -Path $item -Destination $tempDir -Recurse -Force -ErrorAction SilentlyContinue
        Write-Host "Kopyalandı: $item" -ForegroundColor Gray
    }
}

Write-Host "Sikistirma islemi yapiliyor: $backupName ..." -ForegroundColor Cyan

# Zipleme işlemi
try {
    Compress-Archive -Path "$tempDir\*" -DestinationPath $backupPath -Force
    Write-Host "Sikistirma tamamlandi." -ForegroundColor Green
} catch {
    Write-Host "Sikistirma sirasinda hata olustu: $_" -ForegroundColor Red
}

# Geçici dizini temizle
Remove-Item -Path $tempDir -Recurse -Force

if (Test-Path $backupPath) {
    $size = (Get-Item $backupPath).Length / 1MB
    $fullPath = (Get-Item $backupPath).FullName
    Write-Host "`nYedekleme Basariyla Tamamlandi!" -ForegroundColor Green
    Write-Host "Dosya: $backupName" -ForegroundColor White
    Write-Host "Boyut: $('{0:N2}' -f $size) MB" -ForegroundColor White
    Write-Host "Konum: $fullPath" -ForegroundColor White
} else {
    Write-Host "Yedekleme basarisiz oldu!" -ForegroundColor Red
}
