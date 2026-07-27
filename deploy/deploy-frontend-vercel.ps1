$ErrorActionPreference = "Stop"

param(
  [Parameter(Mandatory = $true)][string]$ApiUrl
)

$frontendRoot = "C:\Users\Electricidad\Desktop\proyecto-solar-monitor\solarmonitor Fronted"
$vercel = "C:\Users\Electricidad\AppData\Roaming\npm\vercel.cmd"

if (-not (Test-Path -LiteralPath $vercel)) {
  throw "No se encontro Vercel CLI en $vercel"
}

$env:Path = "C:\Program Files\nodejs;C:\Users\Electricidad\AppData\Roaming\npm;$env:Path"

Push-Location $frontendRoot
try {
  & $vercel env add VITE_API_URL production --value $ApiUrl --yes --force --scope alexanders-projects-69385456 --project solar-monitor --no-sensitive
  if ($LASTEXITCODE -ne 0) { throw "No se pudo guardar VITE_API_URL en Vercel." }

  & $vercel --prod --yes --scope alexanders-projects-69385456 --project solar-monitor --build-env "VITE_API_URL=$ApiUrl" --env "VITE_API_URL=$ApiUrl"
  if ($LASTEXITCODE -ne 0) { throw "Deploy de Vercel fallo." }
} finally {
  Pop-Location
}
