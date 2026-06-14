$oldStr = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('ICAgIGNvbnN0IHN0YXJ0RW5jID0gZW5jb2RlVVJJQ29tcG9uZW50KHNlbGVjdGVkU3RhcnQgKyAiLCBJc3RhbmJ1bCIpOwogICAgY29uc3QgZW5kRW5jID0gZW5jb2RlVVJJQ29tcG9uZW50KHNlbGVjdGVkRW5kICsgIiwgSXN0YW5idWwiKTs='))
$newStr = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('ICAgIGNvbnN0IHN0YXJ0RW5jID0gZ2V0WWFuZGV4TG9jKHNlbGVjdGVkU3RhcnQpOwogICAgY29uc3QgZW5kRW5jID0gZ2V0WWFuZGV4TG9jKHNlbGVjdGVkRW5kKTs='))
$f = 'src/components/WidgetModalPanels.tsx'
$content = Get-Content $f -Raw -Encoding UTF8
$content = $content.Replace($oldStr, $newStr)
Set-Content -Path $f -Value $content -Encoding UTF8
Write-Host 'Done!'
