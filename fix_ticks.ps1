$wpFile = 'src/components/WidgetModalPanels.tsx'
$wpContent = Get-Content $wpFile -Raw -Encoding UTF8

$old1 = '"https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=~"'
$new1 = '"https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=${startEnc}${waypoints}~${endEnc}"'
$new1 = $new1.Replace('"', '`')

$old2 = '"https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=~~"'
$new2 = '"https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=${startEnc}~${viaStr}${waypoints}~${endEnc}"'
$new2 = $new2.Replace('"', '`')

$wpContent = $wpContent.Replace($old1, $new1)
$wpContent = $wpContent.Replace($old2, $new2)

Set-Content -Path $wpFile -Value $wpContent -Encoding UTF8
Write-Host 'BACKTICKS_FIXED'
