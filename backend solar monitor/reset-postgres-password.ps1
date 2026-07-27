$ErrorActionPreference = "Stop"

$serviceName = "postgresql-x64-17"
$pgBin = "C:\Program Files\PostgreSQL\17\bin"
$pgData = "C:\Program Files\PostgreSQL\17\data"
$pgHba = Join-Path $pgData "pg_hba.conf"
$backupDir = "C:\Users\Electricidad\Desktop\proyecto-solar-monitor\backups"

if (-not (Test-Path -LiteralPath $backupDir)) {
  New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
}

if (-not (Test-Path -LiteralPath $pgHba)) {
  throw "No se encontro pg_hba.conf en $pgHba"
}

function ConvertFrom-SecureValue {
  param([Parameter(Mandatory = $true)][Security.SecureString]$SecureValue)

  $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($SecureValue)
  try {
    return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
  } finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
  }
}

Write-Host "Este script cambiara la contrasena local del usuario PostgreSQL 'postgres'."
Write-Host "No borra bases de datos ni usuarios."

$newPasswordSecure = Read-Host "Nueva contrasena para postgres" -AsSecureString
$confirmPasswordSecure = Read-Host "Confirma la contrasena" -AsSecureString
$newPassword = ConvertFrom-SecureValue -SecureValue $newPasswordSecure
$confirmPassword = ConvertFrom-SecureValue -SecureValue $confirmPasswordSecure

try {
  if ($newPassword.Length -lt 12) {
    throw "La contrasena debe tener al menos 12 caracteres."
  }
  if ($newPassword -ne $confirmPassword) {
    throw "Las contrasenas no coinciden."
  }

  $timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
  $backup = Join-Path $backupDir "pg_hba.conf.$timestamp.bak"
  Copy-Item -LiteralPath $pgHba -Destination $backup -Force

  $original = Get-Content -LiteralPath $pgHba -Raw
  $temporaryTrust = @"
# TEMPORAL SolarMonitor password reset $timestamp
host    all             postgres        127.0.0.1/32            trust
host    all             postgres        ::1/128                 trust
# END TEMPORAL SolarMonitor password reset $timestamp

"@

  try {
    Set-Content -LiteralPath $pgHba -Value ($temporaryTrust + $original) -Encoding ascii
    Restart-Service -Name $serviceName -Force
    Start-Sleep -Seconds 3

    $escapedPassword = $newPassword.Replace("'", "''")
    & (Join-Path $pgBin "psql.exe") -h 127.0.0.1 -U postgres -d postgres -c "ALTER USER postgres WITH PASSWORD '$escapedPassword';"
    if ($LASTEXITCODE -ne 0) {
      throw "No se pudo cambiar la contrasena de postgres."
    }
  } finally {
    Copy-Item -LiteralPath $backup -Destination $pgHba -Force
    Restart-Service -Name $serviceName -Force
    Start-Sleep -Seconds 3
  }

  $env:PGPASSWORD = $newPassword
  & (Join-Path $pgBin "psql.exe") -h 127.0.0.1 -U postgres -d postgres -c "SELECT current_user;"
  if ($LASTEXITCODE -ne 0) {
    throw "La verificacion con la nueva contrasena fallo."
  }

  Write-Host ""
  Write-Host "Contrasena de postgres cambiada correctamente."
  Write-Host "Ahora puedes ejecutar .\run-local-install.ps1 usando esa contrasena."
} finally {
  $newPassword = $null
  $confirmPassword = $null
  Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
}
