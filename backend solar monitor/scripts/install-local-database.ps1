[CmdletBinding()]
param(
  [ValidatePattern('^[A-Za-z][A-Za-z0-9_]{0,62}$')]
  [string]$DatabaseName = "solar_monitor",

  [ValidatePattern('^[A-Za-z][A-Za-z0-9_]{0,62}$')]
  [string]$ApplicationDatabaseUser = "solar_monitor_app",

  [string]$DatabaseHost = "127.0.0.1",
  [ValidateRange(1, 65535)][int]$DatabasePort = 5432,
  [string]$PostgresAdminUser = "postgres",
  [string]$PublicOrigin = "http://localhost:5173",
  [string]$BackupDirectory,
  [ValidateRange(1, 3650)][int]$BackupRetentionDays = 30,
  [string]$AdminName,
  [string]$AdminEmail,
  [switch]$ForceConfiguration,
  [switch]$SkipDatabaseCreation,
  [switch]$SkipTests,
  [switch]$PlanOnly
)

. (Join-Path $PSScriptRoot "postgres-common.ps1")

function New-RandomSecret {
  param([ValidateRange(32, 128)][int]$Bytes = 48)

  $buffer = New-Object byte[] $Bytes
  $generator = [Security.Cryptography.RandomNumberGenerator]::Create()
  try {
    $generator.GetBytes($buffer)
  } finally {
    $generator.Dispose()
  }
  return [Convert]::ToBase64String($buffer).TrimEnd('=').Replace('+', '-').Replace('/', '_')
}

function Read-RequiredText {
  param([Parameter(Mandatory = $true)][string]$Prompt)

  do {
    $value = (Read-Host $Prompt).Trim()
  } while ([string]::IsNullOrWhiteSpace($value))
  return $value
}

function Read-ConfirmedSecret {
  param(
    [Parameter(Mandatory = $true)][string]$Prompt,
    [ValidateRange(1, 128)][int]$MinimumLength = 12
  )

  while ($true) {
    $first = Read-Host $Prompt -AsSecureString
    $second = Read-Host "Confirma la contrasena" -AsSecureString
    $firstPlain = ConvertFrom-SecureValue -SecureValue $first
    $secondPlain = ConvertFrom-SecureValue -SecureValue $second
    try {
      if ($firstPlain.Length -lt $MinimumLength) {
        Write-Warning "La contrasena debe tener al menos $MinimumLength caracteres."
        continue
      }
      if ($firstPlain -ne $secondPlain) {
        Write-Warning "Las contrasenas no coinciden."
        continue
      }
      return $first
    } finally {
      $firstPlain = $null
      $secondPlain = $null
    }
  }
}

function Invoke-Checked {
  param(
    [Parameter(Mandatory = $true)][string]$Executable,
    [Parameter(Mandatory = $true)][string[]]$Arguments,
    [Parameter(Mandatory = $true)][string]$Label
  )

  Write-Host ""
  Write-Host "==> $Label"
  & $Executable @Arguments
  if ($LASTEXITCODE -ne 0) {
    throw "$Label fallo con codigo $LASTEXITCODE."
  }
}

function Assert-Origin {
  param([Parameter(Mandatory = $true)][string]$Origin)

  $parsed = $null
  if (-not [Uri]::TryCreate($Origin, [UriKind]::Absolute, [ref]$parsed) -or $parsed.Scheme -notin @("http", "https")) {
    throw "PublicOrigin debe ser una direccion HTTP o HTTPS valida."
  }
}

$backendRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
$envFile = Join-Path $backendRoot ".env"
$initializeScript = Join-Path $PSScriptRoot "initialize-postgres.ps1"
$verifyScript = Join-Path $PSScriptRoot "verify-installation.ps1"
$backupScript = Join-Path $PSScriptRoot "backup-database.ps1"

if ([string]::IsNullOrWhiteSpace($BackupDirectory)) {
  $BackupDirectory = Get-DefaultBackupDirectory
}
$resolvedBackupDirectory = [IO.Path]::GetFullPath($BackupDirectory)

if ($PlanOnly) {
  Write-Host "PLAN DE INSTALACION SOLARMONITOR"
  Write-Host "1. Verificar Node.js, npm y PostgreSQL."
  Write-Host "2. Crear la base $DatabaseName y el usuario $ApplicationDatabaseUser sin privilegios globales."
  Write-Host "3. Generar .env con secretos aleatorios."
  Write-Host "4. Ejecutar npm ci y generar Prisma Client."
  Write-Host "5. Aplicar migraciones, seed y hardening."
  Write-Host "6. Crear el administrador inicial sin exponer su contrasena en argumentos."
  Write-Host "7. Verificar la instalacion y crear el primer respaldo."
  Write-Host "Respaldos: $resolvedBackupDirectory ($BackupRetentionDays dias)"
  return
}

Assert-Origin -Origin $PublicOrigin
Assert-PostgresIdentifier -Value $DatabaseName -Label "DatabaseName"
Assert-PostgresIdentifier -Value $ApplicationDatabaseUser -Label "ApplicationDatabaseUser"

$node = (Get-Command "node" -ErrorAction Stop).Source
$npmCommand = Get-Command "npm.cmd" -ErrorAction SilentlyContinue
if (-not $npmCommand) { $npmCommand = Get-Command "npm" -ErrorAction Stop }
$npm = $npmCommand.Source
$null = Find-PostgresTool -Name "psql"
$null = Find-PostgresTool -Name "pg_dump"
$null = Find-PostgresTool -Name "pg_restore"

if ((Test-Path -LiteralPath $envFile) -and -not $ForceConfiguration) {
  throw "Ya existe $envFile. Usa -ForceConfiguration solo si deseas reemplazarlo y rotar la contrasena de la base."
}

