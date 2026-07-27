$ErrorActionPreference = "Stop"

$env:Path = "C:\Program Files\nodejs;C:\Program Files\Git\cmd;C:\Program Files\PostgreSQL\17\bin;$env:Path"

Set-Location -LiteralPath $PSScriptRoot

powershell -NoProfile -ExecutionPolicy Bypass -File ".\scripts\install-local-database.ps1" `
  -BackupDirectory "C:\SolarMonitor\backups" `
  -BackupRetentionDays 30 `
  -AdminName "Administrador SolarMonitor" `
  -AdminEmail "admin@solarmonitor.local"
