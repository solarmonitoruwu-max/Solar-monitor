# SolarMonitor

## Manual de ayuda de la aplicación

SolarMonitor es una plataforma web para monitorear sistemas fotovoltaicos e información meteorológica relacionada. Este documento está pensado como base para un apartado de ayuda dentro de la aplicación, por eso se enfoca únicamente en el uso normal de la app y en la conexión de dispositivos.

No incluye instrucciones para modificar código, cambiar la base de datos o alterar la arquitectura interna del proyecto.

> Estado del documento: manual vivo. Debe actualizarse cada vez que cambie la interfaz o el flujo real de uso.

## 1. ¿Para qué sirve SolarMonitor?

SolarMonitor permite visualizar de forma clara:

- Generación de energía.
- Consumo de energía.
- Balance entre generación y consumo.
- Históricos por minutos, horas, días y meses.
- Estado de dispositivos IoT.
- Datos meteorológicos como temperatura, humedad, irradiancia solar y viento.
- Reportes descargables del rango seleccionado.

La aplicación está pensada para operadores de monitoreo solar y usuarios sin conocimientos técnicos avanzados.

## 2. Tipos de usuario

### Administrador

El administrador gestiona únicamente cuentas de usuario.

Puede:

- Ver usuarios registrados.
- Crear nuevas cuentas.
- Eliminar cuentas existentes.

No está pensado para monitorear datos solares desde el panel administrativo.

### Usuario operativo

El usuario operativo usa la plataforma de monitoreo.

Puede:

- Ver el dashboard solar.
- Registrar dispositivos.
- Consultar generación, consumo y balance.
- Revisar históricos y gráficos.
- Consultar monitoreo meteorológico.
- Descargar reportes.
- Configurar reglas de monitoreo de su propia cuenta.

Cada usuario ve únicamente los dispositivos y datos que le pertenecen.

## 3. Inicio de sesión

Para ingresar:

1. Abrir la página de SolarMonitor.
2. Escribir correo y contraseña.
3. Presionar **Entrar al dashboard**.

Si las credenciales son correctas, la aplicación redirige automáticamente:

- Administrador: pantalla de usuarios.
- Usuario operativo: dashboard de monitoreo.

Si aparece un error:

- Revisar que el correo esté escrito correctamente.
- Revisar la contraseña.
- Confirmar que el servidor esté encendido.
- Intentar nuevamente después de unos segundos.

## 4. Navegación principal del usuario operativo

El menú lateral contiene las vistas principales:

- **Dashboard**: resumen principal de generación, consumo, balance y gráficos.
- **Dispositivos**: registro y conexión de ESP32 o Raspberry Pi.
- **Monitoreo**: configuración de promedios, límites y revisión de lecturas.
- **Meteorología**: visualización de variables meteorológicas.

El botón de salida permite cerrar sesión de forma segura.

## 5. Dashboard solar

El dashboard es la pantalla principal del operador.

Muestra:

- **Última generación registrada** o generación actual si los datos son recientes.
- **Último consumo registrado** o consumo actual si los datos son recientes.
- **Balance actual** cuando generación y consumo pertenecen al mismo periodo.
- **Última lectura** con detalle de generación, consumo y comparación.
- **Gráfico principal** de generación, consumo y balance.
- **Resumen rápido** del estado del monitoreo.
- **Exportación de reporte**.

## 6. Rangos y granularidad del dashboard

El dashboard permite cambiar el periodo de consulta.

Rangos disponibles:

- Hoy.
- 24 horas.
- 7 días.
- 30 días.

Granularidades disponibles:

- Minutos.
- Horas.
- Días.
- Meses.

Ejemplo:

- Si se selecciona **24 horas + Minutos**, se ven lecturas recientes con mayor detalle.
- Si se selecciona **30 días + Días**, se ve una vista más resumida.

## 7. Gráficos

El gráfico principal permite visualizar:

- Generación.
- Consumo.
- Comparación o balance.

El usuario puede cambiar el tipo de vista entre:

