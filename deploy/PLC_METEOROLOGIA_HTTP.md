# Ingreso meteorologico por HTTP local

Mientras no se confirme el protocolo real del PLC, Solar Monitor recibira lecturas meteorologicas por HTTP local.

Endpoint:

```text
POST http://<IP_DE_ESTA_PC>/api/ingestion/devices/<DEVICE_ID>/weather-readings
Header: x-device-key: <DEVICE_KEY>
Content-Type: application/json
```

Ejemplo:

```json
{
  "timestamp": "2026-07-27T19:00:00.000Z",
  "temperatureC": 24.5,
  "humidityPct": 58,
  "irradianceWm2": 820,
  "windSpeedMs": 2.1,
  "windDirectionDeg": 140,
  "pressureHpa": 1013,
  "rainfallMm": 0
}
```

Campos aceptados:

```text
temperatureC / temperaturaC / temperature / temperatura
humidityPct / humedadPorcentaje / humidity / humedad
irradianceWm2 / irradianciaWm2 / irradiance / irradiancia
windSpeedMs / velocidadVientoMs / windSpeed / velocidadViento
windDirectionDeg / direccionVientoGrados
pressureHpa / presionHpa
rainfallMm / precipitacionMm
```

## Modbus TCP Siemens LOGO!

El backend tambien puede leer automaticamente un PLC Siemens LOGO! por Modbus TCP.

Configuracion por defecto:

```text
PLC: 192.168.18.3:502
Unit ID: 1
Holding Registers: 0..3
Frecuencia: 5 segundos
Guardado: promedio cada 30 segundos
Cuenta propietaria: monitoreometeorologico@gmail.com
Dispositivo: Estación meteorológica PLC
```

Mapa:

```text
Registro 0 / VW0: velocidad viento m/s
Registro 1 / VW2: irradiancia W/m2
Registro 2 / VW4: temperatura C signed int16
Registro 3 / VW6: humedad %
```

Red sugerida en la PC estacion:

```text
Wi-Fi / red principal: 192.168.110.84 para internet/API/Cloudflare
Ethernet al PLC: 192.168.18.10 mascara 255.255.255.0 sin gateway ni DNS
PLC: 192.168.18.3
```

No asignar `192.168.18.3` a la PC porque esa IP pertenece al PLC.

Diagnostico:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\test-weather-modbus-connection.ps1
```
