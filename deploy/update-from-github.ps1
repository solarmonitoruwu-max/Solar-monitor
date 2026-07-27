$ErrorActionPreference = "Stop"

$repoRoot = "C:\Users\Electricidad\Desktop\proyecto-solar-monitor"
$backendRoot = Join-Path $repoRoot "backend solar monitor"
$frontendRoot = Join-Path $repoRoot "solarmonitor Fronted"
$backupDir = "C:\SolarMonitor\backups"
$npm = "C:\Program Files\nodejs\npm.cmd"

$env:Path = "C:\Program Files\nodejs;C:\Program Files\Git\cmd;C:\Program Files\PostgreSQL\17\bin;$env:Path"

Push-Location $backendRoot
try {
  powershell -NoProfile -ExecutionPolicy Bypass -File ".\scripts\backup-database.ps1" -OutputDirectory $backupDir -RetentionDays 30
  if ($LASTEXITCODE -ne 0) { throw "No se pudo crear respaldo antes de actualizar." }
} finally {
  Pop-Location
}

Push-Location $repoRoot
try {
  git fetch origin
  if ($LASTEXITCODE -ne 0) { throw "git fetch fallo." }
  git pull --ff-only origin main
  if ($LASTEXITCODE -ne 0) { throw "git pull --ff-only fallo. Revisa cambios locales antes de continuar." }
} finally {
  Pop-Location
}

Push-Location $backendRoot
try {
  & $npm install
  if ($LASTEXITCODE -ne 0) { throw "npm install backend fallo." }
  & $npm run prisma:deploy
  if ($LASTEXITCODE -ne 0) { throw "migraciones backend fallaron." }
  & $npm run prisma:seed
  if ($LASTEXITCODE -ne 0) { throw "seed backend fallo." }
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

Restart-Service -Name "SolarMonitorBackend" -ErrorAction Stop
Restart-Service -Name "SolarMonitorCaddy" -ErrorAction Stop

Write-Host "Actualizacion completada con respaldo previo."