- Gráfico de área.
- Gráfico de barras.

Al pasar el mouse sobre el gráfico se muestra un detalle con fecha, hora, generación, consumo y balance.

## 8. Estados sin datos o datos antiguos

La aplicación diferencia varios casos:

### No hay lecturas en el rango seleccionado

Significa que existen datos, pero no dentro del rango actual.

Ejemplo:

- Hay lecturas de hace varios días.
- El usuario selecciona **Hoy**.
- La app informa que no hay lecturas para ese rango.

### El dispositivo está sin conexión

Significa que no se han recibido lecturas recientes.

En ese caso, la app puede mostrar:

- Última lectura recibida.
- Tiempo transcurrido desde la última lectura.
- Acción para revisar el dispositivo.

### El sistema nunca recibió lecturas

Significa que el dispositivo fue registrado, pero todavía no ha enviado datos.

En ese caso se debe revisar:

- DEVICE_ID.
- DEVICE_KEY.
- IP del backend.
- Conexión WiFi del ESP32 o Raspberry Pi.

## 9. Reportes

El dashboard permite descargar un reporte del rango seleccionado.

El reporte resume:

- Rango consultado.
- Granularidad seleccionada.
- Generación.
- Consumo.
- Balance.
- Última sincronización disponible.

El objetivo del reporte es entregar una lectura sencilla, no un informe técnico complejo.

## 10. Registro de dispositivos

Para conectar un monitor solar o una estación meteorológica primero se registra un dispositivo.

Pasos:

1. Entrar a **Dispositivos**.
2. Presionar **Nuevo dispositivo**.
3. Escribir un nombre claro.
4. Seleccionar el tipo de hardware:
   - ESP32.
   - Raspberry Pi.
   - Otro.
5. Guardar el dispositivo.
6. Copiar el **DEVICE_ID** y el **DEVICE_KEY**.

Importante:

- El **DEVICE_ID** identifica al dispositivo.
- El **DEVICE_KEY** autoriza el envío de lecturas.
- El **DEVICE_KEY** solo se muestra al crear el dispositivo.
- Si se pierde el DEVICE_KEY, se recomienda registrar un nuevo dispositivo.

## 11. Selección del tipo de conexión

En la pantalla **Dispositivos** existe un selector para elegir qué se desea conectar:

- **Panel solar**.
- **Estación meteorológica**.

Al cambiar la selección, la app muestra únicamente el endpoint necesario para ese tipo de conexión.

Esto evita confusión: el usuario no ve dos instrucciones mezcladas al mismo tiempo.

## 12. Conexión de panel solar

Usar esta opción cuando el ESP32 o Raspberry Pi enviará datos del sistema fotovoltaico.

Endpoint:

```http
POST /api/ingestion/devices/:deviceId/readings
```

Datos que puede enviar:

- Generación.
- Consumo.
- Generación y consumo al mismo tiempo.

El hardware no define el tipo de dato:

- Un ESP32 puede enviar generación, consumo o ambos.
- Una Raspberry Pi puede enviar generación, consumo o ambos.

Lo importante es la configuración del monitor y los sensores conectados.

## 13. Ejemplo de datos solares

Ejemplo de payload solar:

```json
{
  "timestamp": "2026-07-23T10:30:00Z",
  "generation": {
    "power": 3.25,
    "voltage": 120.5,
    "current": 26.97
  },
  "consumption": {
    "power": 1.80,
    "voltage": 120.5,
    "current": 14.94
  }
}
```

Campos principales:

| Campo | Significado |
| --- | --- |
| `timestamp` | Fecha y hora de la lectura. |
| `generation.power` | Potencia generada en kW. |
| `generation.voltage` | Voltaje medido. |
| `generation.current` | Corriente medida. |
| `consumption.power` | Potencia consumida en kW. |
| `consumption.voltage` | Voltaje medido. |
| `consumption.current` | Corriente medida. |

Si solo existe generación o solo consumo, se puede enviar únicamente ese bloque.

## 14. Conexión de estación meteorológica

