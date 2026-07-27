$ErrorActionPreference = "Stop"

$backendRoot = "C:\Users\Electricidad\Desktop\proyecto-solar-monitor\backend solar monitor"
$envFile = Join-Path $backendRoot ".env"
$defaultHost = "192.168.18.3"
$defaultPort = 502
$defaultEmail = "monitoreometeorologico@gmail.com"
$defaultDevice = "Estación meteorológica PLC"

function Import-EnvFile {
  param([Parameter(Mandatory = $true)][string]$Path)
  if (-not (Test-Path -LiteralPath $Path)) { return }
  foreach ($line in Get-Content -LiteralPath $Path) {
    if ($line -match '^\s*([^#][A-Za-z0-9_]*)\s*=\s*(.*)$') {
      $name = $matches[1]
      $value = $matches[2].Trim().Trim('"').Trim("'")
      if (-not [Environment]::GetEnvironmentVariable($name, "Process")) {
        [Environment]::SetEnvironmentVariable($name, $value, "Process")
      }
    }
  }
}

Import-EnvFile -Path $envFile

$hostName = $env:WEATHER_MODBUS_HOST
if ([string]::IsNullOrWhiteSpace($hostName)) { $hostName = $defaultHost }
$port = 0
if (-not [int]::TryParse($env:WEATHER_MODBUS_PORT, [ref]$port)) { $port = $defaultPort }
$email = $env:WEATHER_MODBUS_ACCOUNT_EMAIL
if ([string]::IsNullOrWhiteSpace($email)) { $email = $defaultEmail }
$deviceName = $env:WEATHER_MODBUS_DEVICE_NAME
if ([string]::IsNullOrWhiteSpace($deviceName)) { $deviceName = $defaultDevice }

Write-Host "Diagnostico Modbus meteorologico"
Write-Host "PLC: $hostName`:$port"
Write-Host "Cuenta: $email"
Write-Host "Dispositivo esperado: $deviceName"
Write-Host ""

Write-Host "1. Ping PLC"
if (Test-Connection -ComputerName $hostName -Count 1 -Quiet) {
  Write-Host "OK: PLC responde ping."
} else {
  Write-Warning "Sin respuesta ping. Verifica cable Ethernet, IP de la interfaz de la PC y energia del PLC."
}

Write-Host ""
Write-Host "2. Puerto Modbus TCP"
$tcp = Test-NetConnection -ComputerName $hostName -Port $port -WarningAction SilentlyContinue
if ($tcp.TcpTestSucceeded) {
  Write-Host "OK: puerto $port accesible."
} else {
  Write-Warning "Puerto $port no accesible. Verifica que el PLC tenga Modbus TCP activo."
}

Write-Host ""
Write-Host "3. Variables"
@(
  "WEATHER_MODBUS_ENABLED",
  "WEATHER_MODBUS_HOST",
  "WEATHER_MODBUS_PORT",
  "WEATHER_MODBUS_UNIT_ID",
  "WEATHER_MODBUS_START_ADDRESS",
  "WEATHER_MODBUS_QUANTITY",
  "WEATHER_MODBUS_POLL_INTERVAL_MS",
  "WEATHER_MODBUS_SAVE_INTERVAL_MS",
  "WEATHER_MODBUS_TIMEOUT_MS",
  "WEATHER_MODBUS_ACCOUNT_EMAIL",
  "WEATHER_MODBUS_DEVICE_NAME"
) | ForEach-Object {
  $value = [Environment]::GetEnvironmentVariable($_, "Process")
  if ([string]::IsNullOrWhiteSpace($value)) {
    Write-Host "$_ = <default>"
  } else {
    Write-Host "$_ = $value"
  }
}

Write-Host ""
Write-Host "4. Base de datos"
Push-Location $backendRoot
try {
  $env:DIAG_WEATHER_EMAIL = $email.ToLowerInvariant()
  $env:DIAG_WEATHER_DEVICE_NAME = $deviceName
  & "C:\Program Files\nodejs\node.exe" -e @"
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
(async () => {
  const email = process.env.DIAG_WEATHER_EMAIL;
  const deviceName = process.env.DIAG_WEATHER_DEVICE_NAME;
  const user = await prisma.usuario.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } });
  console.log(user ? 'OK: cuenta existe.' : 'ERROR: cuenta no existe. Crear la cuenta antes de activar Modbus.');
  if (user) {
    const device = await prisma.dispositivo.findFirst({
      where: {
        usuarioId: user.id,
        activo: true,
        OR: [
          { nombre: { equals: deviceName, mode: 'insensitive' } },
          { nombre: { contains: 'meteor', mode: 'insensitive' } },
          { nombre: { contains: 'weather', mode: 'insensitive' } }
        ]
      }
    });
    console.log(device ? 'OK: dispositivo asociado: ' + device.nombre : 'INFO: no existe dispositivo; el backend creara uno al iniciar.');
  }
})().catch((error) => {
  console.error('ERROR DB: ' + error.message);
  process.exitCode = 1;
}).finally(() => prisma.`$disconnect());
"@
} finally {
  Remove-Item Env:\DIAG_WEATHER_EMAIL -ErrorAction SilentlyContinue
  Remove-Item Env:\DIAG_WEATHER_DEVICE_NAME -ErrorAction SilentlyContinue
  Pop-Location
}

Write-Host ""
Write-Host "Red sugerida para Ethernet hacia PLC:"
Write-Host "- PC Ethernet: 192.168.18.10 / 255.255.255.0"
Write-Host "- Sin puerta de enlace y sin DNS en esa interfaz"
Write-Host "- PLC: 192.168.18.3"
Write-Host "No asignes 192.168.18.3 a la PC."
