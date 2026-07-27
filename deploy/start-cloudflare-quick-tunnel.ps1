$ErrorActionPreference = "Stop"

$repoRoot = "C:\Users\Electricidad\Desktop\proyecto-solar-monitor"
$logsDir = Join-Path $repoRoot "logs"
$cloudflared = "C:\Program Files (x86)\cloudflared\cloudflared.exe"

if (-not (Test-Path -LiteralPath $cloudflared)) {
  throw "No se encontro cloudflared en $cloudflared"
}

New-Item -ItemType Directory -Path $logsDir -Force | Out-Null

Get-Process cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force

$out = Join-Path $logsDir "cloudflared.out.log"
$err = Join-Path $logsDir "cloudflared.err.log"
Remove-Item -LiteralPath $out, $err -ErrorAction SilentlyContinue

Start-Process `
  -FilePath $cloudflared `
  -ArgumentList "tunnel", "--url", "http://127.0.0.1:3000", "--no-autoupdate" `
  -WorkingDirectory $repoRoot `
  -RedirectStandardOutput $out `
  -RedirectStandardError $err

Start-Sleep -Seconds 12

$log = Get-Content -LiteralPath $err -Raw -ErrorAction SilentlyContinue
if ($log -match "https://[a-z0-9-]+\.trycloudflare\.com") {
  $url = $matches[0]
  Write-Host "Tunnel URL: $url"
  Write-Host "API URL: $url/api"
} else {
  Write-Host "No se pudo detectar la URL todavia. Revisa $err"
}