Usar esta opción cuando el ESP32 o Raspberry Pi enviará datos ambientales.

Endpoint:

```http
POST /api/ingestion/devices/:deviceId/weather-readings
```

Datos que puede enviar:

- Temperatura.
- Humedad.
- Irradiancia solar.
- Velocidad del viento.

La estación meteorológica usa el mismo dispositivo registrado, el mismo **DEVICE_ID** y el mismo **DEVICE_KEY**.

## 15. Ejemplo de datos meteorológicos

Ejemplo de payload meteorológico:

```json
{
  "timestamp": "2026-07-23T10:30:00Z",
  "temperature": 24.8,
  "humidity": 62.5,
  "irradiance": 850,
  "windSpeed": 3.4
}
```

Campos principales:

| Campo | Significado |
| --- | --- |
| `timestamp` | Fecha y hora de la lectura. |
| `temperature` | Temperatura ambiente. |
| `humidity` | Humedad relativa. |
| `irradiance` | Irradiancia solar. |
| `windSpeed` | Velocidad del viento. |

## 16. Credenciales de conexión

Para conectar un ESP32 o Raspberry Pi se necesitan estos valores:

```cpp
const char* WIFI_SSID = "NOMBRE_DE_TU_WIFI";
const char* WIFI_PASS = "CONTRASEÑA_DE_TU_WIFI";

const char* BACKEND_IP = "IP_DE_LA_PC_SERVIDOR";
const char* DEVICE_ID  = "DEVICE_ID_DE_LA_APP";
const char* DEVICE_KEY = "DEVICE_KEY_DE_LA_APP";
```

Dónde obtenerlos:

- `WIFI_SSID`: nombre de la red WiFi.
- `WIFI_PASS`: contraseña de la red WiFi.
- `BACKEND_IP`: IP de la PC donde corre el backend.
- `DEVICE_ID`: aparece en la pantalla **Dispositivos**.
- `DEVICE_KEY`: aparece al crear el dispositivo.

## 17. Cómo saber si el dispositivo se conectó

Después de cargar el código al ESP32 o Raspberry Pi:

1. Abrir la pantalla **Dispositivos**.
2. Revisar el estado del dispositivo.
3. Entrar al **Dashboard**.
4. Revisar si cambia la última lectura.
5. Revisar si aparecen puntos en el gráfico.

Estados posibles:

| Estado | Significado |
| --- | --- |
| Conectado | El backend recibió lecturas recientes. |
| Atención | Hay lecturas, pero pueden estar fuera de rango o desactualizadas. |
| Sin conexión | No se reciben lecturas recientes. |

## 18. Monitoreo

La pantalla **Monitoreo** permite revisar y configurar reglas de seguimiento.

Muestra:

- Configuración actual de promedio móvil.
- Límites superior e inferior.
- Tiempo de guardado normal.
- Tiempo de guardado fuera de rango.
- Cambio significativo en kW.
- Última lectura registrada.
- Gráfico de generación y consumo registrados.

La configuración de monitoreo es individual por usuario.

## 19. Meteorología

La pantalla **Meteorología** muestra variables ambientales relacionadas con el rendimiento del sistema fotovoltaico.

Métricas principales:

- Temperatura.
- Humedad.
- Irradiancia solar.
- Velocidad del viento.

También permite revisar gráficos e históricos meteorológicos con una experiencia similar al dashboard solar.

Si no hay datos, la app muestra estados claros como:

- Sin datos.
- Sin dispositivo con lecturas.
- Sin conexión.

## 20. Aislamiento entre cuentas

Cada usuario operativo tiene su propio espacio de datos.

Esto significa:

- Los dispositivos de un usuario no aparecen en otra cuenta.
- Las lecturas solares de un usuario no se mezclan con otra cuenta.
- Las lecturas meteorológicas también quedan asociadas al usuario propietario del dispositivo.
- La configuración de monitoreo es individual.

Ejemplo:

