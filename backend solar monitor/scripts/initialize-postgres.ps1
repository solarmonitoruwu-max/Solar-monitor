[CmdletBinding(SupportsShouldProcess = $true)]
param(
  [ValidatePattern('^[A-Za-z][A-Za-z0-9_]{0,62}$')]
  [string]$DatabaseName = "solar_monitor",

  [ValidatePattern('^[A-Za-z][A-Za-z0-9_]{0,62}$')]
  [string]$ApplicationUser = "solar_monitor_app",

  [string]$DatabaseHost = "127.0.0.1",
  [ValidateRange(1, 65535)][int]$DatabasePort = 5432,
  [string]$PostgresAdminUser = "postgres",
  [Security.SecureString]$PostgresAdminPassword,
  [Parameter(Mandatory = $true)][Security.SecureString]$ApplicationPassword
)

. (Join-Path $PSScriptRoot "postgres-common.ps1")

Assert-PostgresIdentifier -Value $DatabaseName -Label "DatabaseName"
Assert-PostgresIdentifier -Value $ApplicationUser -Label "ApplicationUser"

if (-not $PostgresAdminPassword) {
  $PostgresAdminPassword = Read-Host "Contrasena del usuario PostgreSQL $PostgresAdminUser" -AsSecureString
}

$psql = Find-PostgresTool -Name "psql"
$sqlFile = Join-Path $PSScriptRoot "sql\initialize-production-database.sql"
if (-not (Test-Path -LiteralPath $sqlFile -PathType Leaf)) {
  throw "No se encontro el SQL de inicializacion: $sqlFile"
}

$adminPasswordPlain = ConvertFrom-SecureValue -SecureValue $PostgresAdminPassword
$applicationPasswordPlain = ConvertFrom-SecureValue -SecureValue $ApplicationPassword
$previousPgPassword = [Environment]::GetEnvironmentVariable("PGPASSWORD", "Process")
$previousApplicationPassword = [Environment]::GetEnvironmentVariable("SOLAR_MONITOR_APP_PASSWORD", "Process")

try {
  [Environment]::SetEnvironmentVariable("PGPASSWORD", $adminPasswordPlain, "Process")
  [Environment]::SetEnvironmentVariable("SOLAR_MONITOR_APP_PASSWORD", $applicationPasswordPlain, "Process")

  if ($PSCmdlet.ShouldProcess(
    "$DatabaseHost`:$DatabasePort/$DatabaseName",
    "Crear o actualizar la base y el usuario PostgreSQL sin privilegios de superusuario"
  )) {
    & $psql `
      "--host=$DatabaseHost" `
      "--port=$DatabasePort" `
      "--username=$PostgresAdminUser" `
      "--dbname=postgres" `
      "--no-password" `
      "--set=ON_ERROR_STOP=1" `
      "--set=app_user=$ApplicationUser" `
      "--set=db_name=$DatabaseName" `
      "--file=$sqlFile"

    if ($LASTEXITCODE -ne 0) {
      throw "psql no pudo inicializar PostgreSQL. Codigo: $LASTEXITCODE"
    }
  }
} finally {
  [Environment]::SetEnvironmentVariable("PGPASSWORD", $previousPgPassword, "Process")
  [Environment]::SetEnvironmentVariable("SOLAR_MONITOR_APP_PASSWORD", $previousApplicationPassword, "Process")
  $adminPasswordPlain = $null
  $applicationPasswordPlain = $null
}

Write-Host "Base $DatabaseName y usuario $ApplicationUser preparados correctamente."