if ([string]::IsNullOrWhiteSpace($AdminName)) {
  $AdminName = Read-RequiredText -Prompt "Nombre del administrador de SolarMonitor"
}
if ([string]::IsNullOrWhiteSpace($AdminEmail)) {
  $AdminEmail = Read-RequiredText -Prompt "Correo del administrador de SolarMonitor"
}
if ($AdminEmail -notmatch '^[^@\s]+@[^@\s]+\.[^@\s]+$') {
  throw "El correo del administrador no es valido."
}

$applicationPasswordPlain = New-RandomSecret
$applicationPasswordSecure = ConvertTo-SecureString $applicationPasswordPlain -AsPlainText -Force
$jwtSecret = New-RandomSecret
$postgresAdminPassword = $null
if (-not $SkipDatabaseCreation) {
  $postgresAdminPassword = Read-Host "Contrasena del usuario PostgreSQL $PostgresAdminUser" -AsSecureString
}
$adminPassword = Read-ConfirmedSecret -Prompt "Contrasena inicial del administrador (minimo 12 caracteres)"

try {
  if (-not $SkipDatabaseCreation) {
    & $initializeScript `
      -DatabaseName $DatabaseName `
      -ApplicationUser $ApplicationDatabaseUser `
      -DatabaseHost $DatabaseHost `
      -DatabasePort $DatabasePort `
      -PostgresAdminUser $PostgresAdminUser `
      -PostgresAdminPassword $postgresAdminPassword `
      -ApplicationPassword $applicationPasswordSecure
    if ($LASTEXITCODE -ne 0) {
      throw "La inicializacion de PostgreSQL fallo."
    }
  }

  $encodedDatabasePassword = [Uri]::EscapeDataString($applicationPasswordPlain)
  $databaseUrl = "postgresql://${ApplicationDatabaseUser}:$encodedDatabasePassword@$DatabaseHost`:$DatabasePort/$DatabaseName`?schema=public"
  $configuration = @(
    "# Generado por install-local-database.ps1. No compartir ni guardar en Git.",
    "DATABASE_URL=`"$databaseUrl`"",
    "JWT_SECRET=`"$jwtSecret`"",
    "NODE_ENV=`"production`"",
    "HOST=`"127.0.0.1`"",
    "PORT=3000",
    "TRUST_PROXY=`"loopback`"",
    "CORS_ORIGIN=`"$PublicOrigin`"",
    "JWT_EXPIRES_IN=`"8h`"",
    "LEGACY_API_ENABLED=false",
    "SIMULATION_ENABLED=false",
    "SIMULATION_INTERVAL_MS=3000",
    "LOGIN_RATE_LIMIT_WINDOW_MS=900000",
    "LOGIN_RATE_LIMIT_MAX=5",
    "DEVICE_INGESTION_RATE_LIMIT_WINDOW_MS=60000",
    "DEVICE_INGESTION_RATE_LIMIT_MAX=120",
    "RBAC_CACHE_TTL_MS=30000",
    "READINESS_TIMEOUT_MS=3000",
    "GOOGLE_CLIENT_ID=`"`"",
    "SEED_DEMO_USERS=false",
    "SEED_DEMO_DEVICES=false",
    "SEED_DEMO_READINGS=false",
    "BACKUP_DIRECTORY=`"$resolvedBackupDirectory`"",
    "BACKUP_RETENTION_DAYS=$BackupRetentionDays"
  )
  Set-Content -LiteralPath $envFile -Encoding ascii -Value $configuration
  New-Item -ItemType Directory -Path $resolvedBackupDirectory -Force | Out-Null

  Push-Location $backendRoot
  try {
    Invoke-Checked -Executable $npm -Arguments @("ci") -Label "Instalar dependencias exactas"
    Invoke-Checked -Executable $npm -Arguments @("run", "prisma:generate") -Label "Generar Prisma Client"
    Invoke-Checked -Executable $npm -Arguments @("run", "prisma:deploy") -Label "Aplicar migraciones"
    Invoke-Checked -Executable $npm -Arguments @("run", "prisma:seed") -Label "Cargar roles y permisos"
    Invoke-Checked -Executable $npm -Arguments @("run", "db:hardening") -Label "Aplicar hardening de PostgreSQL"

    $adminPasswordPlain = ConvertFrom-SecureValue -SecureValue $adminPassword
    try {
      $adminPayload = @{
        name = $AdminName
        email = $AdminEmail.Trim().ToLowerInvariant()
        password = $adminPasswordPlain
      } | ConvertTo-Json -Compress
      $adminPayload | & $node "scripts/create-admin.js"
      if ($LASTEXITCODE -ne 0) {
        throw "No se pudo crear el administrador inicial."
      }
    } finally {
      $adminPasswordPlain = $null
      $adminPayload = $null
    }

    & $verifyScript -Full:(-not $SkipTests)
    if ($LASTEXITCODE -ne 0) {
      throw "La verificacion final fallo."
    }

    & $backupScript -OutputDirectory $resolvedBackupDirectory -RetentionDays $BackupRetentionDays
    if ($LASTEXITCODE -ne 0) {
      throw "No se pudo crear el respaldo inicial."
    }
  } finally {
    Pop-Location
  }
} finally {
  $applicationPasswordPlain = $null
  $jwtSecret = $null
}

Write-Host ""
Write-Host "INSTALACION COMPLETADA"
Write-Host "Base: $DatabaseHost`:$DatabasePort/$DatabaseName"
Write-Host "Usuario de aplicacion: $ApplicationDatabaseUser"
Write-Host "Respaldos: $resolvedBackupDirectory"
Write-Host "Siguiente paso: ejecutar scripts\register-backup-task.ps1 como administrador."