- Si `alexander@gmail.com` registra un ESP32 y envía datos, solo esa cuenta verá esos datos.
- Si luego se crea `prueba@gmail.com`, esa cuenta inicia sin dispositivos ni lecturas.

## 21. Recomendaciones para nombrar dispositivos

Usar nombres claros ayuda a evitar confusiones.

Ejemplos recomendados:

- `ESP32 Panel principal`.
- `Raspberry Monitor laboratorio`.
- `Estación meteorológica terraza`.
- `ESP32 prueba irradiancia`.

Evitar nombres genéricos como:

- `prueba`.
- `dispositivo1`.
- `nuevo`.

## 22. Solución de problemas

Esta sección sirve como guía rápida para resolver errores comunes sin tocar el código de la aplicación.

### No puedo iniciar sesión

Síntomas:

- La app muestra error de credenciales.
- La app indica que el servidor no pudo procesar el inicio de sesión.
- La pantalla no avanza al dashboard.

Revisar:

- Que el correo esté bien escrito.
- Que la contraseña sea correcta.
- Que la cuenta exista.
- Que el servidor esté encendido.
- Que la PC o celular tenga conexión a la red.
- Que se esté usando la dirección correcta de la app.

Qué hacer:

1. Intentar iniciar sesión nuevamente.
2. Confirmar con el administrador que la cuenta fue creada.
3. Si el error menciona servidor, esperar unos segundos y volver a probar.

### Entré con una cuenta nueva y no veo datos

Esto es correcto.

Cada usuario tiene sus propios dispositivos y lecturas. Una cuenta nueva empieza vacía para no mezclar datos de otros usuarios.

Qué hacer:

1. Entrar a **Dispositivos**.
2. Registrar un ESP32 o Raspberry Pi.
3. Copiar `DEVICE_ID` y `DEVICE_KEY`.
4. Conectar el dispositivo.
5. Revisar el dashboard cuando lleguen lecturas.

### No aparece la opción que necesito en el menú

Revisar:

- Si la cuenta es administrador, solo verá la gestión de usuarios.
- Si la cuenta es usuario operativo, verá dashboard, dispositivos, monitoreo, meteorología y ayuda.

Qué hacer:

- Si necesitas monitorear datos, ingresa con una cuenta de usuario operativo.
- Si necesitas crear cuentas, ingresa con una cuenta administradora.

### El dispositivo aparece sin conexión

Síntomas:

- En **Dispositivos** aparece `Sin conexión`.
- El dashboard muestra datos antiguos o sin datos.
- La última lectura no cambia.

Revisar:

- Que el ESP32 o Raspberry Pi esté encendido.
- Que tenga conexión WiFi.
- Que `BACKEND_IP` apunte a la PC donde corre el backend.
- Que `DEVICE_ID` sea exactamente el que muestra la app.
- Que `DEVICE_KEY` sea exactamente el que se generó al crear el dispositivo.
- Que el dispositivo use el endpoint correcto.
- Que la PC servidor no esté suspendida.

Qué hacer:

1. Reiniciar el ESP32 o Raspberry Pi.
2. Revisar el monitor serial.
3. Confirmar que la app y el dispositivo estén en la misma red.
4. Probar de nuevo después de unos segundos.

### El ESP32 muestra `Status: -1`

Normalmente significa que el ESP32 no logró conectarse al backend.

Causas comunes:

- IP incorrecta en `BACKEND_IP`.
- La PC servidor está apagada o suspendida.
- El backend no está ejecutándose.
- El ESP32 está en otra red.
- Hay un espacio accidental en la URL.
- El puerto no es el correcto.

Revisar:

- La IP de la PC servidor.
- Que el backend esté encendido.
- Que la PC y el ESP32 estén en la misma red.
- Que la URL empiece exactamente con `http://`.
- Que no exista un espacio entre `http://` y la IP.
- Que el puerto usado sea el puerto del backend.

Ejemplo correcto:

```text
http://192.168.1.50:3000/api/ingestion/devices/DEVICE_ID/readings
```

Ejemplo incorrecto:

