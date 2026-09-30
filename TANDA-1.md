# Tanda 1: base de desarrollo y mensajes

## Integracion local

Se copiaron 14 archivos con diferencias de contenido y 3 archivos nuevos
desde produccion. Cada copia se comparo por SHA-256 antes de editarla.
Los otros archivos indicados inicialmente por Git no tenian diferencias de
contenido en git diff. No se copiaron .env, bases, logs ni configuracion Vercel
local. El historial versionado proviene de la copia creada en Tanda 0.

Se conservaron las mejoras pendientes de URL publica, eliminacion de
dispositivos, descarga de codigo base, Ayuda y PDF por fecha. Esta integracion
no certifica todos esos flujos: se revisaran en sus respectivas tandas.

Los scripts deploy heredados contienen rutas de produccion. No ejecutarlos
desde desarrollo: pueden reiniciar procesos o publicar en el proyecto actual.

## Cambio propio de esta tanda

Mensajes comunes de red, servicio temporalmente no disponible, acceso
denegado, sesion terminada y limite de intentos. Los fallos 5xx no muestran
detalles internos recibidos del servidor. Las validaciones de entrada se
conservan. No se agregaron reintentos ni se cambio el manejo de autenticacion.

Archivos: src/services/api.ts, src/services/apiErrors.ts,
src/pages/DashboardPage.tsx, src/pages/WeatherStationPage.tsx y
tests/apiErrors.test.ts, todos dentro del frontend.

## Alojamiento: investigacion del 24 de septiembre de 2026

| Opcion | Uso y limite | Decision |
| --- | --- | --- |
| Vercel Hobby | Restringido a uso personal no comercial | Conservar despliegue actual durante las pruebas; no usar este plan como base de una venta |
| Netlify Free | Permite proyectos comerciales; 300 creditos mensuales con limite duro | Candidato para preview y futuro frontend de bajo trafico |
| Cloudflare Quick Tunnel | URL aleatoria, orientado a pruebas, sin garantia de disponibilidad | No resuelve una URL estable comercial para el backend |

Netlify ofrece un subdominio del tipo nombre.netlify.app. El nombre depende
de disponibilidad y no se ha reservado. El limite gratuito puede pausar
proyectos al agotar los creditos; no se debe prometer servicio ilimitado.

Fuentes oficiales:
- https://vercel.com/docs/plans/hobby
- https://www.netlify.com/blog/introducing-netlify-free-plan/ (permiso comercial; los limites antiguos de este articulo no se usan)
- https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/
- https://docs.netlify.com/manage/domains/domains-fundamentals/understand-domains/
- https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/do-more-with-tunnels/trycloudflare/

## Preview preparado, no publicado

netlify.toml configura build y navegacion SPA para un proyecto separado.
No se creo una cuenta, proyecto remoto ni despliegue.
Antes de publicar un preview, configurar VITE_API_URL a una API de pruebas,
con datos ficticios independientes, y configurar su origen permitido.
No conectar el preview a produccion para hacer pruebas de escritura.
Google requiere registrar el nuevo origen autorizado cuando corresponda.

Backend y PostgreSQL seguiran en esta PC. Cambiar el alojamiento del frontend
no estabiliza la URL del tunel ni actualiza los ESP32 ya programados.

## Publicacion pendiente

La rama mejora/tanda-0 contiene la base integrada para revision local.
No hay commit ni push ni cambio del remoto de la carpeta de produccion.
La revision completa de secretos e historial antes del primer push sigue
pendiente; esta tanda no constituye una auditoria exhaustiva de seguridad.

## Verificacion

- Frontend tests: 10/10 aprobados.
- Frontend lint: aprobado con TypeScript.
- Frontend build: aprobado; Vite solo informa un chunk grande.
- Backend lint: aprobado, 86 archivos.
- Prisma Client: generado en la copia de desarrollo.
- Backend tests: 87 pruebas aprobadas; 2 suites bloqueadas por entorno.
  `deployment-config` necesita probar el modo produccion con un secreto real
  de 32 caracteres y `routes-scope` necesita una base PostgreSQL accesible.
  No se usaron secretos ni la base de produccion para forzar esos resultados.
