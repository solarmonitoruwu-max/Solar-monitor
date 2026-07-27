param(
  [Parameter(Mandatory = $true)][string]$BackupFile,
  [switch]$Force,
  [switch]$ValidateOnly,
  [switch]$SkipChecksum
)

. (Join-Path $PSScriptRoot "postgres-common.ps1")

if (-not $ValidateOnly -and -not $Force) {
  throw "La restauracion reemplaza los datos actuales. Vuelve a ejecutar con -Force despues de detener el backend."
}

$resolvedBackup = [IO.Path]::GetFullPath($BackupFile)
if (-not (Test-Path -LiteralPath $resolvedBackup -PathType Leaf)) {
  throw "No existe el respaldo: $resolvedBackup"
}

$databaseUrl = Get-DatabaseUrl
$postgresConnectionUrl = Get-PostgresConnectionUrl -DatabaseUrl $databaseUrl
$pgRestore = Find-PostgresTool -Name "pg_restore"

if (-not $SkipChecksum) {
  $checksumPath = "$resolvedBackup.sha256"
  if (-not (Test-Path -LiteralPath $checksumPath -PathType Leaf)) {
    throw "Falta el archivo SHA-256: $checksumPath. Usa -SkipChecksum solo para un respaldo externo confiable."
  }

  $expectedHash = ((Get-Content -LiteralPath $checksumPath -Raw).Trim() -split '\s+')[0].ToLowerInvariant()
  if ($expectedHash -notmatch '^[a-f0-9]{64}$') {
    throw "El archivo SHA-256 no contiene un hash valido."
  }
  $actualHash = (Get-FileHash -Algorithm SHA256 -LiteralPath $resolvedBackup).Hash.ToLowerInvariant()
  if ($actualHash -ne $expectedHash) {
    throw "El checksum del respaldo no coincide. El archivo puede estar danado o modificado."
  }
}

& $pgRestore --list $resolvedBackup | Out-Null
if ($LASTEXITCODE -ne 0) {
  throw "El archivo no es un respaldo valido de pg_dump."
}

if ($ValidateOnly) {
  Write-Host "Respaldo valido: $resolvedBackup"
  if (-not $SkipChecksum) {
    Write-Host "Checksum SHA-256 correcto."
  }
  return
}

Write-Host "Restaurando $(Get-DatabaseLabel -DatabaseUrl $databaseUrl) desde $resolvedBackup..."
& $pgRestore --clean --if-exists --no-owner --no-privileges --exit-on-error --dbname=$postgresConnectionUrl $resolvedBackup
if ($LASTEXITCODE -ne 0) {
  throw "pg_restore termino con codigo $LASTEXITCODE."
}

Write-Host "Restauracion completada. Ejecuta npm run prisma:status antes de iniciar el backend."
