# Hiipota — Tam proje yedegi (DB + uploads + kaynak kod)
# Disarida test icin: npm ci && npx prisma generate && npm run dev

param(
  [string]$OutputDir = "backups"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$stamp = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
$zipName = "Hiipota_Tam_Yedek_$stamp.zip"
$outDir = Join-Path $root $OutputDir
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$zipPath = Join-Path $outDir $zipName

Write-Host ">> SQLite WAL checkpoint..."
echo "PRAGMA wal_checkpoint(FULL);" | npx prisma db execute --stdin --schema prisma/schema.prisma 2>$null

Write-Host ">> DB istatistikleri..."
$statsJson = npx tsx scripts/_count_db.ts 2>$null | Select-Object -Last 1
$stats = $statsJson | ConvertFrom-Json

$manifest = [ordered]@{
  createdAt = (Get-Date).ToString("o")
  branch = (git rev-parse --abbrev-ref HEAD 2>$null)
  commit = (git rev-parse HEAD 2>$null)
  database = $stats
  notes = "Ornek personel ve tum modul verileri prisma/dev.db icinde. npm ci sonrasi npx prisma generate calistirin."
}
$manifestPath = Join-Path $root "BACKUP_MANIFEST.json"
$manifest | ConvertTo-Json -Depth 5 | Set-Content -Path $manifestPath -Encoding UTF8

Write-Host ">> Zip olusturuluyor: $zipPath"
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }

$exclude = @(
  "node_modules",
  ".next",
  ".git",
  "backups",
  "prisma/dev.db-shm",
  "prisma/dev.db-wal",
  "prisma/prisma/dev.db-shm",
  "prisma/prisma/dev.db-wal"
)

# Windows tar (bsdtar)
$tarArgs = @("-a", "-cf", $zipPath)
foreach ($ex in $exclude) {
  $tarArgs += "--exclude=$ex"
}
$tarArgs += "."

& tar @tarArgs
if ($LASTEXITCODE -ne 0) { throw "tar failed with exit code $LASTEXITCODE" }

Remove-Item $manifestPath -Force -ErrorAction SilentlyContinue

$sizeMb = [math]::Round((Get-Item $zipPath).Length / 1MB, 2)
Write-Host ">> TAMAM: $zipPath ($sizeMb MB)"
Write-Host ">> Personel: $($stats.employees) | Kullanici: $($stats.users) | Sirket: $($stats.tenants)"

# Zip icerigini dogrula
$listing = tar -tf $zipPath
$checks = @(
  "prisma/dev.db",
  "prisma/schema.prisma",
  "package.json",
  "src",
  ".env"
)
foreach ($c in $checks) {
  $found = $listing | Where-Object { $_ -like "$c*" } | Select-Object -First 1
  if ($found) { Write-Host "   OK  $c" } else { Write-Host "   EKSIK  $c" -ForegroundColor Red }
}

Write-Output $zipPath
