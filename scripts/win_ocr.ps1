
param([string]$ImagePath)

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asb = [System.Reflection.Assembly]::LoadWithPartialName("System.Runtime.WindowsRuntime")

# Windows OCR API'lerine erişim
[void][Windows.Media.Ocr.OcrEngine, Windows.Media.Ocr, ContentType=WindowsRuntime]
[void][Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType=WindowsRuntime]
[void][Windows.Storage.StorageFile, Windows.Storage, ContentType=WindowsRuntime]

async function Get-OCRText {
    param($path)
    $file = [Windows.Storage.StorageFile]::GetFileFromPathAsync($path).GetAwaiter().GetResult()
    $stream = $file.OpenAsync([Windows.Storage.FileAccessMode]::Read).GetAwaiter().GetResult()
    $decoder = [Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream).GetAwaiter().GetResult()
    $bitmap = $decoder.GetSoftwareBitmapAsync().GetAwaiter().GetResult()
    
    $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
    $result = $engine.RecognizeAsync($bitmap).GetAwaiter().GetResult()
    
    return $result.Lines | ForEach-Object { $_.Text }
}

try {
    $absPath = Resolve-Path $ImagePath
    Get-OCRText -path $absPath
} catch {
    Write-Error $_.Exception.Message
    exit 1
}
