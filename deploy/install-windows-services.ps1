$ErrorActionPreference = "Stop"

$repoRoot = "C:\Users\Electricidad\Desktop\proyecto-solar-monitor"
$backendRoot = Join-Path $repoRoot "backend solar monitor"
$frontendRoot = Join-Path $repoRoot "solarmonitor Fronted"
$backupDir = "C:\SolarMonitor\backups"
$logsDir = Join-Path $repoRoot "logs"
$node = "C:\Program Files\nodejs\node.exe"
$npm = "C:\Program Files\nodejs\npm.cmd"
$nssm = "C:\Users\Electricidad\AppData\Local\Microsoft\WinGet\Packages\NSSM.NSSM_Microsoft.Winget.Source_8wekyb3d8bbwe\nssm-2.24-101-g897c7ad\win64\nssm.exe"
$caddy = "C:\Users\Electricidad\AppData\Local\Microsoft\WinGet\Packages\CaddyServer.Caddy_Microsoft.Winget.Source_8wekyb3d8bbwe\caddy.exe"
$caddyfile = Join-Path $repoRoot "deploy\Caddyfile"

function Assert-Admin {
  $identity = [Security.Principal.WindowsIdentity]::GetCurrent()
  $principal = New-Object Security.Principal.WindowsPrincipal($identity)
  if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    throw "Ejecuta este script en PowerShell como administrador."
  }
}

function Assert-File {
  param([Parameter(Mandatory = $true)][string]$Path)
  if (-not (Test-Path -LiteralPath $Path)) {
    throw "No se encontro: $Path"
  }
}

function Ensure-NssmService {
  param(
    [Parameter(Mandatory = $true)][string]$Name,
    [Parameter(Mandatory = $true)][string]$Application,
    [Parameter(Mandatory = $true)][string]$Arguments,
    [Parameter(Mandatory = $true)][string]$Directory
  )

  $service = Get-Service -Name $Name -ErrorAction SilentlyContinue
  if (-not $service) {
    & $nssm install $Name $Application $Arguments
    if ($LASTEXITCODE -ne 0) { throw "No se pudo instalar el servicio $Name." }
  }

  & $nssm set $Name AppApplication $Application | Out-Null
  & $nssm set $Name AppParameters $Arguments | Out-Null
  & $nssm set $Name AppDirectory $Directory | Out-Null
  & $nssm set $Name Start SERVICE_AUTO_START | Out-Null
  & $nssm set $Name AppStdout (Join-Path $logsDir "$Name.out.log") | Out-Null
  & $nssm set $Name AppStderr (Join-Path $logsDir "$Name.err.log") | Out-Null
  & $nssm set $Name AppRotateFiles 1 | Out-Null
  & $nssm set $Name AppRotateBytes 10485760 | Out-Null
}

function Stop-TemporaryListener {
  param([Parameter(Mandatory = $true)][int[]]$Ports)

  Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
    Where-Object { $_.LocalPort -in $Ports } |
    ForEach-Object {
      $process = Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue
      if ($process -and $process.ProcessName -in @("node", "caddy")) {
        Stop-Process -Id $process.Id -Force
      }
    }
}

Assert-Admin
Assert-File $node
Assert-File $npm
Assert-File $nssm
Assert-File $caddy
Assert-File $caddyfile

New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
New-Item -ItemType Directory -Path $logsDir -Force | Out-Null
Stop-TemporaryListener -Ports @(80, 3000)

$env:Path = "C:\Program Files\nodejs;C:\Program Files\Git\cmd;C:\Program Files\PostgreSQL\17\bin;$env:Path"

Push-Location $backendRoot
try {
  & $npm install
  if ($LASTEXITCODE -ne 0) { throw "npm install backend fallo." }
  & $npm run prisma:deploy
  if ($LASTEXITCODE -ne 0) { throw "migraciones backend fallaron." }
  & $npm run prisma:seed
  if ($LASTEXITCODE -ne 0) { throw "seed backend fallo." }
  powershell -NoProfile -ExecutionPolicy Bypass -File ".\scripts\backup-database.ps1" -OutputDirectory $backupDir -RetentionDays 30
  if ($LASTEXITCODE -ne 0) { throw "respaldo inicial fallo." }
} finally {
  Pop-Location
}

Push-Location $frontendRoot
try {
  & $npm install
  if ($LASTEXITCODE -ne 0) { throw "npm install frontend fallo." }
  & $npm run build
  if ($LASTEXITCODE -ne 0) { throw "build frontend fallo." }
} finally {
  Pop-Location
}

Ensure-NssmService `
  -Name "SolarMonitorBackend" `
  -Application $node `
  -Arguments "src\server.js" `
  -Directory $backendRoot

Ensure-NssmService `
  -Name "SolarMonitorCaddy" `
  -Application $caddy `
  -Arguments "run --config `"$caddyfile`" --adapter caddyfile" `
  -Directory $repoRoot

powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $backendRoot "scripts\register-backup-task.ps1") -BackupDirectory $backupDir -RetentionDays 30

if (-not (Get-NetFirewallRule -DisplayName "SolarMonitor HTTP 80" -ErrorAction SilentlyContinue)) {
  New-NetFirewallRule -DisplayName "SolarMonitor HTTP 80" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 80 -Profile Private | Out-Null
}

Restart-Service -Name "postgresql-x64-17" -ErrorAction Stop
Restart-Service -Name "SolarMonitorBackend" -ErrorAction Stop
Restart-Service -Name "SolarMonitorCaddy" -ErrorAction Stop

Write-Host "Servicios instalados y arrancados:"
Get-Service postgresql-x64-17, SolarMonitorBackend, SolarMonitorCaddy, Tailscale -ErrorAction SilentlyContinue |
  Select-Object Name, Status, StartType |
  Format-Table -AutoSize

Write-Host ""
Write-Host "App local: http://127.0.0.1"
Write-Host "API health: http://127.0.0.1/api/health"
Write-Host "Respaldos: $backupDir"
