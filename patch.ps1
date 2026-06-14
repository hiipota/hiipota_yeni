$path = "c:\Users\SAO\.gemini\antigravity\playground\hidden-event\src\app\api\admin\tenant-settings\route.ts"
$content = Get-Content -Path $path -Raw
$target = "  const { searchParams } = new URL(req.url);`r`n  const targetTenantId = (session.user.role === `"SUPER_ADMIN`" && searchParams.get(`"tenantId`")) `r`n    ? searchParams.get(`"tenantId`") `r`n    : session.user.tenantId;`r`n`r`n  if (!targetTenantId) {`r`n    return NextResponse.json({ error: `"Tenant ID bulunamadý`" }, { status: 400 });`r`n  }"
$replacement = "  const { searchParams } = new URL(req.url);`r`n  const applyAll = searchParams.get(`"applyAll`") === `"true`" && session.user.role === `"SUPER_ADMIN`";`r`n`r`n  const targetTenantId = (session.user.role === `"SUPER_ADMIN`" && searchParams.get(`"tenantId`")) `r`n    ? searchParams.get(`"tenantId`") `r`n    : session.user.tenantId;`r`n`r`n  if (!targetTenantId && !applyAll) {`r`n    return NextResponse.json({ error: `"Tenant ID bulunamadý`" }, { status: 400 });`r`n  }"
$content = $content.Replace($target, $replacement)
Set-Content -Path $path -Value $content
