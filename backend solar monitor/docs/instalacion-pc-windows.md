# Instalacion de SolarMonitor en la PC de PostgreSQL

Este procedimiento se ejecuta en la computadora que conservara la base de datos y los respaldos. PostgreSQL debe instalarse primero mediante su instalador oficial. El script no instala software del sistema ni publica la pagina en Internet.

## Requisitos

- Windows 10 u 11 de 64 bits.
- PostgreSQL local con las herramientas `psql`, `pg_dump` y `pg_restore`.
- Node.js 20 o superior.
- Carpeta completa `backend solar monitor`.
- Contrasena del usuario `postgres` elegida durante la instalacion de PostgreSQL.

No crear manualmente tablas, roles de SolarMonitor ni usuarios de la aplicacion.

## Lo que automatiza el instalador

1. Crea `solar_monitor_app` como usuario PostgreSQL sin privilegios de superusuario.
2. Crea la base `solar_monitor` y limita el acceso publico.
3. Genera `.env` con contrasena de base y secreto JWT aleatorios.
4. Ejecuta `npm ci` y genera Prisma Client.
5. Aplica las migraciones con `prisma migrate deploy`.
6. Ejecuta el seed de roles y permisos.
7. Aplica restricciones e indices de hardening.
8. Solicita y crea el primer administrador de SolarMonitor.
9. Ejecuta verificaciones y pruebas.
10. Crea un respaldo inicial con checksum SHA-256.

El instalador es conservador: si ya existe `.env`, se detiene para evitar reemplazar credenciales. `-ForceConfiguration` debe utilizarse solamente si se desea rotar la contrasena PostgreSQL de la aplicacion.

## Vista previa sin cambios

Desde PowerShell:

```powershell
cd "C:\ruta\backend solar monitor"
npm run db:install -- -PlanOnly
```

## Instalacion

Para guardar respaldos en la unidad D:

```powershell
npm run db:install -- `
  -BackupDirectory "D:\SolarMonitorBackups" `
  -BackupRetentionDays 30 `
  -PublicOrigin "http://localhost:5173"
```

Si la PC no tiene unidad D:

```powershell
npm run db:install -- `
  -BackupDirectory "C:\SolarMonitorBackups" `
  -BackupRetentionDays 30 `
  -PublicOrigin "http://localhost:5173"
```

El instalador pedira:

- Nombre y correo del administrador de SolarMonitor.
- Contrasena del usuario PostgreSQL `postgres`.
- Una contrasena inicial de al menos 12 caracteres para el administrador.

Las contrasenas no se envian como argumentos de procesos ni se imprimen.

## Verificacion

```powershell
npm run db:verify -- -Full
```

Una instalacion correcta debe confirmar:

- Migraciones al dia.
- Usuario PostgreSQL de aplicacion sin privilegios de superusuario.
- Al menos un administrador activo.
- Roles y permisos cargados.
- Restricciones e indices de hardening aplicados.
- Carpeta de respaldos escribible.
- Pruebas automatizadas aprobadas.

## Respaldo manual

La carpeta se lee desde `BACKUP_DIRECTORY` en `.env`:

```powershell
npm run db:backup
```

Cada respaldo produce:

```text
solar_monitor_YYYYMMDD_HHMMSS.dump
solar_monitor_YYYYMMDD_HHMMSS.dump.sha256
```

## Programar respaldo diario

Abrir PowerShell como administrador:

```powershell
cd "C:\ruta\backend solar monitor"
npm run db:schedule-backup -- `
  -DailyTime "02:00" `
  -BackupDirectory "D:\SolarMonitorBackups" `
  -RetentionDays 30
```

La tarea `SolarMonitor-Respaldo-Diario` se ejecuta como `SYSTEM`, incluso sin una sesion abierta.

## Validar un respaldo sin restaurarlo

Este comando no modifica la base:

```powershell
npm run db:restore -- `
  -BackupFile "D:\SolarMonitorBackups\solar_monitor_YYYYMMDD_HHMMSS.dump" `
  -ValidateOnly
```

Comprueba el checksum SHA-256 y que `pg_restore` pueda leer el contenido.

## Restauracion real

La restauracion reemplaza los datos actuales:

1. Detener el backend.
2. Crear un respaldo adicional.
3. Validar el archivo que se restaurara.
4. Ejecutar:

```powershell
npm run db:restore -- `
  -BackupFile "D:\SolarMonitorBackups\solar_monitor_YYYYMMDD_HHMMSS.dump" `
  -Force

npm run prisma:status
npm run validate:installation
```

No usar `-SkipChecksum` salvo que el respaldo proceda de una fuente confiable y no tenga archivo `.sha256`.

## Recomendacion adicional

Los respaldos en la misma PC protegen contra errores de software, pero no contra averia o robo del disco. Copiar semanalmente al menos un respaldo y su archivo `.sha256` a otra unidad, USB o almacenamiento seguro.