```text
http:// 192.168.1.50:3000/api/ingestion/devices/DEVICE_ID/readings
```

### El ESP32 muestra `401`, `403` o error de autorización

Significa que el backend recibió la solicitud, pero no aceptó la clave.

Revisar:

- Que el header sea `x-device-key`.
- Que el valor sea el `DEVICE_KEY` real.
- Que la clave pertenezca al mismo dispositivo del `DEVICE_ID`.
- Que no falten caracteres al copiar la clave.

Qué hacer:

1. Copiar nuevamente el `DEVICE_ID`.
2. Copiar nuevamente el `DEVICE_KEY`.
3. Si se perdió el `DEVICE_KEY`, registrar un dispositivo nuevo.

### El ESP32 muestra `404`

Significa que la ruta no existe o el endpoint está mal escrito.

Revisar:

- Para panel solar debe usarse:

```http
POST /api/ingestion/devices/:deviceId/readings
```

- Para estación meteorológica debe usarse:

```http
POST /api/ingestion/devices/:deviceId/weather-readings
```

También revisar que `deviceId` no esté vacío.

### El ESP32 muestra `400`

Significa que el backend recibió datos, pero el formato no es válido.

Revisar:

- Que el JSON esté bien formado.
- Que los nombres de campos estén escritos correctamente.
- Que los números no vayan como texto si la app espera valores numéricos.
- Que el payload solar vaya al endpoint solar.
- Que el payload meteorológico vaya al endpoint meteorológico.

### El ESP32 muestra `500`

Significa que el servidor tuvo un error interno.

Qué hacer:

1. Intentar nuevamente.
2. Confirmar que el servidor y la base de datos estén encendidos.
3. Reportar el error al encargado técnico si se repite.

### El dispositivo se registra, pero desaparece al cambiar de pantalla

Revisar:

- Que el usuario siga con la misma sesión.
- Que el dispositivo haya sido guardado correctamente.
- Que no se haya registrado desde otra cuenta.

Importante:

- Los dispositivos quedan asociados al usuario que los creó.
- Si cambias de cuenta, no verás los dispositivos de otra persona.

### Perdí el DEVICE_KEY

Por seguridad, el `DEVICE_KEY` solo se muestra una vez al crear el dispositivo.

Qué hacer:

1. Registrar un nuevo dispositivo.
2. Guardar el nuevo `DEVICE_ID`.
3. Guardar el nuevo `DEVICE_KEY`.
4. Actualizar esos valores en el ESP32 o Raspberry Pi.

### No aparecen puntos en el gráfico

Revisar:

- El rango seleccionado.
- La granularidad seleccionada.
- Si existen lecturas fuera del rango actual.
- La última lectura recibida.
- Que el dispositivo esté enviando datos.

Qué hacer:

1. Presionar **Actualizar**.
2. Cambiar de **Hoy** a **24 horas** o **7 días**.
3. Revisar si la app muestra la acción **Ver últimos datos disponibles**.
4. Revisar la pantalla **Dispositivos**.

### Los valores aparecen como datos antiguos

Significa que la app tiene lecturas guardadas, pero no recibió datos recientes.

Qué hacer:

- Revisar que el dispositivo siga encendido.
- Confirmar que el intervalo de envío no sea demasiado largo.
- Revisar la conexión WiFi del ESP32 o Raspberry Pi.

### El balance no aparece

El balance se muestra cuando generación y consumo pertenecen al mismo periodo temporal.

Si solo existe generación o solo consumo, la app sigue funcionando, pero no puede comparar ambos valores.

Qué hacer:

- Confirmar que el dispositivo esté enviando generación y consumo.
- Revisar que ambos datos estén dentro del mismo rango seleccionado.
- Cambiar la granularidad para ver si existe coincidencia por hora o día.

### La generación o el consumo se ven en cero

Puede ser normal si el sistema no está produciendo o si no existe consumo medido.

Revisar:

