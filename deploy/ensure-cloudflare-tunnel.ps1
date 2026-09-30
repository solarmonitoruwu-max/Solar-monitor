param(
  [int]$HealthTimeoutSeconds = 10
)

$ErrorActionPreference = "Stop"

$repoRoot = "C:\Users\Electricidad\Desktop\proyecto-solar-monitor"
$backendRoot = Join-Path $repoRoot "backend solar monitor"
$frontendRoot = Join-Path $repoRoot "solarmonitor Fronted"
$logsDir = Join-Path $repoRoot "logs"
$cloudflared = "C:\Program Files (x86)\cloudflared\cloudflared.exe"
$node = "C:\Program Files\nodejs\node.exe"
$vercel = "C:\Users\Electricidad\AppData\Roaming\npm\vercel.cmd"
$cloudflareLog = Join-Path $logsDir "cloudflared.err.log"
$backendHealth = "http://127.0.0.1:3000/api/health"
$backendEnv = Join-Path $backendRoot ".env"

function Test-Url {
  param([Parameter(Mandatory = $true)][string]$Url)
  try {
    $response = Invoke-RestMethod -Uri $Url -TimeoutSec $HealthTimeoutSeconds
    return $response.status -eq "ok"
  } catch {
    return $false
  }
}

function Test-UrlWithRetries {
  param(
    [Parameter(Mandatory = $true)][string]$Url,
    [int]$Attempts = 3,
    [int]$DelaySeconds = 5
  )

  for ($attempt = 1; $attempt -le $Attempts; $attempt++) {
    if (Test-Url -Url $Url) {
      return $true
    }
    if ($attempt -lt $Attempts) {
      Start-Sleep -Seconds $DelaySeconds
    }
  }

  return $false
}

function Get-TunnelUrl {
  if (-not (Test-Path -LiteralPath $cloudflareLog)) { return $null }
  $log = Get-Content -LiteralPath $cloudflareLog -Raw -ErrorAction SilentlyContinue
  $matches = [regex]::Matches($log, "https://[a-z0-9-]+\.trycloudflare\.com")
  if ($matches.Count -eq 0) { return $null }
  return $matches[$matches.Count - 1].Value
}

function Set-PublicApiUrl {
  param([Parameter(Mandatory = $true)][string]$Url)

  if (-not (Test-Path -LiteralPath $backendEnv)) {
    throw "No se encontro el archivo .env del backend: $backendEnv"
  }

  $envContent = Get-Content -LiteralPath $backendEnv -Raw
  $nextLine = "PUBLIC_API_URL=`"$Url`""
  if ($envContent -match "(?m)^PUBLIC_API_URL=") {
    $updated = [regex]::Replace($envContent, "(?m)^PUBLIC_API_URL=.*$", $nextLine)
  } else {
    $updated = $envContent.TrimEnd() + [Environment]::NewLine + $nextLine + [Environment]::NewLine
  }

  if ($updated -ne $envContent) {
    Set-Content -LiteralPath $backendEnv -Value $updated -NoNewline
    return $true
  }

  return $false
}

function Restart-Backend {
  Get-CimInstance Win32_Process |
    Where-Object { $_.Name -eq "node.exe" -and $_.CommandLine -like "*src\server.js*" } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force }

  Start-Sleep -Seconds 2
  Start-Process -FilePath $node -ArgumentList "src\server.js" -WorkingDirectory $backendRoot -WindowStyle Hidden
  Start-Sleep -Seconds 8
}

New-Item -ItemType Directory -Path $logsDir -Force | Out-Null

if (-not (Test-Url -Url $backendHealth)) {
  Get-NetTCPConnection -State Listen -LocalPort 3000 -ErrorAction SilentlyContinue |
    ForEach-Object {
      $process = Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue
      if ($process -and $process.ProcessName -eq "node") {
        Stop-Process -Id $process.Id -Force
      }
    }

  Start-Process -FilePath $node -ArgumentList "src\server.js" -WorkingDirectory $backendRoot -WindowStyle Hidden
  Start-Sleep -Seconds 8
}

$currentTunnel = Get-TunnelUrl
if ($currentTunnel -and (Get-Process cloudflared -ErrorAction SilentlyContinue) -and (Test-UrlWithRetries -Url "$currentTunnel/api/health")) {
  if (Set-PublicApiUrl -Url $currentTunnel) {
    Restart-Backend
  }
  Write-Host "Tunnel OK: $currentTunnel"
  exit 0
}

Get-Process cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force
Remove-Item -LiteralPath $cloudflareLog -ErrorAction SilentlyContinue

Start-Process `
  -FilePath $cloudflared `
  -ArgumentList "tunnel", "--url", "http://127.0.0.1:3000", "--no-autoupdate" `
  -WorkingDirectory $repoRoot `
  -RedirectStandardError $cloudflareLog `
  -RedirectStandardOutput (Join-Path $logsDir "cloudflared.out.log")

Start-Sleep -Seconds 15

$newTunnel = Get-TunnelUrl
if (-not $newTunnel) {
  throw "No se pudo detectar la URL nueva de Cloudflare Tunnel."
}

$isTunnelHealthy = $false
for ($attempt = 1; $attempt -le 12; $attempt++) {
  if (Test-Url -Url "$newTunnel/api/health") {
    $isTunnelHealthy = $true
    break
  }
  Start-Sleep -Seconds 5
}

if (-not $isTunnelHealthy) {
  throw "El tunnel nuevo no responde: $newTunnel"
}

if (Set-PublicApiUrl -Url $newTunnel) {
  Restart-Backend
  if (-not (Test-Url -Url "$newTunnel/api/health")) {
    throw "El backend reiniciado no responde por el tunnel nuevo: $newTunnel"
  }
}

$apiUrl = "$newTunnel/api"
$env:Path = "C:\Program Files\nodejs;C:\Users\Electricidad\AppData\Roaming\npm;$env:Path"
Push-Location $frontendRoot
try {
  & $vercel env add VITE_API_URL production --value $apiUrl --yes --force --scope alexanders-projects-69385456 --project solar-monitor --no-sensitive
  if ($LASTEXITCODE -ne 0) { throw "No se pudo actualizar VITE_API_URL en Vercel." }

  & $vercel --prod --yes --scope alexanders-projects-69385456 --project solar-monitor --build-env "VITE_API_URL=$apiUrl" --env "VITE_API_URL=$apiUrl"
  if ($LASTEXITCODE -ne 0) { throw "No se pudo desplegar Vercel con el tunnel nuevo." }
} finally {
  Pop-Location
}

Write-Host "Tunnel actualizado: $newTunnel"
