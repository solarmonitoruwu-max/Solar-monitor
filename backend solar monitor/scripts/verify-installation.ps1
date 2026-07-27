param([switch]$Full)

. (Join-Path $PSScriptRoot "postgres-common.ps1")

function Invoke-Checked {
  param(
    [Parameter(Mandatory = $true)][string]$Executable,
    [Parameter(Mandatory = $true)][string[]]$Arguments,
    [Parameter(Mandatory = $true)][string]$Label
  )

  Write-Host "Verificando: $Label"
  & $Executable @Arguments
  if ($LASTEXITCODE -ne 0) {
    throw "$Label fallo con codigo $LASTEXITCODE."
  }
}

$backendRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
$envFile = Join-Path $backendRoot ".env"
if (-not (Test-Path -LiteralPath $envFile -PathType Leaf)) {
  throw "Falta la configuracion del backend: $envFile"
}

$node = (Get-Command "node" -ErrorAction Stop).Source
$npmCommand = Get-Command "npm.cmd" -ErrorAction SilentlyContinue
if (-not $npmCommand) { $npmCommand = Get-Command "npm" -ErrorAction Stop }
$npm = $npmCommand.Source

$null = Get-DatabaseUrl
$null = Find-PostgresTool -Name "psql"
$null = Find-PostgresTool -Name "pg_dump"
$null = Find-PostgresTool -Name "pg_restore"

$backupDirectory = [IO.Path]::GetFullPath((Get-ConfiguredBackupDirectory))
New-Item -ItemType Directory -Path $backupDirectory -Force | Out-Null
$writeProbe = Join-Path $backupDirectory ".solar-monitor-write-test-$PID.tmp"
try {
  Set-Content -LiteralPath $writeProbe -Encoding ascii -Value "ok"
  if (-not (Test-Path -LiteralPath $writeProbe -PathType Leaf)) {
    throw "No se pudo escribir en $backupDirectory."
  }
} finally {
  if (Test-Path -LiteralPath $writeProbe) {
    Remove-Item -LiteralPath $writeProbe -Force
  }
}

Push-Location $backendRoot
try {
  Invoke-Checked -Executable $npm -Arguments @("run", "lint") -Label "Sintaxis del backend"
  Invoke-Checked -Executable $npm -Arguments @("run", "prisma:status") -Label "Estado de migraciones"
  Invoke-Checked -Executable $npm -Arguments @("run", "validate:installation") -Label "Configuracion integral"
  if ($Full) {
    Invoke-Checked -Executable $npm -Arguments @("test") -Label "Pruebas automatizadas"
  }
} finally {
  Pop-Location
}

Write-Host "Instalacion verificada. Carpeta de respaldos: $backupDirectory"