- Si el sensor está conectado correctamente.
- Si el payload está enviando `generation`, `consumption` o ambos.
- Si el valor de `power` llega como número.
- Si el dispositivo está configurado como generación, consumo o bidireccional.

### La estación meteorológica no muestra datos

Revisar:

- Que se haya seleccionado la conexión meteorológica en **Dispositivos**.
- Que el endpoint sea `/weather-readings`.
- Que el payload contenga al menos una variable meteorológica válida.
- Que el dispositivo esté registrado en la cuenta correcta.
- Que se esté usando el mismo `DEVICE_ID` y `DEVICE_KEY` del dispositivo.

### La estación meteorológica aparece sin configurar

Significa que todavía no existe una lectura meteorológica válida para la cuenta.

Qué hacer:

1. Registrar un dispositivo.
2. Seleccionar **Estación meteorológica** en **Dispositivos**.
3. Usar el endpoint meteorológico.
4. Enviar temperatura, humedad, irradiancia o viento.

### El reporte descargado no contiene lo esperado

Revisar:

- El rango seleccionado antes de descargar.
- La granularidad seleccionada.
- Si existen datos en ese periodo.
- Si el dashboard muestra información antes de descargar.

### El botón Actualizar no cambia nada

Puede ocurrir si no han llegado nuevas lecturas.

Qué hacer:

- Esperar el intervalo de envío del dispositivo.
- Revisar el monitor serial.
- Confirmar que el backend esté recibiendo solicitudes.
- Cambiar a un rango más amplio.

### La página queda en blanco o muestra "No se pudo mostrar esta vista"

Qué hacer:

1. Presionar **Reintentar**.
2. Recargar la página.
3. Cerrar sesión e ingresar nuevamente.
4. Si continúa, informar qué vista estaba abierta y qué acción se realizó antes del error.

### Checklist rápido de conexión

Antes de concluir que la app falla, revisar:

1. PC servidor encendida.
2. Backend encendido.
3. Base de datos encendida.
4. ESP32 o Raspberry Pi encendido.
5. WiFi conectado.
6. IP del backend correcta.
7. `DEVICE_ID` correcto.
8. `DEVICE_KEY` correcto.
9. Endpoint correcto.
10. Payload correcto.

## 23. Buenas prácticas de uso

- Registrar un dispositivo por cada monitor físico.
- Guardar el DEVICE_KEY apenas se crea el dispositivo.
- Usar nombres descriptivos.
- Verificar la última lectura antes de interpretar datos como actuales.
- Descargar reportes del rango que se desea analizar.
- Revisar el estado de conexión antes de una presentación o prueba.

## 24. Qué no debe asumir el usuario

- No asumir que ESP32 siempre mide generación.
- No asumir que Raspberry Pi siempre mide consumo.
- No asumir que los datos antiguos son datos actuales.
- No asumir que una cuenta nueva debe ver datos de otras cuentas.
- No usar el endpoint solar para datos meteorológicos.
- No usar el endpoint meteorológico para generación o consumo.

## 25. Contenido sugerido para el apartado de ayuda en la app

Para una sección interna de ayuda, se recomienda dividir este manual en tarjetas:

1. Primer ingreso.
2. Roles de usuario.
3. Cómo leer el dashboard.
4. Cómo registrar un dispositivo.
5. Conectar panel solar.
6. Conectar estación meteorológica.
7. Qué significan los estados.
8. Descargar reportes.
9. Problemas frecuentes.

La ayuda debe ser corta, visual y orientada a acciones concretas.

## 26. Control del documento

Este documento debe actualizarse cuando cambien:

- Pantallas visibles.
- Textos de interfaz.
- Flujo de conexión.
- Endpoints activos.
- Forma de descargar reportes.
- Reglas de usuario o permisos.

Última orientación confirmada:

- La pantalla **Dispositivos** permite elegir entre **Panel solar** y **Estación meteorológica**.
- Se muestra solo la conexión correspondiente.
- El mismo dispositivo puede usarse para datos solares, meteorológicos o ambos.
- El manual debe servir como base para una ayuda escondida dentro de la app.
