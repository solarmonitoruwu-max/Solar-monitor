[CmdletBinding(SupportsShouldProcess = $true)]
param(
  [string]$TaskName = "SolarMonitor-Respaldo-Diario",
  [ValidatePattern('^\d{2}:\d{2}$')][string]$DailyTime = "02:00",
  [string]$BackupDirectory,
  [ValidateRange(1, 3650)][int]$RetentionDays = 0
)

. (Join-Path $PSScriptRoot "postgres-common.ps1")

$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principalCheck = New-Object Security.Principal.WindowsPrincipal($identity)
if (-not $principalCheck.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  throw "Ejecuta PowerShell como administrador para registrar la tarea de respaldo."
}

$null = Get-DatabaseUrl
if ([string]::IsNullOrWhiteSpace($BackupDirectory)) {
  $BackupDirectory = Get-ConfiguredBackupDirectory
}
if ($RetentionDays -eq 0) {
  $RetentionDays = Get-ConfiguredBackupRetentionDays
}

$resolvedBackupDirectory = [IO.Path]::GetFullPath($BackupDirectory)
New-Item -ItemType Directory -Path $resolvedBackupDirectory -Force | Out-Null
$backupScript = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "backup-database.ps1"))
$powerShell = (Get-Command "powershell.exe" -ErrorAction Stop).Source
$arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$backupScript`" -OutputDirectory `"$resolvedBackupDirectory`" -RetentionDays $RetentionDays"

$action = New-ScheduledTaskAction -Execute $powerShell -Argument $arguments
$trigger = New-ScheduledTaskTrigger -Daily -At $DailyTime
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Hours 2)
$principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest

if ($PSCmdlet.ShouldProcess($TaskName, "Registrar respaldo diario a las $DailyTime")) {
  Register-ScheduledTask `
    -TaskName $TaskName `
    -Description "Respaldo diario de PostgreSQL para SolarMonitor" `
    -Action $action `
    -Trigger $trigger `
    -Settings $settings `
    -Principal $principal `
    -Force | Out-Null
}

Write-Host "Tarea registrada: $TaskName"
Write-Host "Destino: $resolvedBackupDirectory"
Write-Host "Retencion: $RetentionDays dias"
